import { Component, inject } from '@angular/core';
import { CounterStore } from '../counter-store';

@Component({
  selector: 'app-logger',
  template: `
    <section class="space-y-3 rounded-lg border-2 border-dashed border-slate-400 p-4">
      <p class="text-sm font-medium text-slate-700">This is logger</p>
      <ol class="max-h-40 space-y-1 overflow-y-auto font-mono text-sm" aria-label="Event log">
        @for (line of store.lines(); track $index) {
          <li>{{ line }}</li>
        } @empty {
          <li class="text-slate-400">no events yet</li>
        }
      </ol>
    </section>
  `,
})
export class Logger {
  protected readonly store = inject(CounterStore);
}
