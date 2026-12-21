export function displayName(profile: { name: string | null; email: string } | null | undefined) {
  return profile?.name || profile?.email || "";
}
