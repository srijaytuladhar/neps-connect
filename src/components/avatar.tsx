import Image from "next/image";
import { publicUrl } from "@/lib/storage/public-url";
import { cn } from "@/lib/utils";

interface Props {
  name: string;
  avatarKey?: string | null;
  /** External picture from Google, used until the user uploads one. */
  image?: string | null;
  size?: number;
  square?: boolean;
  className?: string;
}

export function Avatar({ name, avatarKey, image, size = 40, square, className }: Props) {
  const src = publicUrl(avatarKey) ?? image;
  const shape = square ? "rounded-xl" : "rounded-full";

  if (!src) {
    return (
      <span
        aria-hidden
        style={{ width: size, height: size, fontSize: size * 0.4 }}
        className={cn("grid shrink-0 place-items-center bg-muted font-medium", shape, className)}
      >
        {[...name.trim()][0]?.toUpperCase() ?? "?"}
      </span>
    );
  }
  return (
    <Image
      src={src}
      alt={name}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={cn("shrink-0 object-cover", shape, className)}
    />
  );
}
