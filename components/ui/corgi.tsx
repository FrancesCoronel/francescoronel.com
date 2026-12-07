type CorgiProps = {
  className?: string;
  /** Adds the walk-cycle classes to the legs (the parade animates them; reduced motion turns them off). */
  walking?: boolean;
  title?: string;
};

const FUR = "#d9822b";
const WHITE = "#fffaf5";
const INK = "#3b2418";
const PINK = "#f2a7a0";

/**
 * A hand-drawn Pembroke Welsh Corgi, side view, facing right. Drawn for the
 * Luna and Sueño Easter eggs. Fixed colors so the pup looks the same in both themes.
 */
export function Corgi({ className, walking = false, title }: CorgiProps) {
  const leg = (x: number, phase: "a" | "b") => (
    <g className={walking ? `corgi-leg corgi-leg-${phase}` : undefined}>
      <rect x={x} y={58} width={9} height={17} rx={4} fill={FUR} stroke={INK} strokeWidth={1.5} />
      <rect x={x} y={68} width={9} height={7} rx={3.5} fill={WHITE} stroke={INK} strokeWidth={1.5} />
    </g>
  );

  return (
    <svg
      viewBox="0 0 124 80"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      {/* back legs behind the body */}
      {leg(26, "b")}
      {leg(70, "a")}
      {/* fluffy rump */}
      <circle cx={20} cy={42} r={8} fill={FUR} stroke={INK} strokeWidth={1.5} />
      {/* body */}
      <ellipse cx={52} cy={47} rx={36} ry={17} fill={FUR} stroke={INK} strokeWidth={1.5} />
      <ellipse cx={58} cy={56} rx={24} ry={7} fill={WHITE} />
      {/* front legs */}
      {leg(36, "a")}
      {leg(78, "b")}
      {/* chest ruff */}
      <ellipse cx={84} cy={50} rx={10} ry={11} fill={WHITE} stroke={INK} strokeWidth={1.5} />
      {/* ears */}
      <path d="M80 28 L84 4 L95 22 Z" fill={FUR} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <path d="M83 24 L85 11 L91 21 Z" fill={PINK} />
      <path d="M96 22 L106 3 L109 27 Z" fill={FUR} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <path d="M99 21 L105 10 L106 24 Z" fill={PINK} />
      {/* head */}
      <circle cx={95} cy={34} r={15} fill={FUR} stroke={INK} strokeWidth={1.5} />
      {/* white blaze and muzzle */}
      <path d="M97 20 C100 28 101 33 103 36 L95 44 C93 38 94 28 97 20 Z" fill={WHITE} />
      <ellipse cx={106} cy={41} rx={11} ry={7} fill={WHITE} stroke={INK} strokeWidth={1.5} />
      <circle cx={116} cy={38.5} r={2.8} fill={INK} />
      {/* eye and smile */}
      <circle cx={99} cy={31} r={2.2} fill={INK} />
      <circle cx={99.7} cy={30.3} r={0.7} fill={WHITE} />
      <path d="M104 44 Q108 47 112 44" fill="none" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
      <path d="M107 45.5 Q108.5 51 111 46" fill={PINK} stroke={INK} strokeWidth={1} />
    </svg>
  );
}
