import Image from "next/image";
import { cn } from "@/lib/utils";

/** The Brandsquare lion, cropped to a circle. The source is 256px, sharp up to 128px on retina. */
export default function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <Image
      src="/brand/brandsquare-mark.png"
      alt="Brandsquare"
      width={size}
      height={size}
      priority
      className={cn("shrink-0 rounded-full ring-1 ring-black/5", className)}
    />
  );
}
