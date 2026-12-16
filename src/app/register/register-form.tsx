"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { register, type RegisterState } from "./actions";

const initialState: RegisterState = { error: null, success: false };

export function RegisterForm() {
  const [state, formAction, isPending] = useActionState(register, initialState);

  return (
    <Card className="p-6 xl:p-8">
      <CardContent className="flex flex-col gap-4 px-0">
        <h1 className="text-[28px] font-semibold leading-tight">Criar conta</h1>

        {state.success ? (
          <Alert>
            <AlertTitle>Conta criada.</AlertTitle>
            <AlertDescription>
              Confirme o seu email para poder entrar, depois{" "}
              <Link href="/login" className="underline">
                inicie sessão
              </Link>
              .
            </AlertDescription>
          </Alert>
        ) : (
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
                autoComplete="new-password"
                required
                minLength={6}
                className="focus-visible:ring-blue-600"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="confirmPassword" className="text-sm font-semibold">
                Confirmar password
              </Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                className="focus-visible:ring-blue-600"
              />
            </div>
            {state.error && (
              <Alert variant="destructive">
                <AlertTitle>{state.error}</AlertTitle>
              </Alert>
            )}
            <Button
              type="submit"
              disabled={isPending}
              className="h-11 w-full bg-blue-600 text-white hover:bg-blue-600/90"
            >
              Criar conta
            </Button>
            <Link href="/login" className="text-center text-sm underline">
              Já tenho conta
            </Link>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
