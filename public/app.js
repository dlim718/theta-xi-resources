// Progressive enhancements for the dashboard. Every link works without this file.

// ---------- Search ----------
(() => {
  const box = document.querySelector('[data-search]');
  if (!box) return;
  box.hidden = false;

  const input = box.querySelector('input');
  const widgets = [...document.querySelectorAll('[data-widget]')];
  const empty = document.querySelector('[data-no-results]');
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');
  // Search only titles, descriptions and section tags, not the calculator's controls.
  const text = new Map(
    widgets.map((w) => [w, norm([...w.querySelectorAll('.w-title, .w-desc, .w-tag, .w-kind')].map((n) => n.textContent).join(' '))]),
  );

  function apply() {
    const raw = input.value.trim();
    const q = norm(raw);
    let any = false;
    for (const w of widgets) {
      const hit = !q || text.get(w).includes(q);
      w.hidden = !hit;
      any = any || hit;
    }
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
    if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      input.focus();
    }
  });
})();

// ---------- GPA calculator ----------
(() => {
  const root = document.querySelector('[data-gpa]');
  if (!root) return;
  root.hidden = false;
  root.closest('.w-gpa')?.querySelector('[data-gpa-fallback]')?.remove();

  const rows = root.querySelector('[data-rows]');
  const template = root.querySelector('template[data-row]');
  const out = {
    term: root.querySelector('[data-out-term]'),
    hours: root.querySelector('[data-out-hours]'),
    cum: root.querySelector('[data-out-cum]'),
    cumBox: root.querySelector('[data-cum-box]'),
  };
  const cur = { gpa: root.querySelector('[data-cur-gpa]'), hours: root.querySelector('[data-cur-hours]') };
  const MAX_ROWS = 10;

  function addRow(focus) {
    if (rows.children.length >= MAX_ROWS) return;
    rows.append(template.content.cloneNode(true));
    if (focus) rows.lastElementChild.querySelector('input').focus();
    update();
  }

  function update() {
    let points = 0;
    let hours = 0;
    for (const row of rows.children) {
      const grade = row.querySelector('[data-grade]').value;
      if (grade === '') continue;
      const h = Number(row.querySelector('[data-credits]').value);
      points += Number(grade) * h;
      hours += h;
    }
    out.term.textContent = hours ? (points / hours).toFixed(2) : '–';
    out.hours.textContent = String(hours);

    const g = Number.parseFloat(cur.gpa.value);
    const ch = Number.parseFloat(cur.hours.value);
    const hasCur = g >= 0 && g <= 4 && ch > 0;
    out.cumBox.hidden = !hasCur;
    if (hasCur) {
      const total = ch + hours;
      out.cum.textContent = ((g * ch + points) / total).toFixed(2);
    }
    root.querySelector('[data-add]').disabled = rows.children.length >= MAX_ROWS;
  }

  root.addEventListener('input', update);
  root.addEventListener('change', update);
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-add]')) addRow(true);
    const remove = e.target.closest('[data-remove]');
    if (remove) {
      remove.closest('li').remove();
      if (!rows.children.length) addRow(false);
      update();
    }
  });

  for (let i = 0; i < 4; i++) addRow(false);
})();
