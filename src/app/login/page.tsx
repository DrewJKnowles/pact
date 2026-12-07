import type { Metadata } from "next";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-col justify-center px-5 py-20">
      <p className="rise text-[11px] tracking-[0.22em] text-muted-foreground uppercase">Drew & Kareem</p>
      <h1 className="rise mt-4 font-serif text-6xl tracking-tight" style={{ animationDelay: "80ms" }}>
        Pact
      </h1>
      <p className="rise mt-4 text-sm leading-relaxed text-muted-foreground" style={{ animationDelay: "140ms" }}>
        Two names. One number each. The watches when you both get there, then the cars.
      </p>
      <div className="rise mt-10" style={{ animationDelay: "200ms" }}>
        <LoginForm />
      </div>
    </main>
  );
}
