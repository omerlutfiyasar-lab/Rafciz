export type ProMembership = {
  role: string;
  status: string;
  freeAccessUntil?: string | null;
  verificationStatus?: string | null;
  trialEndsAt?: string | null;
  paidUntil?: string | null;
};

export function hasTemporaryFreeAccess() {
  const setting = process.env.FURNECTO_FREE_ACCESS;
  return setting === undefined ? process.env.FURNECTO_RUNTIME === "hostinger" : setting === "1";
}

export function allowsDocumentFreeRegistration() {
  return process.env.FURNECTO_RUNTIME === "hostinger" || hasTemporaryFreeAccess();
}

export function hasActiveFreeAccess(member: ProMembership | null, now = Date.now()) {
  return Boolean(hasTemporaryFreeAccess() && (member?.status === "active" || member?.status === "pending_verification") &&
    member.freeAccessUntil && Date.parse(member.freeAccessUntil) > now);
}

export function hasActivePro(member: ProMembership | null, now = Date.now()) {
  return Boolean(member && member.role === "pro" && member.status === "active" &&
    (allowsDocumentFreeRegistration() || member.verificationStatus === "approved") &&
    (hasActiveFreeAccess(member, now) ||
      [member.trialEndsAt, member.paidUntil].some(value => value && Date.parse(value) > now)));
}
