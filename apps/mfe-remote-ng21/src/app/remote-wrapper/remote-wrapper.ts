import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RemoteCard } from '../remote-card/remote-card';

/** The piece this remote exposes to hosts (as <mfe-remote-ng21>). */
@Component({
  selector: 'app-remote-wrapper',
  imports: [RemoteCard],
  template: `
    <section class="space-y-3 rounded-lg border-2 border-dashed border-red-400 p-4">
      <p class="text-sm font-medium text-red-700">This is remote mfe-remote-ng21</p>
      <app-remote-card />
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: ``,
})
export class RemoteWrapper {}
