import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";
import { AddTypeForm } from "./add-type-form";
import { EditTypeForm } from "./edit-type-form";
import { DeleteTypeButton } from "./delete-type-button";

export default async function TypesPage() {
  await requireSession();
  const supabase = await createClient();
  const { data: types } = await supabase
    .from("types")
    .select("id, name, color")
    .order("name");

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Types</h1>

      <ul className="flex flex-col gap-4">
        {types?.map((type) => (
          <li key={type.id} className="flex items-center gap-3">
            <span
              className="size-4 shrink-0 rounded-full"
              style={{ backgroundColor: type.color }}
            />
            <EditTypeForm id={type.id} name={type.name} color={type.color} />
            <DeleteTypeButton id={type.id} />
          </li>
        ))}
      </ul>

      <AddTypeForm />
    </div>
  );
}
