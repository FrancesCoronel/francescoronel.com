import Image from "next/image";
import { HolaGreeting } from "@/components/ui/eggs/hola-greeting";
import { HEADSHOT } from "@/lib/metadata";
import { EggButton } from "@/components/ui/egg-button";
import { EmojiCard } from "@/components/ui/eggs/emoji-card";
import type { Egg } from "@/lib/eggs";
import { RightNow } from "@/components/ui/right-now";
import { ActionCards } from "./action-cards";
import { ButtonLink } from "@/components/ui/button";
import { inviteHref } from "@/lib/speaking";

type Descriptor = {
  text: string;
  emoji: string;
  /** Makes the emoji a button that starts an Easter egg. */
  egg?: { egg: Egg; trigger: string; label: string };
  /** The emoji's Unicode name, shown with its code points when the emoji is pressed (unless it starts an egg). */
  name: string;
};

const EGG_BUTTON = "inline-block rounded transition-transform hover:scale-125 active:scale-95 motion-reduce:transition-none";

const descriptors: Descriptor[] = [
  { text: "Senior Software Engineer, Agentic SDLC @ Slack", emoji: "👩🏽‍💻", name: "Woman technologist: medium skin tone" },
  { text: "Writer & Speaker on AI Adoption", emoji: "🎤", name: "Microphone" },
  { text: "Product Engineer Turned AI DevXP Engineer", emoji: "🧭", name: "Compass" },
  { text: "Proud Peruvian-American", emoji: "🇵🇪", name: "Flag: Peru", egg: { egg: "peru", trigger: "hero_flag", label: "Celebrate Peru" } },
  { text: "Latinos 40 Under 40, SF/Silicon Valley", emoji: "🌉", name: "Bridge at night" },
];

/** Keeps the emoji on the same line as the last word, so it never wraps alone. */
function withTrailingEmoji({ text, emoji, egg, name }: Descriptor) {
  const i = text.lastIndexOf(" ");
  return (
    <>
      {text.slice(0, i + 1)}
      <span className="whitespace-nowrap">
        {text.slice(i + 1)}{" "}
        {egg ? (
          <EggButton {...egg} className={EGG_BUTTON}>
            {emoji}
          </EggButton>
        ) : (
          <EmojiCard emoji={emoji} name={name} />
        )}
      </span>
    </>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden pb-16 pt-12 md:pb-24 md:pt-20">
      {/* Subtle warm gradient background */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-horchata-50/60 via-transparent to-transparent dark:from-navy-900/40" />

      {/* Top section: Name + Avatars */}
      <div className="relative mx-auto max-w-[var(--container-max)] px-6">
        <div className="flex flex-col items-center gap-8 md:flex-row md:gap-12 lg:gap-16">
          {/* Text content */}
          <div className="w-full flex-1 text-left">
            <h1 className="text-2xl font-black leading-[1.1] tracking-tight text-navy-900 dark:text-horchata-100 sm:text-3xl md:text-5xl lg:text-6xl xl:text-7xl">
              <HolaGreeting />
            </h1>

            <p className="mt-4 text-lg font-semibold leading-snug text-navy-800 dark:text-horchata-200 md:text-xl lg:text-2xl">
              I help engineers and everyone else build with AI{" "}
              <span className="whitespace-nowrap">
                agents.{" "}
                <span className="inline-block" aria-hidden="true">
                  🚀
                </span>
              </span>
            </p>

            {/* Phones: the booking and invite links sit below the photo and cards, so bring them up here */}
            <div className="mt-5 flex flex-col gap-3 sm:flex-row md:hidden">
              <ButtonLink href="/mentoring#book">Book a call</ButtonLink>
              <ButtonLink href={inviteHref("home_hero")} variant="secondary">
                Invite me to speak
              </ButtonLink>
            </div>

            {/* Emoji descriptors */}
            <div className="mt-6 flex flex-col gap-2">
              {descriptors.map((d) => (
                <p
                  key={d.text}
                  className="text-sm text-navy-600 dark:text-white/70 md:text-base lg:text-lg"
                >
                  {withTrailingEmoji(d)}
                </p>
              ))}
            </div>

            <RightNow compact className="mt-6" />
          </div>

          {/* Circular profile photo + Memoji overlay */}
          <div className="relative flex-shrink-0">
            <div className="relative h-56 w-56 sm:h-64 sm:w-64 md:h-72 md:w-72 lg:h-80 lg:w-80 xl:h-96 xl:w-96">
              <Image
                src={HEADSHOT.src}
                alt={HEADSHOT.alt}
                width={384}
                height={384}
                className="h-full w-full rounded-full object-cover ring-4 ring-horchata-200 drop-shadow-lg dark:ring-navy-600"
                sizes="(max-width: 640px) 224px, (max-width: 768px) 256px, (max-width: 1024px) 288px, (max-width: 1280px) 320px, 384px"
                priority
                fetchPriority="high"
              />
            </div>
          </div>
        </div>

        {/* CTA Cards: phones get the same two links as buttons under the tagline */}
        <div className="mt-12 hidden md:block">
          <ActionCards />
        </div>
      </div>
    </section>
  );
}
