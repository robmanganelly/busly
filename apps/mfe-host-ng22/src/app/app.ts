import { CUSTOM_ELEMENTS_SCHEMA, Component, computed, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { injectWireDispatch } from '@wire/ngx-adapter';
import { counterEvents } from './counter-events';
import { CounterStore } from './counter-store';
import { IntraAppCard } from './intra-app-card/intra-app-card';
import { FEDERATION } from './federation';

// Each remote exposes './web-component': importing it registers its wrapper element.
const REMOTES = ['mfe-remote-ng21', 'mfe-remote-js'] as const;

@Component({
  imports: [RouterOutlet, IntraAppCard],
  selector: 'app-root',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  styles: [],
  template: `
    <header class="space-y-2 p-4">
      <h1 class="text-2xl font-bold">Hello, {{ title() }}</h1>
      <p>click count {{ counter.count() }}</p>
      <button
        type="button"
        class="rounded bg-blue-600 px-3 py-1 text-white hover:bg-blue-700"
        (click)="dispatch.add({ count: 1 })"
      >
        add +1
      </button>
      <app-intra-app-card />
    </header>

    <main class="grid grid-cols-2 gap-4 p-4">
      <mfe-remote-ng21 />
      <mfe-remote-js />
    </main>

    <router-outlet />

    <li>
      @for (item of logs(); track $index) {
        <li>{{ item }}</li>
      }
    </li>
  `,
})
export class App {
  protected readonly title = signal('mfe-host-ng22');
  protected readonly counter = inject(CounterStore);
  protected readonly dispatch = injectWireDispatch(counterEvents);

  protected logs = computed(() =>
    Array.from({ length: this.counter.count() + 1 }, (_, i) => `counter set to:  ${i}`),
  );

  constructor() {
    const { loadRemoteModule } = inject(FEDERATION);
    for (const remote of REMOTES) {
      // One failing remote must not take the others down.
      loadRemoteModule(remote, './web-component').catch((err) =>
        console.error(`[host] failed to load ${remote}`, err),
      );
    }
  }
}
