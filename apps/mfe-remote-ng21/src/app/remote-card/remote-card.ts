import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { injectWireDispatch, WireEvents } from '@wire/ngx-adapter';
import { counterEvents } from '../counter-events';

@Component({
  selector: 'app-remote-card',
  template: `
    <div class="space-y-2 rounded-lg border border-slate-300 bg-white p-4 shadow-sm">
      <h2 class="text-lg font-semibold">Hello, mfe-remote-ng21</h2>
      <p>click count {{ count() }}</p>
      <button
        type="button"
        class="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700"
        (click)="dispatch.add({ count: 1 })"
      >
        add +1
      </button>
    </div>
  `,
})
export class RemoteCard {
  private readonly events = inject(WireEvents);
  protected readonly count = signal(0);
  protected readonly dispatch = injectWireDispatch(counterEvents);

  constructor() {
    // Only wire events change the count: '[Counter] add' from any MFE.
    this.events
      .on(counterEvents.add)
      .pipe(takeUntilDestroyed())
      .subscribe(({ payload }) => this.count.update((n) => n + payload.count));
  }
}
