import { LoginForm } from "./login-form";
import { safeNextPath } from "@/lib/safe-next";

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  const { next } = await searchParams;
  const safeNext = safeNextPath(Array.isArray(next) ? next[0] : next);

  return (
    <div className="flex min-h-dvh flex-col items-center bg-slate-50 px-4 pt-12">
      <div className="w-full max-w-sm">
        <LoginForm next={safeNext} />
      </div>
    </div>
  );
}
