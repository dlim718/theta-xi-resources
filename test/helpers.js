import request from 'supertest';
import { createApp } from '../src/app.js';
import { validateResources } from '../src/resources.js';

export const testConfig = {
  isProduction: false,
  port: 0,
  baseUrl: 'http://localhost:3000',
  allowedDomain: 'gttx.org',
  googleClientId: 'test-client-id',
  googleClientSecret: 'test-client-secret',
  sessionKeys: ['test-session-secret-that-is-long-enough-123'],
  sessionMaxAgeHours: 168,
};

export const testResources = validateResources({
  sections: [
    {
      title: 'Academics',
      resources: [
        { title: 'The Word', url: 'https://example.com/word' },
        { title: 'GPA Calculator', url: '' },
      ],
    },
    { title: 'Past tests', resources: [] },
  ],
});

// Stands in for Google. `account` is what the verified ID token will say.
export function fakeGoogle(account = {}) {
  const google = {
    lastAuthRequest: null,
    account: {
      email: 'brother@gttx.org',
      email_verified: true,
      hd: 'gttx.org',
      name: 'Test Brother',
      ...account,
    },
    nonceOverride: undefined,
    async createPkcePair() {
      return { codeVerifier: 'verifier-123', codeChallenge: 'challenge-123' };
    },
    getAuthUrl(opts) {
      google.lastAuthRequest = opts;
      return `https://accounts.google.com/o/oauth2/v2/auth?state=${encodeURIComponent(opts.state)}`;
    },
    async verifyCode({ code, codeVerifier }) {
      if (code === 'bad-code') throw new Error('invalid_grant');
      if (codeVerifier !== 'verifier-123') throw new Error('PKCE mismatch');
      const nonce = google.nonceOverride ?? google.lastAuthRequest.nonce;
      return { ...google.account, nonce };
    },
  };
  return google;
}

export function makeApp({ account, config, now } = {}) {
  const google = fakeGoogle(account);
  const app = createApp({
    config: { ...testConfig, ...config },
    google,
    resources: testResources,
    now,
  });
  return { app, google, agent: request.agent(app) };
}

// Runs the whole Google sign-in round trip with a cookie-keeping agent.
export async function signIn(agent, { code = 'good-code', tamperState = false } = {}) {
  const start = await agent.get('/auth/google');
  const location = new URL(start.headers.location);
  let state = location.searchParams.get('state');
  if (tamperState) state = `${state}x`;
  return agent.get(`/auth/google/callback?state=${encodeURIComponent(state)}&code=${code}`);
}
