// Exposed entry ('./web-component'): registers <mfe-remote-js>, the wrapper hosts render.
import { createRemoteCard } from './remote-card.js';

const TAG = 'mfe-remote-js';

class MfeRemoteJs extends HTMLElement {
  connectedCallback() {
    if (this.childElementCount) return; // re-attach: keep existing DOM and count

    const wrapper = document.createElement('section');
    wrapper.className = 'space-y-3 rounded-lg border-2 border-dashed border-yellow-400 p-4';

    const title = document.createElement('p');
    title.className = 'text-sm font-medium text-yellow-700';
    title.textContent = `This is remote ${TAG}`;

    wrapper.append(title, createRemoteCard());
    this.append(wrapper);
  }
}

if (!customElements.get(TAG)) {
  customElements.define(TAG, MfeRemoteJs);
}
