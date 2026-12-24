import { env } from "cloudflare:workers";
import { requireChatGPTUser } from "../chatgpt-auth";
import { isAppAdmin } from "@/lib/admin-access";
import { hasActiveFreeAccess, hasActivePro, hasTemporaryFreeAccess, type ProMembership } from "@/lib/pro-access";
import SavedDesigns from "./saved-designs";

export const dynamic = "force-dynamic";

export default async function Page() {
  const user = await requireChatGPTUser("/tasarimlar");
  if (!hasTemporaryFreeAccess() || isAppAdmin(user.email)) return <SavedDesigns />;
  const membership = await env.DB.prepare(`
    SELECT role, status, verification_status verificationStatus, free_access_until freeAccessUntil,
      trial_ends_at trialEndsAt, paid_until paidUntil FROM memberships WHERE user_id = ?
  `).bind(user.id).first<ProMembership>();
  return <SavedDesigns readOnly={!hasActiveFreeAccess(membership) && !hasActivePro(membership)} />;
}
