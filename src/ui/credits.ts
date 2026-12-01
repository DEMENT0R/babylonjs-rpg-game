import { ASSET_CREDITS } from '../content/credits';

export interface CreditsViewOptions {
  onBack: () => void;
}

/** Экран авторов ассетов. Устроен как история изменений, но короче. */
export function renderCredits(parent: HTMLElement, opts: CreditsViewOptions): () => void {
  const screen = el('div', 'clog');
  const panel = el('div', 'clog__panel');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', 'Авторы ассетов');

  const headText = el('div');
  const title = el('div', 'clog__title');
  title.textContent = 'авторы ассетов';
  const sub = el('div', 'clog__sub mono');
  sub.textContent = 'модели и поверхности · CC0 1.0';
  headText.append(title, sub);

  const back = el('button', 'clog__close');
  back.type = 'button';
  back.textContent = 'назад';
  back.addEventListener('click', () => opts.onBack());

  const head = el('div', 'clog__head');
  head.append(headText, back);

  const body = el('div', 'clog__body credits__body');
  const lead = el('p', 'clog__lead');
  lead.textContent =
    'Ассеты получены через 3D Valley. Лицензия CC0 1.0 разрешает использовать их без указания автора — мы указываем его потому, что это честно.';
  body.appendChild(lead);

  for (const credit of ASSET_CREDITS) {
    const item = el('article', 'credits__item');
    const name = el('div', 'credits__title');
    name.textContent = credit.title;
    const meta = el('div', 'credits__meta mono');
    meta.textContent = `${credit.author} · ${credit.license}`;
    const source = el('a', 'credits__source');
    source.href = credit.url;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    source.textContent = `${credit.source} ↗`;
    item.append(name, meta, source);
    body.appendChild(item);
  }

  panel.append(head, body);
  screen.appendChild(panel);
  screen.addEventListener('click', (event) => {
    if (event.target === screen) opts.onBack();
  });
  parent.appendChild(screen);

  const onKey = (event: KeyboardEvent): void => {
    if (event.code === 'Escape') opts.onBack();
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}
