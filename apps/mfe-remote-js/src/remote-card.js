/** "Hello remote" card with its own local click counter. */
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
  card.querySelector('button').addEventListener('click', () => {
    count += 1;
    label.textContent = `click count ${count}`;
  });

  return card;
}
