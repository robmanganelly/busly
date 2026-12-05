import { Component } from '@angular/core';
import { patchState, signalState } from '@ngrx/signals';

@Component({
  selector: 'app-remote-card',
  imports: [],
  template: `
    <div class="space-y-2 rounded-lg border border-slate-300 bg-white p-4 shadow-sm">
      <h2 class="text-lg font-semibold">Hello, mfe-remote-ng21</h2>
      <p>click count {{ state.count() }}</p>
      <button
        type="button"
        class="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700"
        (click)="add()"
      >
        add +1
      </button>
    </div>
  `,
  styles: ``,
})
export class RemoteCard {
  protected readonly state = signalState({ count: 0 });

  protected add() {
    patchState(this.state, ({ count }) => ({ count: count + 1 }));
  }
}
