import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";
import { AddTypeForm } from "./add-type-form";

export default async function ProtectedHomePage() {
  const claims = await requireSession();
  const supabase = await createClient();
  const { data: types } = await supabase
    .from("types")
    .select("id, name, color")
    .order("name");

  return (
    <div className="flex flex-col gap-4">
      <p>Sessão iniciada como {claims.email}</p>

      <section className="mt-6">
        <h2 className="text-xl font-semibold">Types</h2>

        {types && types.length > 0 ? (
          <ul className="mt-4 flex flex-col gap-2">
            {types.map((type) => (
              <li key={type.id} className="flex items-center gap-2">
                <span
                  className="size-4 rounded-full"
                  style={{ backgroundColor: type.color }}
                />
                <span>{type.name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            Ainda não há types.
          </p>
        )}

        <AddTypeForm />
      </section>
    </div>
  );
}
