import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RemoteWrapper } from './remote-wrapper/remote-wrapper';

/** Standalone shell. Same card the host loads as <mfe-remote-ng21>. */
@Component({
  selector: 'app-root',
  imports: [RemoteWrapper],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<app-remote-wrapper />`,
})
export class App {}
