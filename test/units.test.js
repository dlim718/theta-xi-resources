import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isAllowedAccount, isSafeReturnPath, emailInDomain } from '../src/auth.js';
import { loadConfig } from '../src/config.js';
import { loadResources, validateResources } from '../src/resources.js';
import { homePage } from '../src/views.js';

test('isAllowedAccount requires verified email, hd and matching domain', () => {
  const ok = { email: 'a@gttx.org', email_verified: true, hd: 'gttx.org' };
  assert.equal(isAllowedAccount(ok, 'gttx.org'), true);
  assert.equal(isAllowedAccount({ ...ok, hd: undefined }, 'gttx.org'), false);
  assert.equal(isAllowedAccount({ ...ok, email_verified: false }, 'gttx.org'), false);
  assert.equal(isAllowedAccount(null, 'gttx.org'), false);
  assert.equal(emailInDomain('a@b@gttx.org', 'gttx.org'), true); // last @ wins, as in RFC parsing
  assert.equal(emailInDomain('@gttx.org', 'gttx.org'), false);
});

test('isSafeReturnPath only allows local paths', () => {
  assert.equal(isSafeReturnPath('/'), true);
  assert.equal(isSafeReturnPath('/a/b?c=d'), true);
  for (const bad of ['//evil.com', '/\\evil.com', 'https://evil.com', 'evil', '', null, '/auth/google', '/login', '/a\nb']) {
    assert.equal(isSafeReturnPath(bad), false, String(bad));
  }
});

const goodEnv = {
  GOOGLE_CLIENT_ID: 'id',
  GOOGLE_CLIENT_SECRET: 'secret',
  SESSION_SECRET: 'x'.repeat(32),
};

test('config refuses to start without secrets', () => {
  assert.throws(() => loadConfig({}), /GOOGLE_CLIENT_ID.*\n.*GOOGLE_CLIENT_SECRET.*\n.*SESSION_SECRET/s);
  assert.throws(() => loadConfig({ ...goodEnv, SESSION_SECRET: 'short' }), /at least 32/);
});

test('config requires https in production', () => {
  assert.throws(
    () => loadConfig({ ...goodEnv, NODE_ENV: 'production', BASE_URL: 'http://example.com' }),
    /https/,
  );
  const c = loadConfig({ ...goodEnv, NODE_ENV: 'production', BASE_URL: 'https://example.com/' });
  assert.equal(c.baseUrl, 'https://example.com');
  assert.equal(c.allowedDomain, 'gttx.org');
});

test('config supports rotating session secrets', () => {
  const c = loadConfig({ ...goodEnv, SESSION_SECRET: `${'n'.repeat(32)}, ${'o'.repeat(32)}` });
  assert.deepEqual(c.sessionKeys, ['n'.repeat(32), 'o'.repeat(32)]);
});

test('resources.json is valid and lists every required resource', async () => {
  const sections = await loadResources(new URL('../resources.json', import.meta.url));
  const titles = sections.flatMap((s) => s.resources.map((r) => r.title));
  for (const required of [
    'The Word',
    'Word Usage Guide',
    'Course Compare',
    'Rate My Professor',
    'Internal Word and Rate My Professor Intake Form',
    'Printer Connection Guide',
    'GPA Calculator',
  ]) {
    assert.ok(titles.includes(required), `missing ${required}`);
  }
  const sectionTitles = sections.map((s) => s.title);
  assert.ok(sectionTitles.includes('Internships'));
  assert.ok(sectionTitles.includes('Past Tests'));
});

test('resource validation rejects unsafe or broken links', () => {
  const one = (url) => validateResources({ sections: [{ title: 'S', resources: [{ title: 'R', url }] }] });
  assert.throws(() => one('javascript:alert(1)'), /https/);
  assert.throws(() => one('http://example.com'), /https/);
  assert.throws(() => one('not a url'), /valid URL/);
  assert.equal(one('')[0].resources[0].url, null);
  assert.equal(one('https://docs.google.com/x')[0].resources[0].url, 'https://docs.google.com/x');
  assert.throws(() => validateResources({ sections: [{ resources: [] }] }), /title is required/);
  assert.throws(() => validateResources({}), /sections/);
});

test('resource text is HTML-escaped', () => {
  const sections = validateResources({
    sections: [{ title: '<b>S</b>', resources: [{ title: '<img src=x onerror=alert(1)>', url: 'https://e.com/?a="b' }] }],
  });
  const html = homePage({ user: { email: 'a@gttx.org', name: '<x>' }, sections });
  assert.doesNotMatch(html, /<img src=x/);
  assert.doesNotMatch(html, /<b>S<\/b>/);
  assert.doesNotMatch(html, /<x>/);
  assert.match(html, /&lt;img/);
});

test('link types are detected for card labels and icons', async () => {
  const { linkKind } = await import('../src/resources.js');
  assert.equal(linkKind('https://drive.google.com/drive/folders/abc').kind, 'folder');
  assert.equal(linkKind('https://docs.google.com/document/d/abc/edit').kind, 'doc');
  assert.equal(linkKind('https://docs.google.com/spreadsheets/d/abc/edit').kind, 'sheet');
  assert.equal(linkKind('https://docs.google.com/forms/d/e/abc/viewform').kind, 'form');
  assert.equal(linkKind('https://forms.gle/abc').kind, 'form');
  assert.deepEqual(linkKind('https://www.coursecompare.app/'), { kind: 'web', label: 'coursecompare.app' });
  assert.equal(linkKind(null).kind, 'pending');
});

test('official logo files are used when present', async () => {
  const { mkdtempSync, mkdirSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { pathToFileURL } = await import('node:url');
  const { detectBrand } = await import('../src/brand.js');
  const dir = mkdtempSync(join(tmpdir(), 'brand-'));
  mkdirSync(join(dir, 'brand'));
  const url = pathToFileURL(dir + '/');
  assert.deepEqual(detectBrand(url), { thetaXiLogo: null, georgiaTechLogo: null });
  writeFileSync(join(dir, 'brand', 'theta-xi-logo.png'), '');
  assert.equal(detectBrand(url).thetaXiLogo, '/static/brand/theta-xi-logo.png');
  const html = homePage({
    user: { email: 'a@gttx.org' },
    sections: [],
    brand: { thetaXiLogo: '/static/brand/theta-xi-logo.png', georgiaTechLogo: null },
  });
  assert.match(html, /src="\/static\/brand\/theta-xi-logo\.png"/);
});

test('widget size and type options are validated', () => {
  const one = (extra) => validateResources({ sections: [{ title: 'S', resources: [{ title: 'R', url: '', ...extra }] }] });
  assert.equal(one({}).at(0).resources[0].size, 'small');
  assert.equal(one({ size: 'large' })[0].resources[0].size, 'large');
  assert.throws(() => one({ size: 'huge' }), /size must be one of/);
  assert.throws(() => one({ widget: 'weather' }), /widget must be one of/);
  const html = homePage({ user: { email: 'a@gttx.org' }, sections: one({ widget: 'gpa', url: 'https://docs.google.com/spreadsheets/d/x' }) });
  assert.match(html, /data-gpa/);
});
