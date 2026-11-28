import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieSession from 'cookie-session';
import helmet from 'helmet';
import { emailInDomain, isAllowedAccount, isSafeReturnPath } from './auth.js';
import * as views from './views.js';

// Only non-sensitive files (CSS, icon) live here. Anything in /public is
// served to anyone, signed in or not. Never put private files in it.
const PUBLIC_DIR = fileURLToPath(new URL('../public', import.meta.url));
const OAUTH_TTL_MS = 10 * 60 * 1000;

const LOGIN_MESSAGES = {
  signed_out: { kind: 'info', text: 'You have been signed out.' },
  cancelled: { kind: 'error', text: 'Sign-in was cancelled.' },
  expired: { kind: 'error', text: 'Your sign-in attempt expired. Please try again.' },
  failed: { kind: 'error', text: 'Sign-in failed. Please try again.' },
};

const randomToken = () => crypto.randomBytes(32).toString('base64url');

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function createApp({ config, google, resources, brand, now = Date.now }) {
  const app = express();
  const maxAgeMs = config.sessionMaxAgeHours * 60 * 60 * 1000;
  const domain = config.allowedDomain;

  app.disable('x-powered-by');
  // Render (and most hosts) terminate HTTPS at a proxy in front of the app.
  if (config.isProduction) app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'style-src': ["'self'"],
          'frame-ancestors': ["'none'"],
          'upgrade-insecure-requests': config.isProduction ? [] : null,
        },
      },
      strictTransportSecurity: config.isProduction,
      referrerPolicy: { policy: 'no-referrer' },
    }),
  );

  // Signed (tamper-proof) session cookie. HttpOnly so page scripts can't read
  // it; Secure + __Host- prefix in production so it only travels over HTTPS
  // and can't be set by another subdomain.
  app.use(
    cookieSession({
      name: config.isProduction ? '__Host-tx_session' : 'tx_session',
      keys: config.sessionKeys,
      httpOnly: true,
      secure: config.isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge: maxAgeMs,
    }),
  );

  app.use('/static', express.static(PUBLIC_DIR, { index: false, maxAge: '1h' }));

  // Nothing below this line may be cached by browsers or proxies, so a
  // private page never lingers on a shared computer after sign-out.
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  function currentUser(req) {
    const s = req.session;
    if (!s || !s.user || typeof s.user.email !== 'string' || typeof s.issuedAt !== 'number') return null;
    // Enforced on the server even if a browser keeps the cookie too long.
    if (now() - s.issuedAt > maxAgeMs || s.issuedAt > now() + 60_000) return null;
    if (!emailInDomain(s.user.email, domain)) return null;
    return s.user;
  }

  // ---------- Public routes (the only ones reachable without signing in) ----------

  app.get('/healthz', (req, res) => res.type('text').send('ok'));

  app.get('/robots.txt', (req, res) => res.type('text').send('User-agent: *\nDisallow: /\n'));

  app.get('/login', (req, res) => {
    if (currentUser(req)) return res.redirect('/');
    const message = LOGIN_MESSAGES[req.query.error] || null;
    res.send(views.loginPage({ domain, message, brand }));
  });

  app.get('/auth/google', async (req, res) => {
    const state = randomToken();
    const nonce = randomToken();
    const { codeVerifier, codeChallenge } = await google.createPkcePair();
    req.session.oauth = { state, nonce, codeVerifier, createdAt: now() };
    res.redirect(google.getAuthUrl({ state, nonce, codeChallenge }));
  });

  app.get('/auth/google/callback', async (req, res) => {
    const pending = req.session.oauth;
    delete req.session.oauth; // one use only
    const { state, code, error } = req.query;

    if (typeof error === 'string') return res.redirect('/login?error=cancelled');
    if (
      !pending ||
      typeof state !== 'string' ||
      typeof code !== 'string' ||
      !safeEqual(state, pending.state) ||
      now() - pending.createdAt > OAUTH_TTL_MS
    ) {
      return res.redirect('/login?error=expired');
    }

    let payload;
    try {
      payload = await google.verifyCode({ code, codeVerifier: pending.codeVerifier });
    } catch (err) {
      console.warn('Google sign-in verification failed:', err.message);
      return res.redirect('/login?error=failed');
    }
    if (!payload || typeof payload.nonce !== 'string' || !safeEqual(payload.nonce, pending.nonce)) {
      return res.redirect('/login?error=failed');
    }

    if (!isAllowedAccount(payload, domain)) {
      req.session = null;
      return res.status(403).send(views.deniedPage({ domain, brand }));
    }

    const returnTo = isSafeReturnPath(req.session.returnTo) ? req.session.returnTo : '/';
    // Replace the whole session so nothing from before sign-in carries over.
    req.session = {
      user: { email: payload.email.toLowerCase(), name: String(payload.name || '') },
      issuedAt: now(),
    };
    res.redirect(returnTo);
  });

  app.post('/logout', (req, res) => {
    req.session = null;
    res.redirect('/login?error=signed_out');
  });

  // ---------- Gate: everything after this requires a verified gttx.org account ----------

  app.use((req, res, next) => {
    const user = currentUser(req);
    if (user) {
      res.locals.user = user;
      return next();
    }
    if (req.method === 'GET' && req.accepts('html')) {
      req.session = isSafeReturnPath(req.originalUrl) ? { returnTo: req.originalUrl } : null;
      return res.redirect('/login');
    }
    res.status(401).type('text').send('Sign-in required');
  });

  // ---------- Private routes ----------

  app.get('/', (req, res) => {
    res.send(views.homePage({
      user: res.locals.user,
      sections: resources,
      brand,
      now: new Date(now()),
      active: typeof req.query.section === 'string' ? req.query.section : null,
    }));
  });

  app.use((req, res) => {
    res.status(404).send(views.notFoundPage({ user: res.locals.user, brand }));
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).send(views.errorPage({ brand }));
  });

  return app;
}
