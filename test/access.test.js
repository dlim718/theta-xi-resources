import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { makeApp, signIn } from './helpers.js';

test('private pages redirect to sign-in when signed out', async () => {
  const { app } = makeApp();
  for (const path of ['/', '/anything', '/past-tests', '/resources.json', '/src/app.js', '/.env']) {
    const res = await request(app).get(path);
    assert.equal(res.status, 302, path);
    assert.equal(res.headers.location, '/login', path);
    assert.doesNotMatch(res.text, /The Word/, path);
  }
});

test('non-GET requests to private pages get 401, not data', async () => {
  const { app } = makeApp();
  const res = await request(app).post('/').send({});
  assert.equal(res.status, 401);
});

test('public endpoints work without signing in', async () => {
  const { app } = makeApp();
  assert.equal((await request(app).get('/healthz')).status, 200);
  assert.equal((await request(app).get('/login')).status, 200);
  assert.equal((await request(app).get('/static/styles.css')).status, 200);
  const robots = await request(app).get('/robots.txt');
  assert.match(robots.text, /Disallow: \//);
});

test('sign-in page does not list resources', async () => {
  const { app } = makeApp();
  const res = await request(app).get('/login');
  assert.doesNotMatch(res.text, /The Word|example\.com/);
});

test('starting sign-in sends state, nonce and PKCE challenge to Google', async () => {
  const { app, google } = makeApp();
  const res = await request(app).get('/auth/google');
  assert.equal(res.status, 302);
  assert.match(res.headers.location, /^https:\/\/accounts\.google\.com\//);
  assert.ok(google.lastAuthRequest.state.length >= 32);
  assert.ok(google.lastAuthRequest.nonce.length >= 32);
  assert.equal(google.lastAuthRequest.codeChallenge, 'challenge-123');
});

test('a verified gttx.org Workspace account can sign in and see resources', async () => {
  const { agent } = makeApp();
  const cb = await signIn(agent);
  assert.equal(cb.status, 302);
  assert.equal(cb.headers.location, '/');

  const home = await agent.get('/');
  assert.equal(home.status, 200);
  assert.match(home.text, /The Word/);
  assert.match(home.text, /href="https:\/\/example\.com\/word"/);
  assert.match(home.text, /Link coming soon/); // placeholder resource
  assert.match(home.text, /Coming soon\./); // empty section
  assert.match(home.text, /brother@gttx\.org/);
  assert.equal(home.headers['cache-control'], 'no-store');
});

const rejected = {
  'a personal Gmail account': { email: 'someone@gmail.com', hd: undefined },
  'a different Workspace domain': { email: 'someone@gatech.edu', hd: 'gatech.edu' },
  'a gttx.org address without Workspace (no hd claim)': { hd: undefined },
  'an unverified email': { email_verified: false },
  'email_verified as a string': { email_verified: 'true' },
  'a lookalike subdomain': { email: 'x@gttx.org.evil.com', hd: 'gttx.org.evil.com' },
  'a lookalike domain': { email: 'x@evilgttx.org', hd: 'evilgttx.org' },
  'hd matches but email does not': { email: 'x@gmail.com', hd: 'gttx.org' },
  'email matches but hd does not': { email: 'x@gttx.org', hd: 'other.org' },
};

for (const [name, account] of Object.entries(rejected)) {
  test(`rejects ${name}`, async () => {
    const { agent } = makeApp({ account });
    const cb = await signIn(agent);
    assert.equal(cb.status, 403);
    assert.match(cb.text, /Access Denied/);
    const home = await agent.get('/');
    assert.equal(home.status, 302);
    assert.equal(home.headers.location, '/login');
  });
}

test('accepts uppercase domain variations from Google', async () => {
  const { agent } = makeApp({ account: { email: 'Brother@GTTX.org', hd: 'GTTX.ORG' } });
  const cb = await signIn(agent);
  assert.equal(cb.status, 302);
  assert.equal((await agent.get('/')).status, 200);
});

test('rejects a callback whose state does not match (CSRF)', async () => {
  const { agent } = makeApp();
  const cb = await signIn(agent, { tamperState: true });
  assert.equal(cb.headers.location, '/login?error=expired');
  assert.equal((await agent.get('/')).status, 302);
});

test('rejects a callback that was never started', async () => {
  const { agent } = makeApp();
  const cb = await agent.get('/auth/google/callback?state=abc&code=good-code');
  assert.equal(cb.headers.location, '/login?error=expired');
  assert.equal((await agent.get('/')).status, 302);
});

test('state can only be used once', async () => {
  const { agent } = makeApp();
  const start = await agent.get('/auth/google');
  const state = new URL(start.headers.location).searchParams.get('state');
  await agent.get(`/auth/google/callback?state=${state}&code=good-code`);
  await agent.post('/logout');
  const replay = await agent.get(`/auth/google/callback?state=${state}&code=good-code`);
  assert.equal(replay.headers.location, '/login?error=expired');
});

test('rejects an ID token with the wrong nonce (replay)', async () => {
  const { agent, google } = makeApp();
  google.nonceOverride = 'some-other-nonce';
  const cb = await signIn(agent);
  assert.equal(cb.headers.location, '/login?error=failed');
  assert.equal((await agent.get('/')).status, 302);
});

test('handles a failed code exchange', async () => {
  const { agent } = makeApp();
  const cb = await signIn(agent, { code: 'bad-code' });
  assert.equal(cb.headers.location, '/login?error=failed');
});

test('handles the user cancelling at Google', async () => {
  const { agent } = makeApp();
  await agent.get('/auth/google');
  const cb = await agent.get('/auth/google/callback?error=access_denied');
  assert.equal(cb.headers.location, '/login?error=cancelled');
});

test('sign-in attempts expire after 10 minutes', async () => {
  let t = 1_000_000;
  const { agent } = makeApp({ now: () => t });
  const start = await agent.get('/auth/google');
  const state = new URL(start.headers.location).searchParams.get('state');
  t += 11 * 60 * 1000;
  const cb = await agent.get(`/auth/google/callback?state=${state}&code=good-code`);
  assert.equal(cb.headers.location, '/login?error=expired');
});

test('sessions expire on the server after SESSION_MAX_AGE_HOURS', async () => {
  let t = Date.now();
  const { agent } = makeApp({ now: () => t, config: { sessionMaxAgeHours: 1 } });
  await signIn(agent);
  assert.equal((await agent.get('/')).status, 200);
  t += 61 * 60 * 1000;
  assert.equal((await agent.get('/')).status, 302);
});

test('a forged or tampered session cookie is ignored', async () => {
  const { app } = makeApp();
  const forged = Buffer.from(
    JSON.stringify({ user: { email: 'brother@gttx.org' }, issuedAt: Date.now() }),
  ).toString('base64');
  const res = await request(app).get('/').set('Cookie', `tx_session=${forged}; tx_session.sig=wrong`);
  assert.equal(res.status, 302);
  const noSig = await request(app).get('/').set('Cookie', `tx_session=${forged}`);
  assert.equal(noSig.status, 302);
});

test('a cookie signed with a different secret is ignored', async () => {
  const a = makeApp({ config: { sessionKeys: ['a'.repeat(40)] } });
  await signIn(a.agent);
  const cookies = (await a.agent.get('/auth/google')).headers['set-cookie'];
  const b = makeApp({ config: { sessionKeys: ['b'.repeat(40)] } });
  const res = await request(b.app).get('/').set('Cookie', cookies.map((c) => c.split(';')[0]).join('; '));
  assert.equal(res.status, 302);
});

test('signing out ends access', async () => {
  const { agent } = makeApp();
  await signIn(agent);
  assert.equal((await agent.get('/')).status, 200);
  const out = await agent.post('/logout');
  assert.equal(out.headers.location, '/login?error=signed_out');
  assert.equal((await agent.get('/')).status, 302);
});

test('returns to the originally requested page after sign-in', async () => {
  const { agent } = makeApp();
  await agent.get('/some/page?x=1');
  const cb = await signIn(agent);
  assert.equal(cb.headers.location, '/some/page?x=1');
  const page = await agent.get('/some/page?x=1');
  assert.equal(page.status, 404); // signed in, page just doesn't exist
});

test('session cookie is HttpOnly and SameSite', async () => {
  const { agent } = makeApp();
  const res = await signIn(agent);
  const cookie = res.headers['set-cookie'].join('\n');
  assert.match(cookie, /httponly/i);
  assert.match(cookie, /samesite=lax/i);
});

test('production cookies are Secure with the __Host- prefix', async () => {
  const { app } = makeApp({ config: { isProduction: true } });
  const res = await request(app).get('/auth/google').set('X-Forwarded-Proto', 'https');
  const cookie = res.headers['set-cookie'].join('\n');
  assert.match(cookie, /__Host-tx_session=/);
  assert.match(cookie, /secure/i);
  assert.ok(res.headers['strict-transport-security']);
});

test('security headers are set', async () => {
  const { app } = makeApp();
  const res = await request(app).get('/login');
  assert.match(res.headers['content-security-policy'], /frame-ancestors 'none'/);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.equal(res.headers['referrer-policy'], 'no-referrer');
  assert.equal(res.headers['x-powered-by'], undefined);
});

test('login error messages are not reflected from the URL', async () => {
  const { app } = makeApp();
  const res = await request(app).get('/login?error=%3Cscript%3Ealert(1)%3C/script%3E');
  assert.doesNotMatch(res.text, /<script>alert/);
});

test('sidebar sections filter the dashboard on the server', async () => {
  const { agent } = makeApp();
  await signIn(agent);
  const all = await agent.get('/');
  assert.match(all.text, /href="\/\?section=academics"/);
  const past = await agent.get('/?section=past-tests');
  assert.equal(past.status, 200);
  assert.match(past.text, /<h1>Past tests<\/h1>/);
  assert.doesNotMatch(past.text, /href="https:\/\/example\.com\/word"/);
  const bogus = await agent.get('/?section=%3Cscript%3E');
  assert.equal(bogus.status, 200);
  assert.doesNotMatch(bogus.text, /<script>/);
});
