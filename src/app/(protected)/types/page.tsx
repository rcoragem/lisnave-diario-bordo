import { requireSession } from "@/lib/supabase/require-session";
import { createClient } from "@/lib/supabase/server";
import { AddTypeDialog } from "./add-type-dialog";
import { EditTypeForm } from "./edit-type-form";
import { DeleteTypeButton } from "./delete-type-button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function TypesPage() {
  const supabase = await createClient();
  const [, { data: types }] = await Promise.all([
    requireSession(),
    supabase.from("types").select("id, name, color").is("deleted_at", null).order("name"),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Types</h1>
          <p className="text-sm text-muted-foreground">
            Categorias usadas para classificar as tarefas.
          </p>
        </div>
        <AddTypeDialog />
      </div>

      {types && types.length > 0 ? (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead className="w-0">
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {types.map((type) => (
                <TableRow key={type.id}>
                  <TableCell>
                    <EditTypeForm id={type.id} name={type.name} color={type.color} />
                  </TableCell>
                  <TableCell>
                    <DeleteTypeButton id={type.id} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed py-16 text-center">
          <p className="text-sm text-muted-foreground">Ainda não há types.</p>
        </div>
      )}
    </div>
  );
}
