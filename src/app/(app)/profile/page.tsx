import { PersonFace } from "@/components/person-face";
import { ProfileForm } from "@/components/profile-form";
import { buttonVariants } from "@/components/ui/button";
import { logout } from "@/server/actions";
import { getSessionUser } from "@/server/session";
import { redirect } from "next/navigation";
import { cn } from "@/lib/utils";

export default async function ProfilePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-8">
      <div className="flex items-center gap-4">
        <PersonFace name={user.name} mediaId={user.avatarMediaId} size="lg" />
        <div>
          <p className="text-[11px] tracking-[0.22em] text-muted-foreground uppercase">Profile</p>
          <h1 className="mt-2 font-serif text-5xl tracking-tight">{user.name}</h1>
        </div>
      </div>
      <ProfileForm name={user.name} loginName={user.loginName} />
      <form action={logout}>
        <button type="submit" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-4 md:hidden")}>
          Sign out
        </button>
      </form>
    </div>
  );
}
