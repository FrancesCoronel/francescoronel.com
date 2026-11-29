import Image from "next/image";
import Link from "next/link";
import { inviteHref } from "@/lib/speaking";

interface CtaCard {
  label: string;
  description: string;
  href: string;
  image: string;
}

interface ActionCardsProps {
  cards?: CtaCard[];
}

const defaultCards: CtaCard[] = [
  {
    label: "Essays",
    description: "How companies adopt agentic AI, for everyone",
    href: "/essays",
    image: "/images/assets/newsletter-cta.webp",
  },
  {
    label: "Speaking",
    description: "Invite me to judge or speak",
    href: inviteHref("home"),
    image: "/images/assets/speaking-microphone.png",
  },
  {
    label: "Work",
    description: "Browse my projects and work",
    href: "/work",
    image: "/images/assets/rocket-illustration.webp",
  },
  {
    label: "Newsletter",
    description: "Get new essays and talks in your inbox",
    href: "/#newsletter",
    image: "/images/assets/heart-chat-bubble.webp",
  },
];

export function ActionCards({ cards = defaultCards }: ActionCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {cards.map((cta, index) => (
        <Link
          key={cta.label}
          href={cta.href}
          className="group flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface-raised px-4 py-4 text-center transition-all hover:border-horchata-400 hover:shadow-md sm:flex-row sm:items-center sm:gap-4 sm:px-6 sm:py-5 sm:text-left dark:hover:border-navy-500"
        >
          <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center sm:h-24 sm:w-24">
            <Image
              src={cta.image}
              alt=""
              width={96}
              height={96}
              className="h-14 w-14 object-contain sm:h-24 sm:w-24"
              aria-hidden="true"
              sizes="(max-width: 640px) 56px, 96px"
              loading="lazy"
            />
          </div>
          <div className="flex-1">
            <p className="font-bold text-navy-900 dark:text-horchata-100">
              {cta.label}
            </p>
            <p className="text-sm text-navy-600 dark:text-horchata-400">
              {cta.description}
            </p>
          </div>
          <svg
            className="hidden h-5 w-5 text-navy-300 transition-transform group-hover:translate-x-1 sm:block dark:text-navy-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 5l7 7-7 7"
            />
          </svg>
        </Link>
      ))}
    </div>
  );
}
