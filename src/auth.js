// Pure access-control rules, kept separate so they are easy to test.

export function emailInDomain(email, domain) {
  if (typeof email !== 'string') return false;
  const lower = email.trim().toLowerCase();
  const at = lower.lastIndexOf('@');
  return at > 0 && lower.slice(at + 1) === domain;
}

// `payload` is the verified Google ID token payload.
// All three checks must pass:
//  - Google has verified the address
//  - `hd` (hosted domain) is set, which only happens for Google Workspace
//    accounts, and matches our domain. A personal Google account that merely
//    uses a gttx.org address has no `hd` and is rejected.
//  - the address itself is in our domain
export function isAllowedAccount(payload, domain) {
  if (!payload || typeof payload !== 'object') return false;
  if (payload.email_verified !== true) return false;
  if (typeof payload.hd !== 'string' || payload.hd.toLowerCase() !== domain) return false;
  return emailInDomain(payload.email, domain);
}

// Only allow redirects back to paths on this site after sign-in.
export function isSafeReturnPath(value) {
  return (
    typeof value === 'string' &&
    value.length <= 500 &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !value.includes('\\') &&
    !/[\u0000-\u001f]/.test(value) &&
    !value.startsWith('/auth/') &&
    !value.startsWith('/login') &&
    !value.startsWith('/logout')
  );
}
