"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { AddTypeForm } from "./add-type-form";

export function AddTypeDialog() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus />
          Novo type
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo type</DialogTitle>
          <DialogDescription>
            Cria uma categoria para classificar tarefas.
          </DialogDescription>
        </DialogHeader>
        <AddTypeForm onSuccess={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
