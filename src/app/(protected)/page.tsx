import { requireSession } from "@/lib/supabase/require-session";

export default async function ProtectedHomePage() {
  const claims = await requireSession();

  return (
    <div className="flex flex-col gap-4">
      <p>Sessão iniciada como {claims.email}</p>
      <a href="/types" className="text-sm underline">
        Gerir types
      </a>
    </div>
  );
}
