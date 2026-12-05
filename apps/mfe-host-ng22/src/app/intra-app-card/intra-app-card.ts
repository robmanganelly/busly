import { Component, computed, inject, linkedSignal } from '@angular/core';
import { CounterStore } from '../counter-store';

@Component({
  selector: 'app-intra-app-card',
  imports: [],
  template: `
    <div class="space-y-2 rounded-lg border border-slate-300 bg-white p-4 shadow-sm">
      <h2 class="text-lg font-semibold">Hello from intra-app state holder</h2>
      <p>click count {{ count() }}</p>
      <button
        type="button"
        class="rounded bg-emerald-600 px-3 py-1 text-white hover:bg-emerald-700"
        (click)="add()"
      >
        add +1
      </button>
    </div>
  `,
  styles: ``,
})
export class IntraAppCard {
  private readonly store = inject(CounterStore);

  /** Seeded from the store; local writes stay local until the store count changes again. */
  protected readonly count = linkedSignal(() => this.store.count());

  protected add() {
    this.count.update((n) => n + 1);
  }

}
