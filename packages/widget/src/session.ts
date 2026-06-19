// session.ts
// Pure localStorage helpers — no React. Widget.tsx decides *when* these
// run; this file only decides *how* values are stored and read.

const SESSION_PREFIX = 'nexus_sid_';
const TOKEN_PREFIX    = 'nexus_wt_';

interface StoredToken {
  token:     string;
  expiresAt: string;
}

// ─── Anonymous session id ───────────────────────────────────────────────────
// Used by every chat request — public AND private — to group messages into
// one conversation. Created once per agent, persists across reloads.

export function getOrCreateSessionId(agentId: string): string {
  const key = `${SESSION_PREFIX}${agentId}`;
  const existing = localStorage.getItem(key);
  if (existing) return existing;

  const sid = crypto.randomUUID();
  localStorage.setItem(key, sid);
  return sid;
}

// ─── Widget auth token (private agents only) ────────────────────────────────
// Proof of OTP verification. Read on mount to skip the email gate if a
// still-valid token exists; cleared on expiry or a 401 from the agent core.

export function readStoredToken(agentId: string): string | null {
  const raw = localStorage.getItem(`${TOKEN_PREFIX}${agentId}`);
  if (!raw) return null;

  try {
    const { token, expiresAt }: StoredToken = JSON.parse(raw);
    if (new Date(expiresAt) <= new Date()) {
      clearStoredToken(agentId);
      return null;
    }
    return token;
  } catch {
    clearStoredToken(agentId); // malformed entry — treat as absent
    return null;
  }
}

export function storeToken(agentId: string, token: string, expiresAt: string): void {
  localStorage.setItem(`${TOKEN_PREFIX}${agentId}`, JSON.stringify({ token, expiresAt }));
}

export function clearStoredToken(agentId: string): void {
  localStorage.removeItem(`${TOKEN_PREFIX}${agentId}`);
}