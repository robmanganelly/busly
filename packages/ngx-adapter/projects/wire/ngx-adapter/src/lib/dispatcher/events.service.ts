import { Service } from '@angular/core';
import { subscribe } from '@wire/core';
import { merge, Observable, Subject } from 'rxjs';
import { type IWireEvent, type IWireEventCreator } from '../model/event';

/**
 * Per event type: one core subscription feeding both cohorts in a fixed order.
 */
interface Bridge {
  readonly on$: Observable<IWireEvent>;
  readonly lazy$: Observable<IWireEvent>;
}

/**
 * Listen to events from the wire bus.
 *
 * API is deliberately close to `@ngrx/signals/events`, with one structural
 * difference: NgRx splits timing across two services (`ReducerEvents` for
 * state listeners, `Events` for side-effect listeners). Wire keeps a single
 * root service and exposes both timings as methods instead:
 *
 * - `on(...)` — first cohort. Prefer for state updates.
 *   Maps from NgRx `ReducerEvents.on(...)`.
 * - `lazy(...)` — second cohort. Prefer for side effects.
 *   Maps from NgRx `Events.on(...)`.
 *
 * Guarantee: for each event, every `on` listener runs before any `lazy`
 * listener, regardless of subscription order. Like the NgRx `Dispatcher`,
 * the order is fixed by the code that pushes the event, not by who
 * subscribed first: one core handler per type calls `on` then `lazy`.
 *
 * Per event type, `on` and `lazy` listeners share one core subscription,
 * ref-counted across both cohorts. When the last listener unsubscribes, the
 * core registration is dropped; the next subscriber registers again.
 */
@Service()
export class WireEvents {
  private readonly bridges = new Map<string, Bridge>();

  on<EventCreators extends IWireEventCreator[]>(
    ...events: [...EventCreators]
  ): Observable<{ [K in keyof EventCreators]: ReturnType<EventCreators[K]> }[number]>;
  on(...events: IWireEventCreator[]): Observable<IWireEvent> {
    if (events.length === 0) {
      throw new Error('WireEvents.on() requires at least one event creator');
    }

    if (events.length === 1) {
      return this.bridgeFor(events[0].type).on$;
    }

    return merge(...events.map((event) => this.bridgeFor(event.type).on$));
  }

  lazy<EventCreators extends IWireEventCreator[]>(
    ...events: [...EventCreators]
  ): Observable<{ [K in keyof EventCreators]: ReturnType<EventCreators[K]> }[number]>;
  lazy(...events: IWireEventCreator[]): Observable<IWireEvent> {
    if (events.length === 0) {
      throw new Error('WireEvents.lazy() requires at least one event creator');
    }

    if (events.length === 1) {
      return this.bridgeFor(events[0].type).lazy$;
    }

    return merge(...events.map((event) => this.bridgeFor(event.type).lazy$));
  }

  /**
   * Bridges are cached for the service's lifetime and never pruned: callers
   * may hold an `on`/`lazy` Observable and resubscribe later, and two live
   * bridges for one type would lose the `on` → `lazy` ordering between them.
   */
  private bridgeFor(type: string): Bridge {
    const cached = this.bridges.get(type);
    if (cached) {
      return cached;
    }

    const onSubject = new Subject<IWireEvent>();
    const lazySubject = new Subject<IWireEvent>();
    let refCount = 0;
    let off: (() => void) | null = null;

    const connect = (subject: Subject<IWireEvent>) =>
      new Observable<IWireEvent>((subscriber) => {
        const inner = subject.subscribe(subscriber);

        if (refCount++ === 0) {
          off = subscribe(type, (envelope) => {
            const event = envelope as IWireEvent;
            // Order is the guarantee: all `on` listeners, then all `lazy` listeners.
            // `Subject.next` never throws (RxJS 7 reports consumer errors async and
            // routes operator errors to `error`), so a failing `on` listener cannot
            // skip `lazy` or other listeners.
            onSubject.next(event);
            lazySubject.next(event);
          });
        }

        return () => {
          inner.unsubscribe();
          if (--refCount === 0) {
            off?.();
            off = null;
          }
        };
      });

    const bridge: Bridge = { on$: connect(onSubject), lazy$: connect(lazySubject) };
    this.bridges.set(type, bridge);
    return bridge;
  }
}
