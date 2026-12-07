"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/goals", label: "Goals" },
  { href: "/check-ins/current", label: "Week" },
  { href: "/profile", label: "You" },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href.startsWith("/check-ins")) return pathname.startsWith("/check-ins");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MainNav({ variant }: { variant: "header" | "tabs" }) {
  const pathname = usePathname();
  const links = variant === "header" ? navLinks.filter((link) => link.href !== "/profile") : navLinks;
  if (variant === "tabs") {
    return (
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 backdrop-blur md:hidden">
        <div className="grid grid-cols-4 pb-[env(safe-area-inset-bottom)]">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(pathname, link.href) ? "page" : undefined}
              className={cn(
                "px-2 py-3 text-center text-[11px] tracking-[0.14em] text-muted-foreground uppercase",
                isActive(pathname, link.href) && "text-foreground",
              )}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </nav>
    );
  }
  return (
    <nav className="hidden items-center gap-1 md:flex">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={isActive(pathname, link.href) ? "page" : undefined}
          className={cn(
            "rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground",
            isActive(pathname, link.href) && "bg-muted text-foreground",
          )}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
