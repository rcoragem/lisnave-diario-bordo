// Matches the hardcoded email check in public.is_superadmin() (see
// 20261216210000_audit_log.sql) -- a single-person capability (reading
// the audit log), not a role anyone can grant through the UI.
export const SUPERADMIN_EMAIL = "rodrigo.coragem9@gmail.com";

export function isSuperadmin(email: string | null | undefined): boolean {
  return email === SUPERADMIN_EMAIL;
}
