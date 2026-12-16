"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { login, type LoginState } from "./actions";

const initialState: LoginState = { error: null };

export function LoginForm({ next }: { next: string }) {
  const [state, formAction, isPending] = useActionState(login, initialState);

  return (
    <Card className="p-6 xl:p-8">
      <CardContent className="flex flex-col gap-4 px-0">
        <h1 className="text-[28px] font-semibold leading-tight">
          Diário de Bordo
        </h1>
        <form action={formAction} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="email" className="text-sm font-semibold">
              Email
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="focus-visible:ring-blue-600"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password" className="text-sm font-semibold">
              Password
            </Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="focus-visible:ring-blue-600"
            />
          </div>
          <input type="hidden" name="next" value={next} />
          {state.error && (
            <Alert variant="destructive">
              <AlertTitle>{state.error}</AlertTitle>
              <AlertDescription>
                Verifique as suas credenciais e tente novamente.
              </AlertDescription>
            </Alert>
          )}
          <Button
            type="submit"
            disabled={isPending}
            className="h-11 w-full bg-blue-600 text-white hover:bg-blue-600/90"
          >
            Entrar
          </Button>
          <Link href="/register" className="text-center text-sm underline">
            Criar conta
          </Link>
        </form>
      </CardContent>
    </Card>
  );
}
