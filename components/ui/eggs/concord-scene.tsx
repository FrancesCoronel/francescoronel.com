import { mix, isDark, type Season, type Tone } from "./concord-sky";

type View = { top: string; horizon: string; diablo: string; hill: string };

// Fixed spots so the scene is the same on every visit (and on the server).
const STARS = [[18, 14, 1.1], [44, 8, 0.8], [70, 22, 1], [96, 10, 0.7], [124, 18, 1.1], [182, 12, 0.8], [206, 26, 1], [232, 8, 0.9], [30, 34, 0.7], [240, 38, 0.7]];
const TUFTS = [14, 34, 58, 84, 108, 134, 152, 178, 204, 226, 246];
const POPPIES = [[22, 116], [30, 120], [64, 113], [92, 118], [118, 112], [150, 117], [172, 121], [188, 114], [230, 118], [244, 122]];
const OAKS: [number, number, number][] = [[36, 104, 1], [52, 106, 0.8], [196, 104, 1], [214, 106, 0.85]];
const RIDGE_OAKS = [[70, 96], [118, 97], [164, 95], [238, 99]];

function Cloud({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="2" rx="16" ry="4" fill={mix(color, "#6b7280", 0.35)} opacity="0.55" />
      <ellipse cx="-6" cy="-1" rx="9" ry="5" fill={color} opacity="0.8" />
      <ellipse cx="5" cy="-2" rx="10" ry="6" fill={color} opacity="0.85" />
    </g>
  );
}

/**
 * The drawing behind the sky clock: Concord's sky, Mount Diablo (shaded, with
 * the summit building and its beacon after dark), a ridge of oaks, and the
 * near hill with grass and the season's touches. 256 by 128, the card's size.
 */
export function ConcordScene({ view, tone, when, glow }: { view: View; tone: Tone; when: Season; glow: { x: number; y: number; sun: boolean } }) {
  const dark = isDark(tone);
  const shade = mix(view.diablo, "#000000", 0.28);
  const ridge = mix(view.diablo, view.hill, 0.55);
  const oak = mix(view.hill, "#000000", dark ? 0.2 : 0.35);
  const fallOak = dark ? oak : "#a0521d";
  const grass = mix(view.hill, "#ffffff", dark ? 0.08 : 0.22);
  const fog = when === "winter" && (tone === "dawn" || tone === "morning");
  const birds = tone === "morning" || tone === "golden";
  return (
    <svg viewBox="0 0 256 128" preserveAspectRatio="xMidYMax slice" width="100%" height="100%" focusable="false">
      <defs>
        <linearGradient id="cs-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={view.top} />
          <stop offset="1" stopColor={view.horizon} />
        </linearGradient>
        <radialGradient id="cs-glow">
          <stop offset="0" stopColor={glow.sun ? "#fff3b0" : "#e4ecff"} stopOpacity={glow.sun ? 0.75 : 0.4} />
          <stop offset="1" stopColor={glow.sun ? "#fff3b0" : "#e4ecff"} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cs-hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix(view.hill, "#ffffff", dark ? 0.04 : 0.1)} />
          <stop offset="1" stopColor={mix(view.hill, "#000000", 0.25)} />
        </linearGradient>
        <linearGradient id="cs-fog" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.6" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="256" height="128" fill="url(#cs-sky)" />
      <circle cx={glow.x * 2.56} cy={glow.y * 1.28} r="30" fill="url(#cs-glow)" />
      {dark && STARS.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#ffffff" opacity="0.9" />)}
      {when === "winter" && (
        <>
          <Cloud x={56} y={24} s={1} color={dark ? "#8792b5" : "#ffffff"} />
          <Cloud x={200} y={18} s={0.8} color={dark ? "#8792b5" : "#ffffff"} />
        </>
      )}
      {birds && (
        <path d="M58 30q3-3 6 0q3-3 6 0M74 22q2.5-2.5 5 0q2.5-2.5 5 0" fill="none" stroke={mix(view.top, "#000000", 0.6)} strokeWidth="1.2" strokeLinecap="round" />
      )}
      {/* Mount Diablo from Concord: North Peak on the left, the main summit on the right, shadowed on the far slopes. */}
      <path d="M0 128V96l30-10 30-14 20-8 12-6 12 8 14-8 20-12 12-6 10 4 16 14 24 16 28 12 28 6v36z" fill={view.diablo} />
      <path d="M150 40l10 4 16 14 24 16 28 12 28 6v36h-92l-6-30zM92 58l12 8-2 16-8-10z" fill={shade} />
      <path d="M150 40l-12 6-6 8 10-4z" fill={mix(view.diablo, "#ffffff", 0.12)} />
      <path d="M147.5 39h5v-3h-1v-4h-1v4h-3z" fill={shade} />
      {dark && <circle cx="150.5" cy="31.5" r="1.4" fill="#ffd36b" />}
      {/* A nearer ridge with oaks. */}
      <path d="M0 128V100q40-10 80-2t80-2 96 6v26z" fill={ridge} />
      {RIDGE_OAKS.map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="4" ry="2.6" fill={mix(ridge, "#000000", 0.3)} />)}
      {fog && <rect y="88" width="256" height="24" fill="url(#cs-fog)" />}
      {/* The near hill: green in winter and spring, gold in summer and fall. */}
      <path d="M0 128v-16q64-14 128-6t128 2v20z" fill="url(#cs-hill)" />
      {OAKS.map(([x, y, s], i) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <rect x="-0.8" y="0" width="1.6" height="6" fill={mix(oak, "#000000", 0.3)} />
          <ellipse cx="0" cy="-1" rx="7" ry="4.5" fill={when === "fall" && i % 2 ? fallOak : oak} />
          <ellipse cx="-2" cy="-2.5" rx="3.5" ry="2" fill={mix(when === "fall" && i % 2 ? fallOak : oak, "#ffffff", 0.15)} />
        </g>
      ))}
      {TUFTS.map((x, i) => (
        <path key={x} d={`M${x} ${118 + (i % 3) * 3}l-1.5-4m1.5 4l0-5m0 5l1.5-4`} stroke={grass} strokeWidth="0.9" strokeLinecap="round" />
      ))}
      {when === "spring" && !dark && POPPIES.map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.7" fill="#f7821b" />)}
    </svg>
  );
}
