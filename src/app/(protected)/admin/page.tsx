import { redirect } from "next/navigation";
import { requireSession } from "@/lib/supabase/require-session";
import { getProfile } from "@/lib/supabase/profile";
import { displayName } from "@/lib/display-name";
import { createClient } from "@/lib/supabase/server";
import { RoleForm } from "./role-form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function AdminPage() {
  const claims = await requireSession();
  const profile = await getProfile(claims.sub as string);
  if (profile?.role !== "admin") redirect("/");

  const supabase = await createClient();
  const { data: users } = await supabase
    .from("profiles")
    .select("user_id, email, name, role")
    .order("email");

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Utilizadores</h1>
        <p className="text-sm text-muted-foreground">Gira o papel de cada utilizador.</p>
      </div>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Utilizador</TableHead>
              <TableHead>Role</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(users ?? []).map((user) => (
              <TableRow key={user.user_id}>
                <TableCell className="font-medium">{displayName(user)}</TableCell>
                <TableCell>
                  <RoleForm
                    userId={user.user_id}
                    role={user.role}
                    disabled={user.user_id === claims.sub}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
