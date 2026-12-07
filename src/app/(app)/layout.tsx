import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { SESSION_COOKIE } from "@/lib/constants";
import { getSessionUser } from "@/server/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) {
    if ((await cookies()).get(SESSION_COOKIE)) redirect("/api/auth/logout");
    redirect("/login");
  }
  return <Shell user={user}>{children}</Shell>;
}
