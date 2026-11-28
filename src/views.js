// Server-rendered HTML. Every dynamic value goes through esc().

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function layout({ title, user, body, bodyClass = '' }) {
  const account = user
    ? `<form class="account" method="post" action="/logout">
          <span class="account-email" title="${esc(user.email)}">${esc(user.email)}</span>
          <button type="submit" class="btn btn-quiet">Sign out</button>
        </form>`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#123a6b">
  <title>${esc(title)}</title>
  <link rel="icon" href="/static/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/static/styles.css">
</head>
<body class="${esc(bodyClass)}">
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="/">
        <span class="crest" aria-hidden="true">ΘΞ</span>
        <span class="brand-text">Theta Xi <span class="brand-sub">Resources</span></span>
      </a>
      ${account}
    </div>
  </header>
  <main class="wrap" id="main">
${body}
  </main>
  <footer class="site-footer wrap">Members only. Do not share these links outside the chapter.</footer>
</body>
</html>`;
}

function resourceCard(item) {
  const desc = item.description ? `<span class="card-desc">${esc(item.description)}</span>` : '';
  if (!item.url) {
    return `<li><span class="card is-pending" aria-disabled="true">
          <span class="card-title">${esc(item.title)}</span>
          ${desc}
          <span class="card-tag">Link coming soon</span>
        </span></li>`;
  }
  return `<li><a class="card" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">
          <span class="card-title">${esc(item.title)}</span>
          ${desc}
          <span class="card-arrow" aria-hidden="true">↗</span>
          <span class="visually-hidden">(opens in a new tab)</span>
        </a></li>`;
}

export function homePage({ user, sections }) {
  const groups = sections
    .map((section, i) => {
      const id = `section-${i + 1}`;
      const desc = section.description ? `<p class="group-desc">${esc(section.description)}</p>` : '';
      const content = section.resources.length
        ? `<ul class="grid" role="list">
        ${section.resources.map(resourceCard).join('\n        ')}
      </ul>`
        : `<p class="empty">${esc(section.emptyMessage)}</p>`;
      return `    <section class="group" aria-labelledby="${id}">
      <h2 id="${id}">${esc(section.title)}</h2>
      ${desc}
      ${content}
    </section>`;
    })
    .join('\n');

  const firstName = (user.name || '').split(' ')[0];
  return layout({
    title: 'Theta Xi Resources',
    user,
    body: `    <div class="intro">
      <h1>${firstName ? `Welcome, ${esc(firstName)}` : 'Welcome'}</h1>
      <p>Chapter resources in one place.</p>
    </div>
${groups}`,
  });
}

export function loginPage({ domain, message }) {
  const notice = message
    ? `<p class="notice notice-${esc(message.kind)}" role="status">${esc(message.text)}</p>`
    : '';
  return layout({
    title: 'Sign in · Theta Xi Resources',
    bodyClass: 'page-center',
    body: `    <div class="panel">
      <span class="crest crest-lg" aria-hidden="true">ΘΞ</span>
      <h1>Members sign in</h1>
      <p>Use your <strong>@${esc(domain)}</strong> Google account.</p>
      ${notice}
      <a class="btn btn-google" href="/auth/google">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>
        Sign in with Google
      </a>
    </div>`,
  });
}

export function deniedPage({ domain }) {
  return layout({
    title: 'Access denied · Theta Xi Resources',
    bodyClass: 'page-center',
    body: `    <div class="panel">
      <h1>Access denied</h1>
      <p>This site is only for verified <strong>@${esc(domain)}</strong> Google Workspace accounts.
      If you signed in with a personal account, try again and pick your chapter account.</p>
      <a class="btn btn-primary" href="/auth/google">Try a different account</a>
    </div>`,
  });
}

export function notFoundPage({ user }) {
  return layout({
    title: 'Not found · Theta Xi Resources',
    user,
    bodyClass: 'page-center',
    body: `    <div class="panel">
      <h1>Page not found</h1>
      <p>That page doesn't exist.</p>
      <a class="btn btn-primary" href="/">Back to resources</a>
    </div>`,
  });
}

export function errorPage() {
  return layout({
    title: 'Error · Theta Xi Resources',
    bodyClass: 'page-center',
    body: `    <div class="panel">
      <h1>Something went wrong</h1>
      <p>Please try again in a moment.</p>
      <a class="btn btn-primary" href="/">Back to resources</a>
    </div>`,
  });
}
