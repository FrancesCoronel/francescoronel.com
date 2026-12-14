import Image from "next/image";
import { SectionHeader } from "@/components/ui/section-header";

export interface LifePhoto {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
  /** CSS object-position, so faces stay in the crop */
  focus?: string;
}

export const LIFE_PHOTOS: LifePhoto[] = [
  { src: "/images/life/sunset-beach.jpg", alt: "Frances and Andrew smiling on the beach at sunset", caption: "Sunset on the coast 🌅", width: 1200, height: 859, focus: "70% 60%" },
  { src: "/images/life/pride-luna.jpg", alt: "Frances in a rainbow flower crown next to Andrew, who is holding Luna the corgi at Pride", caption: "Pride with Luna 🏳️‍🌈", width: 1200, height: 801, focus: "50% 40%" },
  { src: "/images/life/yosemite.jpg", alt: "Frances and Andrew in winter jackets in front of El Capitan in Yosemite", caption: "Yosemite in winter 🏔️", width: 1200, height: 1200, focus: "50% 70%" },
  { src: "/images/life/usc-commencement.jpg", alt: "Frances with Andrew in his USC doctoral cap and gown", caption: "Andrew's Ph.D. at USC 🎓", width: 1200, height: 1200 },
  { src: "/images/life/central-park.jpg", alt: "Frances and Andrew by the lake in Central Park with the Manhattan skyline behind them", caption: "Central Park, New York 🗽", width: 1200, height: 904, focus: "50% 70%" },
  { src: "/images/life/wine-country.jpg", alt: "Andrew and Frances at a vineyard picnic table, Frances holding a bottle of grape juice", caption: "Grape juice in wine country 🍇", width: 1200, height: 900, focus: "40% 50%" },
  { src: "/images/life/gala.jpg", alt: "Andrew in a tuxedo and Frances in a navy gown, dressed up for a night out", caption: "Dressed up for a gala ✨", width: 900, height: 1200, focus: "50% 30%" },
];

interface LifeSectionProps {
  photos?: LifePhoto[];
}

/**
 * Photos of Frances and her partner Andrew. Sits right under the Languages
 * section on About and shares its light background, so it has no top padding.
 */
export function LifeSection({ photos = LIFE_PHOTOS }: LifeSectionProps) {
  return (
    <section id="life" className="scroll-mt-32 pb-16 md:pb-20">
      <div className="mx-auto max-w-[var(--container-max)] px-6">
        <SectionHeader label="Outside Work" title="Andrew & Me ❤️" />
        <p className="mt-3 max-w-2xl text-ink-muted">
          My partner{" "}
          <a
            href="https://andrewtrodriguez.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-horchata-700 underline underline-offset-2 hover:text-horchata-800 dark:text-horchata-400 dark:hover:text-horchata-300"
          >
            Andrew
          </a>{" "}
          and I, out exploring together.
        </p>
      </div>
      <ul
        tabIndex={0}
        aria-label="Photos of Frances and Andrew"
        className="mx-auto mt-8 flex max-w-[var(--container-max)] snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pb-4 [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-horchata-700"
      >
        {photos.map((photo) => (
          <li key={photo.src} className="w-64 shrink-0 snap-start sm:w-72">
            <figure>
              <div className="overflow-hidden rounded-2xl border border-line bg-surface-raised">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  width={photo.width}
                  height={photo.height}
                  sizes="(max-width: 640px) 256px, 288px"
                  className="aspect-[4/5] w-full object-cover"
                  style={photo.focus ? { objectPosition: photo.focus } : undefined}
                />
              </div>
              <figcaption className="mt-2 text-sm font-semibold text-ink">{photo.caption}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
