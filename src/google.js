// Thin wrapper around Google's official library. The app only talks to this
// interface, which lets the tests swap in a fake Google.
import { OAuth2Client, CodeChallengeMethod } from 'google-auth-library';

export function createGoogleAuth(config) {
  const redirectUri = `${config.baseUrl}/auth/google/callback`;
  const client = new OAuth2Client({
    clientId: config.googleClientId,
    clientSecret: config.googleClientSecret,
    redirectUri,
  });

  return {
    redirectUri,

    createPkcePair() {
      return client.generateCodeVerifierAsync();
    },

    getAuthUrl({ state, nonce, codeChallenge }) {
      return client.generateAuthUrl({
        access_type: 'online',
        scope: ['openid', 'email', 'profile'],
        state,
        nonce,
        // `hd` only pre-selects the account picker. The real check happens on
        // the server after the token is verified (see auth.js).
        hd: config.allowedDomain,
        prompt: 'select_account',
        code_challenge: codeChallenge,
        code_challenge_method: CodeChallengeMethod.S256,
      });
    },

    // Exchanges the one-time code for tokens and verifies the ID token's
    // signature, issuer, audience and expiry. Returns the token payload.
    async verifyCode({ code, codeVerifier }) {
      const { tokens } = await client.getToken({ code, codeVerifier });
      if (!tokens.id_token) throw new Error('Google did not return an ID token');
      const ticket = await client.verifyIdToken({
        idToken: tokens.id_token,
        audience: config.googleClientId,
      });
      return ticket.getPayload();
    },
  };
}
