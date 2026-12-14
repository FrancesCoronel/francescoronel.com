import { renderShareCard } from "@/components/og/share-card";
import { getCategoryBySlug, getPost, getPostSlugs } from "@/lib/content";
import { SHARE_CARD_SIZE, shareCardLabel } from "@/lib/share-card";

export const size = SHARE_CARD_SIZE;
export const contentType = "image/jpeg";
export const alt = "Blog post by Frances Coronel";

export function generateStaticParams() {
  return getPostSlugs().map((slug) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  const category = post?.categories[0] ? getCategoryBySlug(post.categories[0]) : undefined;
  return renderShareCard({
    label: shareCardLabel(category?.name, post?.date ?? ""),
    title: post?.title ?? "Frances Coronel",
    // Small images (most project logos) fall back to the title card
    image: post?.featuredImage || undefined,
  });
}
