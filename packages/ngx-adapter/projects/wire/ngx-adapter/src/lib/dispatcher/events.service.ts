import { Service } from '@angular/core';
import { subscribe } from '@wire/core';
import {
  merge,
  Observable,
  observeOn,
  queueScheduler,
  share,
  type Observer,
  type SubjectLike,
} from 'rxjs';
import { type IWireEvent, type IWireEventCreator } from '../model/event';

/**
 * Multicasts like a Subject, but a throw in one observer's `next` only fails that
 * observer — other listeners and the core bridge keep running.
 */
class IsolatingSubject<T> extends Observable<T> implements SubjectLike<T> {
  private observers: Observer<T>[] = [];

  constructor() {
    super((subscriber) => {
      this.observers.push(subscriber);
      return () => {
        const index = this.observers.indexOf(subscriber);
        if (index !== -1) {
          this.observers.splice(index, 1);
        }
      };
    });
  }

  next(value: T): void {
    for (const observer of this.observers.slice()) {
      try {
        observer.next(value);
      } catch (err) {
        try {
          observer.error(err);
        } catch (e) {
          console.error('Error isolating Subject');
          console.error(e);
        }
      }
    }
  }

  error(err: unknown): void {
    const { observers } = this;
    this.observers = [];
    for (const observer of observers) {
      observer.error(err);
    }
  }

  complete(): void {
    const { observers } = this;
    this.observers = [];
    for (const observer of observers) {
      observer.complete();
    }
  }
}

/**
 * Listen to events from the wire bus.
 *
 * API is deliberately close to `@ngrx/signals/events`, with one structural
 * difference: NgRx splits timing across two services (`ReducerEvents` for
 * immediate / state listeners, `Events` for `queueScheduler`-deferred /
 * side-effect listeners). Wire keeps a single root service and exposes both
 * timings as methods instead:
 *
 * - `on(...)` — immediate cohort (after core's delivery microtask; sync fan-out).
 *   Prefer for state updates. Maps from NgRx `ReducerEvents.on(...)`.
 * - `lazy(...)` — deferred cohort via `queueScheduler`. Prefer for side effects.
 *   Maps from NgRx `Events.on(...)`.
 *
 * Per event type, listeners share one core subscription (ref-counted). `lazy`
 * derives from the `on` stream so deferral is one schedule per type, not per
 * subscriber. When the last `on`/`lazy` listener unsubscribes, the core
 * registration is dropped.
 */
@Service()
export class WireEvents {
  private readonly streams = new Map<string, Observable<IWireEvent>>();
  private readonly lazyStreams = new Map<string, Observable<IWireEvent>>();

  on<EventCreators extends IWireEventCreator[]>(
    ...events: [...EventCreators]
  ): Observable<{ [K in keyof EventCreators]: ReturnType<EventCreators[K]> }[number]>;
  on(...events: IWireEventCreator[]): Observable<IWireEvent> {
    if (events.length === 0) {
      throw new Error('WireEvents.on() requires at least one event creator');
    }

    if (events.length === 1) {
      return this.streamFor(events[0].type);
    }

    return merge(...events.map((event) => this.streamFor(event.type)));
  }

  lazy<EventCreators extends IWireEventCreator[]>(
    ...events: [...EventCreators]
  ): Observable<{ [K in keyof EventCreators]: ReturnType<EventCreators[K]> }[number]>;
  lazy(...events: IWireEventCreator[]): Observable<IWireEvent> {
    if (events.length === 0) {
      throw new Error('WireEvents.lazy() requires at least one event creator');
    }

    if (events.length === 1) {
      return this.lazyStreamFor(events[0].type);
    }

    return merge(...events.map((event) => this.lazyStreamFor(event.type)));
  }

  private streamFor(type: string): Observable<IWireEvent> {
    let stream = this.streams.get(type);

    if (!stream) {
      stream = new Observable<IWireEvent>((subscriber) => {
        const off = subscribe(type, (envelope) => {
          subscriber.next(envelope as IWireEvent);
        });
        return off;
      }).pipe(
        share({
          connector: () => new IsolatingSubject<IWireEvent>(),
          resetOnRefCountZero: true,
        }),
      );
      this.streams.set(type, stream);
    }

    return stream;
  }

  private lazyStreamFor(type: string): Observable<IWireEvent> {
    let stream = this.lazyStreams.get(type);

    if (!stream) {
      stream = this.streamFor(type).pipe(
        observeOn(queueScheduler),
        share({
          connector: () => new IsolatingSubject<IWireEvent>(),
          resetOnRefCountZero: true,
        }),
      );
      this.lazyStreams.set(type, stream);
    }

    return stream;
  }
}
