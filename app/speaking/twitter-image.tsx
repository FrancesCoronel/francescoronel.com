// X reads twitter:image first, so it gets the same card as opengraph-image.
import Image from "./opengraph-image";
import { SHARE_CARD_SIZE } from "@/lib/share-card";

export const size = SHARE_CARD_SIZE;
export const contentType = "image/png";
export const alt = "Frances Coronel, speaker";
export default Image;
