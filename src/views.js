// Server-rendered HTML. Every dynamic value goes through esc().

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const NO_BRAND = { thetaXiLogo: null, georgiaTechLogo: null };

// ---------- Icons (24px grid, 1.7 stroke) ----------

const svg = (body, cls = 'icon') =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const I = {
  folder: svg('<path d="M3.5 7.5a2 2 0 0 1 2-2h3.6l2 2.2h7.4a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>'),
  doc: svg('<path d="M7 3.5h6.5L18 8v12.5H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z"/><path d="M13.5 3.5V8H18"/><path d="M9 12.5h6M9 15.5h6M9 9.5h2.5"/>'),
  sheet: svg('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9.5h16M4 14.5h16M10 9.5V20"/>'),
  form: svg('<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 9l1.2 1.2L12 8M8.5 14.5l1.2 1.2L12 13.5M14 9.3h2M14 14.8h2"/>'),
  slides: svg('<rect x="3.5" y="5" width="17" height="11.5" rx="2"/><path d="M12 16.5V20M8.5 20h7"/>'),
  file: svg('<path d="M7 3.5h6.5L18 8v12.5H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z"/><path d="M13.5 3.5V8H18"/>'),
  web: svg('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.5 5.3 3.5 8.5s-1.1 6-3.5 8.5c-2.4-2.5-3.5-5.3-3.5-8.5s1.1-6 3.5-8.5z"/>'),
  pending: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  calc: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h3.5"/>'),
  grid: svg('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
  book: svg('<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15.5H5.5A1.5 1.5 0 0 1 4 18z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15.5h5.5A1.5 1.5 0 0 0 20 18z"/>'),
  home: svg('<path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>'),
  briefcase: svg('<rect x="3.5" y="7" width="17" height="12.5" rx="2"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3.5 12.5h17"/>'),
  archive: svg('<rect x="3.5" y="4.5" width="17" height="4.5" rx="1"/><path d="M5 9v9.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>'),
  star: svg('<path d="M12 4l2.5 5.1 5.5.8-4 3.9.9 5.5L12 16.7l-4.9 2.6.9-5.5-4-3.9 5.5-.8z"/>'),
  search: svg('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
  out: svg('<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h9"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
};
const ARROW = svg('<path d="M7 17L17 7M9 7h8v8"/>', 'icon arrow');

// ---------- Small pieces ----------

function mark(brand, cls = '') {
  if (brand.thetaXiLogo) return `<img class="mark-img ${cls}" src="${esc(brand.thetaXiLogo)}" alt="">`;
  return `<span class="mark ${cls}" aria-hidden="true">ΘΞ</span>`;
}

function schoolMark(brand) {
  if (brand.georgiaTechLogo) {
    return `<img class="school-logo" src="${esc(brand.georgiaTechLogo)}" alt="Georgia Tech">`;
  }
  return 'Georgia Tech';
}

function initials(user) {
  const parts = (user.name || user.email || '?').trim().split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[1][0] : '')).toUpperCase() || '?';
}

function greeting(date) {
  const hour = Number(
    new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/New_York' }).format(date),
  );
  if (hour < 5) return 'Up late';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const longDate = (date) =>
  new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/New_York' }).format(date);

function head(title, { script = false } = {}) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#0f2a4d">
  <title>${esc(title)}</title>
  <link rel="icon" href="/static/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/static/styles.css">
  ${script ? '<script src="/static/app.js" defer></script>' : ''}
</head>`;
}

// ---------- App shell (sidebar + main) ----------

function shell({ title, user, brand = NO_BRAND, sections = [], active = null, body, script = false }) {
  const nav = [
    `<a class="nav-item${active === null ? ' is-active' : ''}" href="/"${active === null ? ' aria-current="page"' : ''}>${I.grid}<span>Dashboard</span></a>`,
    ...sections.map((s) => {
      const on = active === s.id;
      return `<a class="nav-item${on ? ' is-active' : ''}" href="/?section=${esc(s.id)}"${on ? ' aria-current="page"' : ''}>${I[s.icon] || I.folder}<span>${esc(s.title)}</span><span class="nav-count">${s.resources.length || ''}</span></a>`;
    }),
  ].join('\n        ');

  return `${head(title, { script })}
<body>
  <a class="skip" href="#main">Skip to content</a>
  <div class="shell">
    <aside class="side">
      <a class="brand" href="/" aria-label="Theta Xi Resources, dashboard">
        ${mark(brand)}
        <span class="brand-text"><strong>Theta Xi</strong><small>${schoolMark(brand)}</small></span>
      </a>
      <nav class="nav" aria-label="Sections">
        ${nav}
      </nav>
      ${
        user
          ? `<form class="me" method="post" action="/logout">
        <span class="avatar" aria-hidden="true">${esc(initials(user))}</span>
        <span class="me-text"><strong>${esc(user.name || 'Brother')}</strong><small>${esc(user.email)}</small></span>
        <button type="submit" class="icon-btn" title="Sign out" aria-label="Sign out">${I.out}</button>
      </form>`
          : ''
      }
    </aside>
    <main class="main" id="main">
${body}
      <footer class="foot">Theta Xi at Georgia Tech · Members only. Please keep these links inside the chapter.</footer>
    </main>
  </div>
</body>
</html>`;
}

// ---------- Widgets ----------

function sectionTag(section) {
  return `<span class="w-tag">${esc(section.title)}</span>`;
}

function linkWidget(item, section) {
  const desc = item.description ? `<p class="w-desc">${esc(item.description)}</p>` : '';
  const featured = item.size === 'large';
  const cls = `w size-${item.size}${featured ? ' w-feature' : ''}${item.url ? '' : ' is-pending'}`;
  const inner = `
          <div class="w-top">
            <span class="w-icon kind-${esc(item.kind)}">${I[item.kind] || I.web}</span>
            ${sectionTag(section)}
          </div>
          <div class="w-body">
            <h3 class="w-title">${esc(item.title)}</h3>
            ${desc}
          </div>
          <div class="w-foot">
            <span class="w-kind">${esc(item.label)}</span>
            ${item.url ? `<span class="w-open">${featured ? `Open ${esc(item.title)}` : 'Open'}${ARROW}</span>` : ''}
          </div>`;
  if (!item.url) {
    return `<li class="${cls}" data-widget><div class="w-link" aria-disabled="true">${inner}
        </div></li>`;
  }
  return `<li class="${cls}" data-widget><a class="w-link" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${inner}
          <span class="visually-hidden">(opens in a new tab)</span>
        </a></li>`;
}

const GRADES = [
  ['A', 4],
  ['B', 3],
  ['C', 2],
  ['D', 1],
  ['F', 0],
];

function gpaWidget(item, section) {
  const credits = [1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}"${n === 3 ? ' selected' : ''}>${n}</option>`).join('');
  const grades = GRADES.map(([g, p]) => `<option value="${p}">${g}</option>`).join('');
  const sheet = item.url
    ? `<a class="w-open" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">Full GPA sheet${ARROW}<span class="visually-hidden">(opens in a new tab)</span></a>`
    : '';
  return `<li class="w size-${esc(item.size)} w-gpa" data-widget>
        <div class="w-pad">
          <div class="w-top">
            <span class="w-icon kind-calc">${I.calc}</span>
            ${sectionTag(section)}
          </div>
          <div class="w-body">
            <h3 class="w-title">${esc(item.title)}</h3>
            <p class="w-desc">Quick estimate on the Georgia Tech 4.0 scale. Nothing is saved.</p>
          </div>
          <div class="gpa" data-gpa hidden>
            <div class="gpa-out">
              <div><span class="gpa-num" data-out-term>–</span><span class="gpa-lbl">Semester GPA</span></div>
              <div><span class="gpa-num gpa-num-sm" data-out-hours>0</span><span class="gpa-lbl">Credit hours</span></div>
              <div data-cum-box hidden><span class="gpa-num gpa-num-sm" data-out-cum>–</span><span class="gpa-lbl">New overall</span></div>
            </div>
            <div class="gpa-head" aria-hidden="true"><span>Course</span><span>Hrs</span><span>Grade</span><span></span></div>
            <ul class="gpa-rows" data-rows role="list"></ul>
            <template data-row>
              <li class="gpa-row">
                <input type="text" placeholder="Course" aria-label="Course name" maxlength="20">
                <select aria-label="Credit hours" data-credits>${credits}</select>
                <select aria-label="Grade" data-grade><option value="">–</option>${grades}</select>
                <button type="button" class="icon-btn icon-btn-sm" data-remove aria-label="Remove course">${I.x}</button>
              </li>
            </template>
            <div class="gpa-actions">
              <button type="button" class="btn-ghost" data-add>${I.plus}Add course</button>
              <details class="gpa-cum">
                <summary>Include overall GPA</summary>
                <div class="gpa-cum-fields">
                  <label>Current GPA <input type="number" inputmode="decimal" min="0" max="4" step="0.01" placeholder="3.50" data-cur-gpa></label>
                  <label>Hours so far <input type="number" inputmode="numeric" min="0" max="400" step="1" placeholder="45" data-cur-hours></label>
                </div>
              </details>
            </div>
          </div>
          <p class="w-desc" data-gpa-fallback>Open the full sheet to calculate your GPA.</p>
          <div class="w-foot">
            <span class="w-kind">Calculator</span>
            ${sheet}
          </div>
        </div>
      </li>`;
}

function emptyWidget(section) {
  return `<li class="w size-wide is-empty" data-widget>
        <div class="w-pad">
          <div class="w-top">
            <span class="w-icon kind-pending">${I[section.icon] || I.folder}</span>
            ${sectionTag(section)}
          </div>
          <div class="w-body">
            <h3 class="w-title">${esc(section.title)}</h3>
            ${section.description ? `<p class="w-desc">${esc(section.description)}</p>` : ''}
          </div>
          <div class="w-foot"><span class="w-kind">${esc(section.emptyMessage)}</span></div>
        </div>
      </li>`;
}

// ---------- Pages ----------

export function homePage({ user, sections, brand = NO_BRAND, now = new Date(), active = null }) {
  const current = sections.find((s) => s.id === active) || null;
  const shown = current ? [current] : sections;

  const widgets = shown
    .flatMap((section) =>
      section.resources.length
        ? section.resources.map((item) => (item.widget === 'gpa' ? gpaWidget(item, section) : linkWidget(item, section)))
        : [emptyWidget(section)],
    )
    .join('\n      ');

  const total = sections.reduce((n, s) => n + s.resources.filter((r) => r.url).length, 0);
  const firstName = (user.name || '').trim().split(/\s+/)[0];
  const heading = current
    ? `<p class="kicker">${esc(longDate(now))}</p>
        <h1>${esc(current.title)}</h1>
        ${current.description ? `<p class="sub">${esc(current.description)}</p>` : ''}`
    : `<p class="kicker">${esc(longDate(now))}</p>
        <h1>${esc(greeting(now))}${firstName ? `, ${esc(firstName)}` : ''}</h1>
        <p class="sub">${total} chapter resource${total === 1 ? '' : 's'}, all in one place.</p>`;

  return shell({
    title: current ? `${current.title} · Theta Xi Resources` : 'Dashboard · Theta Xi Resources',
    user,
    brand,
    sections,
    active: current ? current.id : null,
    script: true,
    body: `      <header class="page-head">
        <div>
        ${heading}
        </div>
        <label class="search" data-search hidden>
          ${I.search}
          <input type="search" placeholder="Search" aria-label="Search resources" autocomplete="off" spellcheck="false">
          <kbd aria-hidden="true">/</kbd>
        </label>
      </header>
      <ul class="board" role="list">
      ${widgets}
      </ul>
      <p class="no-results" data-no-results hidden>Nothing matches “<span></span>”.</p>`,
  });
}

const GOOGLE_G = `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>`;

function authPage({ title, brand = NO_BRAND, content }) {
  return `${head(title)}
<body class="auth">
  <main class="auth-main" id="main">
    <div class="auth-card">
      <div class="auth-brand">
        ${mark(brand, 'mark-lg')}
        <div><strong>Theta Xi</strong><small>${schoolMark(brand)} · Resources</small></div>
      </div>
${content}
    </div>
    <p class="auth-foot">Members only · @gttx.org accounts</p>
  </main>
</body>
</html>`;
}

export function loginPage({ domain, message, brand }) {
  const notice = message
    ? `<p class="notice notice-${esc(message.kind)}" role="status">${esc(message.text)}</p>`
    : '';
  return authPage({
    title: 'Sign In · Theta Xi Resources',
    brand,
    content: `      <h1>Sign In</h1>
      <p class="lead">Use your <strong>@${esc(domain)}</strong> Google account to open the chapter dashboard.</p>
      ${notice}
      <a class="btn-google" href="/auth/google">${GOOGLE_G}<span>Continue with Google</span></a>
      <p class="fine">Personal Gmail accounts can't sign in. Trouble getting in? Ask an officer.</p>`,
  });
}

export function deniedPage({ domain, brand }) {
  return authPage({
    title: 'Access Denied · Theta Xi Resources',
    brand,
    content: `      <h1>Access Denied</h1>
      <p class="lead">This site only opens for verified <strong>@${esc(domain)}</strong> Google Workspace accounts.
      If you picked a personal account, try again with your chapter account.</p>
      <a class="btn-google" href="/auth/google">${GOOGLE_G}<span>Use a different account</span></a>`,
  });
}

function messagePage({ title, heading, text, user, brand }) {
  return shell({
    title: `${title} · Theta Xi Resources`,
    user,
    brand,
    body: `      <div class="message">
        <p class="kicker">${esc(title)}</p>
        <h1>${esc(heading)}</h1>
        <p class="sub">${esc(text)}</p>
        <a class="btn-primary" href="/">Back to dashboard</a>
      </div>`,
  });
}

export function notFoundPage({ user, brand }) {
  return messagePage({ title: 'Not Found', heading: 'Page Not Found', text: "That page doesn't exist.", user, brand });
}

export function errorPage({ brand } = {}) {
  return messagePage({ title: 'Error', heading: 'Something Went Wrong', text: 'Please try again in a moment.', brand });
}
