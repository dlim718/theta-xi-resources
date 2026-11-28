// Instant search on the resources page. The page works fully without it.
(() => {
  const box = document.querySelector('[data-search]');
  if (!box) return;
  box.hidden = false;

  const input = box.querySelector('input');
  const items = [...document.querySelectorAll('[data-resource]')];
  const groups = [...document.querySelectorAll('[data-group]')];
  const empty = document.querySelector('[data-no-results]');
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');
  const text = new Map(items.map((el) => [el, norm(el.textContent)]));

  function apply() {
    const raw = input.value.trim();
    const q = norm(raw);
    let any = false;
    for (const el of items) {
      const hit = !q || text.get(el).includes(q);
      el.hidden = !hit;
      any = any || hit;
    }
    for (const g of groups) {
      g.hidden = Boolean(q) && !g.querySelector('[data-resource]:not([hidden])');
    }
    document.body.classList.toggle('is-searching', Boolean(q));
    empty.hidden = !q || any;
    empty.querySelector('span').textContent = raw;
  }

  input.addEventListener('input', apply);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      input.value = '';
      apply();
      input.blur();
    }
  });
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      input.focus();
    }
  });
})();
