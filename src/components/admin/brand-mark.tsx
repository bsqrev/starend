import Image from "next/image";
import { cn } from "@/lib/utils";

/** The Brandsquare lion, cropped to a circle. The source is 256px, sharp up to 128px on retina. */
export default function BrandMark({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <Image
      src="/brand/brandsquare-mark.png"
      alt=""
      width={size}
      height={size}
      priority
      className={cn("shrink-0 rounded-full", className)}
    />
  );
}
