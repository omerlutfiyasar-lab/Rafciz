// Only emails from the authenticated server session may be passed here.
const adminEmails = new Set([
  "omerlutfiyasar@gmail.com",
  "omerr_ank@hotmail.com",
]);

export function isAppAdmin(email: string | null | undefined): boolean {
  return typeof email === "string" && adminEmails.has(email.trim().toLowerCase());
}
