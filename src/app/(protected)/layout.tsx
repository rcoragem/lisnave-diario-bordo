import { requireSession } from "@/lib/supabase/require-session";
import { getProfile } from "@/lib/supabase/profile";
import { logout } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { ViewTabs } from "./view-tabs";

export default async function ProtectedLayout({
  children,
}: LayoutProps<"/">) {
  const claims = await requireSession();
  const profile = await getProfile(claims.sub as string);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-14 items-center justify-between border-b bg-white px-4">
        <div className="flex items-center gap-6">
          <span className="text-base font-semibold">Diário de Bordo</span>
          <ViewTabs isAdmin={profile?.role === "admin"} />
        </div>
        <form action={logout}>
          <Button
            type="submit"
            variant="ghost"
            className="h-11 hover:text-blue-600 focus-visible:text-blue-600"
          >
            Sair
          </Button>
        </form>
      </header>
      <main className="p-4">{children}</main>
    </div>
  );
}
