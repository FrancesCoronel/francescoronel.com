import type { Options as RehypePrettyCodeOptions } from "rehype-pretty-code";
import type { ThemeRegistrationRaw } from "shiki";

/**
 * Syntax colors for code blocks in posts.
 *
 * Every color is a CSS variable (`--code-*`, set on `.code-block` in
 * app/globals.css) that points at a design token, so the colors follow the
 * palette and flip with dark mode on their own: brick red keywords and tags,
 * green strings, ochre numbers, teal functions and attributes, muted comments.
 * Each token color passes WCAG AA on the code block background in both themes.
 */
const color = (name: string) => `var(--code-${name})`;

const tokenColors: ThemeRegistrationRaw["settings"] = [
  {
    scope: [
      "comment",
      "punctuation.definition.comment",
      "string.quoted.docstring.multi",
    ],
    settings: { foreground: color("comment"), fontStyle: "italic" },
  },
  {
    scope: [
      "keyword",
      "storage",
      "storage.type",
      "storage.modifier",
      "entity.name.tag",
      "keyword.control",
      "keyword.operator.new",
      "variable.language",
      "markup.deleted",
    ],
    settings: { foreground: color("keyword") },
  },
  {
    scope: [
      "string",
      "string.quoted",
      "string.template",
      "string.unquoted",
      "string.regexp",
      "markup.inserted",
      "markup.inline.raw",
    ],
    settings: { foreground: color("string") },
  },
  {
    scope: [
      "constant.numeric",
      "constant.language",
      "constant.character",
      "constant.other",
      "support.constant",
      "variable.other.constant",
      "keyword.other.unit",
    ],
    settings: { foreground: color("constant") },
  },
  {
    scope: [
      "entity.name.function",
      "support.function",
      "meta.function-call entity.name.function",
      "entity.name.type",
      "entity.name.class",
      "support.type",
      "support.class",
      "entity.other.inherited-class",
      "entity.other.attribute-name",
      "support.type.property-name",
      "meta.property-name",
      "entity.name.section",
      "markup.heading",
    ],
    settings: { foreground: color("function") },
  },
  {
    scope: [
      "punctuation.definition.tag",
      "punctuation.separator",
      "punctuation.terminator",
      "punctuation.accessor",
      "meta.brace",
      "punctuation.definition.block",
      "punctuation.section",
    ],
    settings: { foreground: color("punctuation") },
  },
];

export const codeTheme: ThemeRegistrationRaw = {
  name: "francescoronel",
  type: "light",
  colors: {
    "editor.foreground": color("text"),
    "editor.background": "transparent",
  },
  fg: color("text"),
  bg: "transparent",
  // Shiki reads `settings`; rehype-pretty-code looks for `tokenColors` to
  // tell a theme object from a theme name
  settings: tokenColors,
  tokenColors,
};

/** Options for rehype-pretty-code in the post page's MDX pipeline. */
export const prettyCodeOptions: RehypePrettyCodeOptions = {
  theme: codeTheme,
  // The block's background comes from .code-block in globals.css
  keepBackground: false,
  // Fences without a language still get the same block styling
  defaultLang: { block: "plaintext" },
  // Inline `code` keeps the soft chip style from globals.css
  bypassInlineCode: true,
};

const PLAIN_LANGUAGES = new Set(["plaintext", "plain", "text", "txt", "none"]);

const LANGUAGE_LABELS: Record<string, string> = {
  bash: "Bash",
  c: "C",
  cpp: "C++",
  "c++": "C++",
  csharp: "C#",
  cs: "C#",
  css: "CSS",
  diff: "Diff",
  go: "Go",
  html: "HTML",
  java: "Java",
  javascript: "JavaScript",
  js: "JavaScript",
  json: "JSON",
  jsx: "JSX",
  kotlin: "Kotlin",
  markdown: "Markdown",
  md: "Markdown",
  mdx: "MDX",
  php: "PHP",
  python: "Python",
  py: "Python",
  ruby: "Ruby",
  rb: "Ruby",
  rust: "Rust",
  scss: "SCSS",
  sh: "Shell",
  shell: "Shell",
  sql: "SQL",
  swift: "Swift",
  toml: "TOML",
  ts: "TypeScript",
  tsx: "TSX",
  typescript: "TypeScript",
  xml: "XML",
  yaml: "YAML",
  yml: "YAML",
  zsh: "Zsh",
};

/** The label shown above a code block, or undefined for plain text. */
export function languageLabel(
  language: string | undefined,
): string | undefined {
  if (!language) return undefined;
  const key = language.toLowerCase();
  if (PLAIN_LANGUAGES.has(key)) return undefined;
  return LANGUAGE_LABELS[key] ?? language.toUpperCase();
}
