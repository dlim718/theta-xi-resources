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

// ---------- Icons (24px grid, 1.6 stroke, drawn to match) ----------

const svg = (body, cls = 'icon') =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const ICONS = {
  folder: svg('<path d="M3.5 7.5a2 2 0 0 1 2-2h3.6l2 2.2h7.4a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>'),
  doc: svg('<path d="M7 3.5h6.5L18 8v12.5H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z"/><path d="M13.5 3.5V8H18"/><path d="M9 12.5h6M9 15.5h6M9 9.5h2.5"/>'),
  sheet: svg('<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M4 9.5h16M4 14.5h16M10 9.5V20"/>'),
  form: svg('<rect x="5" y="3.5" width="14" height="17" rx="1.5"/><path d="M8.5 9l1.2 1.2L12 8M8.5 14.5l1.2 1.2L12 13.5M14 9.3h2M14 14.8h2"/>'),
  slides: svg('<rect x="3.5" y="5" width="17" height="11.5" rx="1.5"/><path d="M12 16.5V20M8.5 20h7"/>'),
  file: svg('<path d="M7 3.5h6.5L18 8v12.5H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z"/><path d="M13.5 3.5V8H18"/>'),
  web: svg('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.5 5.3 3.5 8.5s-1.1 6-3.5 8.5c-2.4-2.5-3.5-5.3-3.5-8.5s1.1-6 3.5-8.5z"/>'),
  pending: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
};
const ARROW = svg('<path d="M7 17L17 7M9 7h8v8"/>', 'icon arrow');
const SEARCH = svg('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>', 'icon');

// ---------- Brand pieces ----------

function mark(brand, size = '') {
  if (brand.thetaXiLogo) {
    return `<img class="mark-img ${size}" src="${esc(brand.thetaXiLogo)}" alt="" decoding="async">`;
  }
  return `<span class="mark ${size}" aria-hidden="true"><span>Θ</span><span>Ξ</span></span>`;
}

function schoolMark(brand) {
  if (brand.georgiaTechLogo) {
    return `<img class="school-logo" src="${esc(brand.georgiaTechLogo)}" alt="Georgia Tech" decoding="async">`;
  }
  return `<span class="school">Georgia Tech</span>`;
}

function initials(user) {
  const source = (user.name || user.email || '?').trim();
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[1][0] : '')).toUpperCase() || '?';
}

function greeting(date = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/New_York' }).format(date),
  );
  if (hour < 5) return 'Up late';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';

// ---------- Layout ----------

function layout({ title, user, brand = NO_BRAND, band = '', body, bodyClass = '', script = false }) {
  const account = user
    ? `<form class="account" method="post" action="/logout">
          <span class="avatar" aria-hidden="true">${esc(initials(user))}</span>
          <span class="account-email">${esc(user.email)}</span>
          <button type="submit" class="btn-signout">Sign out</button>
        </form>`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#0f2c52">
  <title>${esc(title)}</title>
  <link rel="icon" href="/static/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/static/styles.css">
  ${script ? '<script src="/static/app.js" defer></script>' : ''}
</head>
<body class="${esc(bodyClass)}">
  <a class="skip" href="#main">Skip to content</a>
  <div class="band">
    <header class="topbar wrap">
      <a class="lockup" href="/" aria-label="Theta Xi Resources home">
        ${mark(brand)}
        <span class="lockup-text">
          <span class="lockup-name">Theta Xi</span>
          <span class="lockup-sub">${schoolMark(brand)}<span class="dot" aria-hidden="true"></span>Resources</span>
        </span>
      </a>
      ${account}
    </header>
    ${band}
  </div>
  <main id="main" class="wrap">
${body}
  </main>
  <footer class="footer wrap">
    <span class="footer-mark" aria-hidden="true">ΘΞ</span>
    <p>Theta Xi Fraternity at Georgia Tech. For brothers only; please keep these links inside the chapter.</p>
  </footer>
</body>
</html>`;
}

// ---------- Home ----------

function tile(item) {
  const desc = item.description ? `<span class="tile-desc">${esc(item.description)}</span>` : '';
  const inner = `
          <span class="tile-icon kind-${esc(item.kind)}">${ICONS[item.kind] || ICONS.web}</span>
          <span class="tile-body">
            <span class="tile-title">${esc(item.title)}</span>
            ${desc}
            <span class="tile-kind">${esc(item.label)}</span>
          </span>`;
  if (!item.url) {
    return `<li data-resource><span class="tile is-pending" aria-disabled="true">${inner}
        </span></li>`;
  }
  return `<li data-resource><a class="tile" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${inner}
          ${ARROW}<span class="visually-hidden">(opens in a new tab)</span>
        </a></li>`;
}

export function homePage({ user, sections, brand = NO_BRAND, now = new Date() }) {
  const ids = new Map();
  const idFor = (title) => {
    const base = slug(title);
    const n = (ids.get(base) || 0) + 1;
    ids.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  };
  const withIds = sections.map((s) => ({ ...s, id: idFor(s.title) }));
  const total = sections.reduce((n, s) => n + s.resources.length, 0);

  const chips = withIds
    .map(
      (s) =>
        `<a class="chip" href="#${esc(s.id)}">${esc(s.title)}<span class="chip-count">${s.resources.length || '–'}</span></a>`,
    )
    .join('');

  const groups = withIds
    .map((section, i) => {
      const desc = section.description ? `<p class="group-desc">${esc(section.description)}</p>` : '';
      const content = section.resources.length
        ? `<ul class="tiles" role="list">
        ${section.resources.map(tile).join('\n        ')}
      </ul>`
        : `<div class="empty"><span class="empty-mark" aria-hidden="true">${ICONS.pending}</span><p>${esc(section.emptyMessage)}</p></div>`;
      return `    <section class="group" id="${esc(section.id)}" aria-labelledby="${esc(section.id)}-title" data-group>
      <header class="group-head">
        <span class="group-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
        <div>
          <h2 id="${esc(section.id)}-title">${esc(section.title)}</h2>
          ${desc}
        </div>
      </header>
      ${content}
    </section>`;
    })
    .join('\n');

  const firstName = (user.name || '').trim().split(/\s+/)[0];
  const band = `<div class="hero wrap">
      <p class="eyebrow">Members' library</p>
      <h1>${esc(greeting(now))}${firstName ? `, ${esc(firstName)}` : ''}.</h1>
      <p class="hero-sub">${total} resource${total === 1 ? '' : 's'} across ${sections.length} collection${sections.length === 1 ? '' : 's'}</p>
      <div class="search" data-search hidden>
        ${SEARCH}
        <input id="q" type="search" placeholder="Search resources" aria-label="Search resources" autocomplete="off" spellcheck="false">
        <kbd aria-hidden="true">/</kbd>
      </div>
    </div>
    <nav class="chips wrap" aria-label="Collections">${chips}</nav>`;

  return layout({
    title: 'Theta Xi Resources',
    user,
    brand,
    band,
    script: true,
    bodyClass: 'page-home',
    body: `${groups}
    <p class="no-results" data-no-results hidden>Nothing matches “<span></span>”.</p>`,
  });
}

// ---------- Sign-in and status pages ----------

const GOOGLE_G = `<svg class="g" aria-hidden="true" width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>`;

function authShell({ title, brand = NO_BRAND, content }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#0f2c52">
  <title>${esc(title)}</title>
  <link rel="icon" href="/static/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/static/styles.css">
</head>
<body class="page-auth">
  <main class="auth" id="main">
    <aside class="auth-brand">
      <div class="auth-brand-inner">
        ${mark(brand, 'mark-xl')}
        <p class="auth-name">Theta Xi</p>
        <p class="auth-sub">${schoolMark(brand)}</p>
        <div class="rule" aria-hidden="true"></div>
        <p class="auth-motto">Chapter resources for brothers</p>
      </div>
    </aside>
    <section class="auth-panel">
      <div class="auth-card">
${content}
      </div>
    </section>
  </main>
</body>
</html>`;
}

export function loginPage({ domain, message, brand }) {
  const notice = message
    ? `<p class="notice notice-${esc(message.kind)}" role="status">${esc(message.text)}</p>`
    : '';
  return authShell({
    title: 'Sign in · Theta Xi Resources',
    brand,
    content: `        <p class="eyebrow eyebrow-dark">Members only</p>
        <h1>Sign in</h1>
        <p class="lead">Use your <strong>@${esc(domain)}</strong> Google account to open the chapter's resources.</p>
        ${notice}
        <a class="btn-google" href="/auth/google">${GOOGLE_G}<span>Continue with Google</span></a>
        <p class="fine">Personal Gmail accounts can't sign in. Trouble getting in? Ask an officer.</p>`,
  });
}

export function deniedPage({ domain, brand }) {
  return authShell({
    title: 'Access denied · Theta Xi Resources',
    brand,
    content: `        <p class="eyebrow eyebrow-dark">Access denied</p>
        <h1>Wrong account</h1>
        <p class="lead">This site only opens for verified <strong>@${esc(domain)}</strong> Google Workspace accounts.
        If you picked a personal account, try again with your chapter account.</p>
        <a class="btn-google" href="/auth/google">${GOOGLE_G}<span>Use a different account</span></a>`,
  });
}

function messagePage({ title, heading, text, user, brand }) {
  return layout({
    title: `${title} · Theta Xi Resources`,
    user,
    brand,
    bodyClass: 'page-message',
    body: `    <div class="message">
      <p class="message-code" aria-hidden="true">${esc(title)}</p>
      <h1>${esc(heading)}</h1>
      <p>${esc(text)}</p>
      <a class="btn-primary" href="/">Back to resources</a>
    </div>`,
  });
}

export function notFoundPage({ user, brand }) {
  return messagePage({ title: 'Not found', heading: 'Page not found', text: "That page doesn't exist.", user, brand });
}

export function errorPage({ brand } = {}) {
  return messagePage({ title: 'Error', heading: 'Something went wrong', text: 'Please try again in a moment.', brand });
}
