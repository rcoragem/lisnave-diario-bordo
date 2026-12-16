import { RegisterForm } from "./register-form";

export default function RegisterPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center bg-slate-50 px-4 pt-12">
      <div className="w-full max-w-sm">
        <RegisterForm />
      </div>
    </div>
  );
}
