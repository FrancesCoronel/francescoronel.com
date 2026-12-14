// X reads twitter:image first, so posts get the same generated card there.
import Image, { generateStaticParams as staticParams } from "./opengraph-image";
import { SHARE_CARD_SIZE } from "@/lib/share-card";

export const size = SHARE_CARD_SIZE;
export const contentType = "image/png";
export const alt = "Blog post by Frances Coronel";
export const generateStaticParams = staticParams;
export default Image;
