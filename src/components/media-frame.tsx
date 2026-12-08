import Image from "next/image";
import { cn } from "@/lib/utils";

export function MediaFrame({
  id,
  alt,
  className,
  priority = false,
}: {
  id: string;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-[#101010]", className)}>
      <Image
        src={`/api/media/${id}`}
        alt={alt}
        fill
        priority={priority}
        unoptimized
        sizes="(min-width: 768px) 1100px, 100vw"
        className="object-cover"
      />
    </div>
  );
}
