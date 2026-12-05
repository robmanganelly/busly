import { createDispatcher, createReceiver } from '@wire/js-adapter';
import { counterEvents } from './counter-events.js';

const dispatcher = createDispatcher(counterEvents, { source: 'mfe-remote-js' });

/** "Hello remote" card. Clicks dispatch '[Counter] add'; only received events change the count. */
export function createRemoteCard() {
  let count = 0;

  const card = document.createElement('div');
  card.className = 'space-y-2 rounded-lg border border-slate-300 bg-white p-4 shadow-sm';
  card.innerHTML = `
    <h2 class="text-lg font-semibold">Hello, mfe-remote-js</h2>
    <p data-count>click count 0</p>
    <button type="button" class="rounded bg-yellow-500 px-3 py-1 text-white hover:bg-yellow-600">
      add +1
    </button>
  `;

  const label = card.querySelector('[data-count]');
  card.querySelector('button').addEventListener('click', () => dispatcher.add({ count: 1 }));

  // Lives as long as the card (never torn down: the wrapper keeps its DOM on re-attach).
  createReceiver().on(counterEvents.add, ({ payload }) => {
    count += payload.count;
    label.textContent = `click count ${count}`;
  });

  return card;
}
