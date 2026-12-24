import { env } from "cloudflare:workers";
import { addUtcMonths } from "./subscription";

type Account = { id: string; email: string; name?: string | null };

export async function initializeFreeAccess(account: Account, now = new Date()) {
  const member = await env.DB.prepare("SELECT free_access_until FROM memberships WHERE user_id = ?")
    .bind(account.id).first<{ free_access_until: string | null }>();
  if (member?.free_access_until) return;

  const timestamp = now.toISOString();
  await env.DB.prepare(`
    INSERT INTO memberships (user_id, email, display_name, created_at, updated_at, free_access_until)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET free_access_until = excluded.free_access_until
    WHERE memberships.free_access_until IS NULL
  `).bind(account.id, account.email, account.name ?? "", timestamp, timestamp,
    addUtcMonths(now, 6).toISOString()).run();
}
