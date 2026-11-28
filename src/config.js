// Reads settings from environment variables and refuses to start if any
// required secret is missing. There are no insecure fallback secrets.

export function loadConfig(env = process.env) {
  const isProduction = env.NODE_ENV === 'production';
  const port = Number(env.PORT) || 3000;
  const baseUrl = (env.BASE_URL || `http://localhost:${port}`).trim().replace(/\/+$/, '');
  const sessionKeys = (env.SESSION_SECRET || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const config = {
    isProduction,
    port,
    baseUrl,
    allowedDomain: (env.ALLOWED_DOMAIN || 'gttx.org').trim().toLowerCase(),
    googleClientId: (env.GOOGLE_CLIENT_ID || '').trim(),
    googleClientSecret: (env.GOOGLE_CLIENT_SECRET || '').trim(),
    sessionKeys,
    sessionMaxAgeHours: Number(env.SESSION_MAX_AGE_HOURS) > 0 ? Number(env.SESSION_MAX_AGE_HOURS) : 168,
  };

  const problems = [];
  if (!config.googleClientId) problems.push('GOOGLE_CLIENT_ID is not set');
  if (!config.googleClientSecret) problems.push('GOOGLE_CLIENT_SECRET is not set');
  if (sessionKeys.length === 0) problems.push('SESSION_SECRET is not set');
  else if (sessionKeys.some((k) => k.length < 32)) problems.push('SESSION_SECRET must be at least 32 characters');
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(config.allowedDomain)) problems.push('ALLOWED_DOMAIN is not a valid domain');
  let parsedBase;
  try {
    parsedBase = new URL(baseUrl);
  } catch {
    problems.push('BASE_URL is not a valid URL');
  }
  if (parsedBase && isProduction && parsedBase.protocol !== 'https:') {
    problems.push('BASE_URL must start with https:// in production');
  }

  if (problems.length) {
    throw new Error(`Configuration error:\n  - ${problems.join('\n  - ')}\nSee .env.example and README.md.`);
  }
  return config;
}
