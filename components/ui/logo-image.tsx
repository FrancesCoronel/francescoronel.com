import Image, { type ImageProps } from "next/image";
import { getDarkLogoSrc } from "@/lib/logo-variants";
import { cn } from "@/lib/utils";

/**
 * `next/image` for logos. When a logo is too dark to read on the dark theme,
 * it renders the light `-dark` companion in dark mode instead (see
 * `lib/logo-variants.ts`).
 */
export function LogoImage({ src, alt, className, ...props }: ImageProps) {
  const darkSrc = typeof src === "string" ? getDarkLogoSrc(src) : null;
  if (!darkSrc) return <Image src={src} alt={alt} className={className} {...props} />;
  return (
    <>
      <Image src={src} alt={alt} className={cn(className, "dark:hidden")} {...props} />
      <Image src={darkSrc} alt={alt} className={cn(className, "hidden dark:inline-block")} {...props} />
    </>
  );
}
