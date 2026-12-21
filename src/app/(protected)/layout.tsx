import { cookies } from "next/headers";
import { requireSession } from "@/lib/supabase/require-session";
import { getProfile } from "@/lib/supabase/profile";
import { displayName } from "@/lib/display-name";
import { isSuperadmin } from "@/lib/superadmin";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./app-sidebar";

export default async function ProtectedLayout({
  children,
}: LayoutProps<"/">) {
  const claims = await requireSession();
  const profile = await getProfile(claims.sub as string);
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false";

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar
        isAdmin={profile?.role === "admin"}
        isSuperadmin={isSuperadmin(claims.email as string)}
        name={displayName(profile) || (claims.email as string) || ""}
        role={profile?.role ?? "tecnico"}
      />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="h-4" />
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
