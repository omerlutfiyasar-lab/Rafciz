export type ProMembership = {
  role: string;
  status: string;
  verificationStatus?: string | null;
  trialEndsAt?: string | null;
  paidUntil?: string | null;
};

export function hasTemporaryFreeAccess() {
  const setting = process.env.FURNECTO_FREE_ACCESS;
  return setting === undefined ? process.env.FURNECTO_RUNTIME === "hostinger" : setting === "1";
}

export function hasActivePro(member: ProMembership | null, now = Date.now()) {
  return Boolean(member &&
    member.role === "pro" &&
    member.status === "active" &&
    member.verificationStatus === "approved" &&
    (hasTemporaryFreeAccess() ||
      [member.trialEndsAt, member.paidUntil].some(value => value && Date.parse(value) > now)));
}
