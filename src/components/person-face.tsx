import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function PersonFace({
  name,
  mediaId,
  size = "default",
}: {
  name: string;
  mediaId: string | null;
  size?: "sm" | "default" | "lg";
}) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <Avatar size={size}>
      {mediaId ? <AvatarImage src={`/api/media/${mediaId}`} alt="" /> : null}
      <AvatarFallback className="bg-muted font-serif text-foreground">{initial}</AvatarFallback>
    </Avatar>
  );
}
