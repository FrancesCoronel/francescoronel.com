import Image from "next/image";
import { cardEmojiSrc } from "@/lib/card-emoji";

/**
 * A textless card picture: one 3D emoji on the brick blob over a dotted linen
 * background. Fills its parent, so give the parent a size or aspect ratio.
 */
export function EmojiTile({ emoji, className = "" }: { emoji: string; className?: string }) {
  return (
    <div
      aria-hidden="true"
      data-emoji-tile={emoji}
      className={`flex h-full w-full items-center justify-center bg-surface-muted bg-[radial-gradient(var(--color-line)_1.2px,transparent_1.2px)] bg-[length:14px_14px] ${className}`}
    >
      <div className="flex aspect-square h-[72%] -rotate-6 items-center justify-center rounded-[42%_58%_63%_37%/45%_40%_60%_55%] bg-brand-fill transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105 motion-reduce:transition-none">
        <Image
          src={cardEmojiSrc(emoji)}
          alt=""
          width={256}
          height={256}
          sizes="128px"
          className="h-[78%] w-[78%] rotate-6 object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.25)]"
        />
      </div>
    </div>
  );
}
