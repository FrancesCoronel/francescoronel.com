// Design tokens: design-tokens/tokens.json is the source of truth, and
// `npm run tokens` writes the CSS variables it describes into app/globals.css
// between the BEGIN/END GENERATED markers. app/design-system/tokens.test.ts
// fails when the two disagree.
import rawTokens from "@/design-tokens/tokens.json";

/** A plain CSS value, or one with a comment (and, for font sizes, a line height) */
export type TokenValue = string | { value: string; comment?: string; lineHeight?: string };
/** A color that flips with the theme */
export type ThemedToken = { light: string; dark: string; comment?: string };
type Group<T> = { $comment?: string } & { [name: string]: T | string | undefined };

export type DesignTokens = {
  color: {
    light: { $comment?: string } & Record<string, Group<TokenValue> | string | undefined>;
    dark: { $comment?: string } & Record<string, Group<TokenValue> | string | undefined>;
    semantic: Group<ThemedToken>;
    status: Group<ThemedToken>;
    alias: Group<string>;
  };
  font: { family: Group<string>; size: Group<TokenValue> };
  spacing: Group<TokenValue>;
  radius: Group<TokenValue>;
  /** Box shadows that flip with the theme: shadow-<name> reads var(--elevation-<name>) */
  shadow: Group<ThemedToken>;
};

export const tokens = rawTokens as unknown as DesignTokens;

export const BEGIN_MARKER =
  "/* BEGIN GENERATED TOKENS: written by `npm run tokens` from design-tokens/tokens.json. Edit that file, not this block. */";
export const END_MARKER = "/* END GENERATED TOKENS */";

/** Entries of a token group, skipping $comment and other $ keys */
function entries<T>(group: Group<T>): [string, T][] {
  return Object.entries(group).filter(([key]) => !key.startsWith("$")) as [string, T][];
}

function valueOf(token: TokenValue): { value: string; comment?: string; lineHeight?: string } {
  return typeof token === "string" ? { value: token } : token;
}

/** The CSS custom property a token path is written to */
export function cssVarName(path: string): string {
  const parts = path.split(".");
  const [root, group, name] = parts;
  if (root === "color" && (group === "semantic" || group === "status" || group === "alias") && name) {
    return `--${name}`;
  }
  if (root === "color" && group && parts.length <= 3) {
    return `--color-${group}${name && name !== "DEFAULT" ? `-${name}` : ""}`;
  }
  if (root === "font" && group === "family" && name) return `--font-${name}`;
  throw new Error(`Unknown token reference {${path}}`);
}

/** Checks a reference like "color.navy.900" points at a token that exists */
function assertReferenceExists(path: string, t: DesignTokens): void {
  const parts = path.split(".");
  let node: unknown;
  if (parts[0] === "color" && !["semantic", "status", "alias"].includes(parts[1])) {
    const ramp = (t.color.light as Record<string, unknown>)[parts[1]];
    node = parts.length === 2 ? (ramp as Record<string, unknown> | undefined)?.DEFAULT : (ramp as Record<string, unknown> | undefined)?.[parts[2]];
  } else {
    node = parts.reduce<unknown>((acc, key) => (acc as Record<string, unknown> | undefined)?.[key], t);
  }
  if (node === undefined) throw new Error(`Token reference {${path}} points at nothing`);
}

/** Turns "{color.navy.900}" into var(--color-navy-900); other values pass through */
export function resolveValue(value: string, t: DesignTokens = tokens): string {
  const match = /^\{([^}]+)\}$/.exec(value.trim());
  if (!match) return value;
  assertReferenceExists(match[1], t);
  return `var(${cssVarName(match[1])})`;
}

function wrapComment(text: string, indent: string): string[] {
  const width = 88 - indent.length;
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (line && line.length + word.length + 1 > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  lines.push(line);
  if (lines.length === 1) return [`${indent}/* ${lines[0]} */`];
  return lines.map((l, i) => `${indent}${i === 0 ? "/* " : "   "}${l}${i === lines.length - 1 ? " */" : ""}`);
}

const INDENT = "  ";

function decl(name: string, value: string, comment?: string): string {
  return `${INDENT}${name}: ${value};${comment ? ` /* ${comment} */` : ""}`;
}

function section(comment: string | undefined, lines: string[]): string[] {
  return [...(comment ? wrapComment(comment, INDENT) : []), ...lines];
}

/** Color ramps (navy, horchata, accent) from color.light or color.dark */
function paletteLines(palette: DesignTokens["color"]["light"], t: DesignTokens): string[][] {
  return Object.entries(palette)
    .filter(([key]) => !key.startsWith("$"))
    .map(([ramp, steps]) =>
      section(
        (steps as Group<TokenValue>).$comment,
        entries(steps as Group<TokenValue>).map(([step, token]) => {
          const { value, comment } = valueOf(token);
          return decl(cssVarName(`color.${ramp}.${step}`), resolveValue(value, t), comment);
        }),
      ),
    );
}

function themed(group: Group<ThemedToken>, mode: "light" | "dark", t: DesignTokens): string[] {
  return entries(group).map(([name, token]) => decl(`--${name}`, resolveValue(token[mode], t)));
}

function elevation(group: Group<ThemedToken>, mode: "light" | "dark"): string[] {
  return entries(group).map(([name, token]) => decl(`--elevation-${name}`, token[mode]));
}

/** The CSS that goes between the BEGIN/END markers in app/globals.css */
export function renderTokenCss(t: DesignTokens = tokens): string {
  const { color, font, spacing, radius, shadow } = t;

  const theme: string[][] = [
    ...(color.light.$comment ? [wrapComment(color.light.$comment, INDENT)] : []),
    ...paletteLines(color.light, t),
    section(
      color.semantic.$comment,
      entries(color.semantic).map(([name, token]) => decl(`--color-${name}`, `var(--${name})`, token.comment)),
    ),
    section(
      color.status.$comment,
      entries(color.status).map(([name, token]) => decl(`--color-${name}`, `var(--${name})`, token.comment)),
    ),
    section(
      font.family.$comment,
      entries(font.family).map(([name, value]) => decl(`--font-${name}`, resolveValue(value, t))),
    ),
    section(
      font.size.$comment,
      entries(font.size).flatMap(([name, token]) => {
        const { value, comment, lineHeight } = valueOf(token);
        return [
          decl(`--text-${name}`, value, comment),
          ...(lineHeight ? [decl(`--text-${name}--line-height`, lineHeight)] : []),
        ];
      }),
    ),
    section(
      spacing.$comment,
      entries(spacing).map(([name, token]) => {
        const { value, comment } = valueOf(token);
        return decl(`--${name}`, value, comment);
      }),
    ),
    section(
      radius.$comment,
      entries(radius).map(([name, token]) => {
        const { value, comment } = valueOf(token);
        return decl(`--radius-${name}`, value, comment);
      }),
    ),
    section(
      shadow.$comment,
      entries(shadow).map(([name, token]) => decl(`--shadow-${name}`, `var(--elevation-${name})`, token.comment)),
    ),
  ];

  const root: string[][] = [
    [...themed(color.semantic, "light", t), ...themed(color.status, "light", t)],
    elevation(shadow, "light"),
    section(
      color.alias.$comment,
      entries(color.alias).map(([name, value]) => decl(`--${name}`, resolveValue(value, t))),
    ),
  ];

  const dark: string[][] = [
    ...(color.dark.$comment ? [wrapComment(color.dark.$comment, INDENT)] : []),
    ...paletteLines(color.dark, t),
    [...themed(color.semantic, "dark", t), ...themed(color.status, "dark", t)],
    elevation(shadow, "dark"),
  ];

  const block = (selector: string, sections: string[][]) =>
    `${selector} {\n${sections.filter((s) => s.length).map((s) => s.join("\n")).join("\n\n")}\n}`;

  return [block("@theme", theme), block(":root", root), block(".dark", dark)].join("\n\n");
}

function markerPositions(css: string): { start: number; end: number } {
  const start = css.indexOf(BEGIN_MARKER);
  const end = css.indexOf(END_MARKER);
  if (start === -1 || end === -1 || end < start) {
    throw new Error("app/globals.css is missing the BEGIN/END GENERATED TOKENS markers");
  }
  return { start, end };
}

/** The generated block currently in a stylesheet, without the markers */
export function extractGeneratedCss(css: string): string {
  const { start, end } = markerPositions(css);
  return css.slice(start + BEGIN_MARKER.length, end).trim();
}

/** The stylesheet with its generated block replaced by freshly rendered tokens */
export function replaceGeneratedCss(css: string, t: DesignTokens = tokens): string {
  const { start, end } = markerPositions(css);
  return `${css.slice(0, start)}${BEGIN_MARKER}\n${renderTokenCss(t)}\n${css.slice(end)}`;
}

/** A swatch for the /design-system page */
export type Swatch = { name: string; hex: string };

function rampSwatches(palette: DesignTokens["color"]["light"], ramp: string): Swatch[] {
  return entries(palette[ramp] as Group<TokenValue>).map(([step, token]) => ({
    name: `${ramp}-${step}`,
    hex: valueOf(token).value,
  }));
}

/** Swatches for the light ramps and the graphite remaps, read straight from tokens.json */
export function paletteSwatches(t: DesignTokens = tokens) {
  const darkAccent = valueOf((t.color.dark.accent as Group<TokenValue>).light as TokenValue).value;
  const darkBrandFill = (t.color.semantic["brand-fill"] as ThemedToken).dark;
  return {
    navy: rampSwatches(t.color.light, "navy"),
    horchata: rampSwatches(t.color.light, "horchata"),
    dark: [
      ...rampSwatches(t.color.dark, "navy"),
      ...rampSwatches(t.color.dark, "horchata"),
      { name: "accent-light", hex: darkAccent },
      { name: "brand-fill", hex: darkBrandFill },
    ],
  };
}
