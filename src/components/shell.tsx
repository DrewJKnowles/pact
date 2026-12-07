import Link from "next/link";
import { MainNav } from "@/components/main-nav";
import { buttonVariants } from "@/components/ui/button";
import { logout } from "@/server/actions";
import { PersonFace } from "@/components/person-face";
import type { SessionUser } from "@/server/session";
import { cn } from "@/lib/utils";

export function Shell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  return (
    <div className="min-h-full">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-6 px-5 md:px-8">
          <Link href="/" className="font-serif text-2xl tracking-tight">
            Pact
          </Link>
          <MainNav variant="header" />
          <div className="flex items-center gap-3">
            <Link href="/profile" className="flex items-center gap-2 text-sm">
              <PersonFace name={user.name} mediaId={user.avatarMediaId} />
              <span className="hidden sm:inline">{user.name}</span>
            </Link>
            <form action={logout} className="hidden md:block">
              <button type="submit" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-5 pt-8 pb-28 md:px-8 md:pt-12 md:pb-20">{children}</main>
      <MainNav variant="tabs" />
    </div>
  );
}
