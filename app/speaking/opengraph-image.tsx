import { renderShareCard } from "@/components/og/share-card";
import { SHARE_CARD_SIZE } from "@/lib/share-card";

export const size = SHARE_CARD_SIZE;
export const contentType = "image/jpeg";
export const alt = "Frances Coronel, speaker";

export default function Image() {
  return renderShareCard({
    label: "Speaking · Workshops",
    title: "Talks and workshops on building with AI agents",
  });
}
