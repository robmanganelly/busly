import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { injectWireDispatch, WireEvents } from '@wire/ngx-adapter';
import { counterEvents } from '../counter-events';

@Component({
  selector: 'app-intra-app-card',
  template: `
    <section class="space-y-3 rounded-lg border-2 border-dashed border-emerald-400 p-4">
      <p class="text-sm font-medium text-emerald-700">This is intra-app card</p>
      <div class="space-y-2 rounded-lg border border-slate-300 bg-white p-4 shadow-sm">
        <h2 class="text-lg font-semibold">Hello, intra-app card</h2>
        <p>click count {{ count() }}</p>
        <button
          type="button"
          class="rounded bg-emerald-600 px-3 py-1 text-white hover:bg-emerald-700"
          (click)="dispatch.rest({ count: 1 })"
        >
          take -1
        </button>
      </div>
    </section>
  `,
})
export class IntraAppCard {
  private readonly events = inject(WireEvents);
  protected readonly dispatch = injectWireDispatch(counterEvents);

  /** Decoupled from the store: own state, driven only by '[Counter] add' and '[Counter] rest'. */
  protected readonly count = signal(0);

  constructor() {
    this.events
      .on(counterEvents.add, counterEvents.rest)
      .pipe(takeUntilDestroyed())
      .subscribe(({ type, payload }) =>
        this.count.update((n) => (type === counterEvents.add.type ? n + payload.count : n - payload.count)),
      );
  }
}
