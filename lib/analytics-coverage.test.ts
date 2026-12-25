import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * Every interaction on the site is tracked by default: the site-wide listeners
 * in components/layout/analytics-events.tsx log every button, `role="button"`,
 * `[data-track]` element, `#` link, form submit and filter change, and every
 * outbound, email and download link. This test reads every component and
 * fails when an element handles an interaction those listeners can't see,
 * such as a clickable <div> or <img>. Give it `data-track="What it does"` (or
 * make it a real <button>) to fix it.
 *
 * It also keeps the event table in AGENTS.md in step with the code. It reads
 * source files only, so it adds about a second to the unit tests;
 * e2e/analytics.spec.ts checks in a real browser that the events arrive.
 */

const ROOT = path.resolve(__dirname, "..");

/** Handlers that mean a visitor did something (keyboard handlers mirror clicks) */
const INTERACTION =
  /^on(Click|DoubleClick|ContextMenu|Submit|Change|Input|PointerDown|PointerUp|MouseDown|MouseUp|TouchStart|TouchEnd)$/;

/** Which handlers each element can carry and still be seen by the default listeners */
const SEEN: Record<string, RegExp> = {
  button: /^onClick$/,
  Button: /^onClick$/,
  EggButton: /^onClick$/,
  summary: /^onClick$/,
  a: /^onClick$/,
  Link: /^onClick$/,
  ButtonLink: /^onClick$/,
  form: /^onSubmit$/,
  input: /^on(Change|Input|Click)$/,
  select: /^on(Change|Input)$/,
  textarea: /^on(Change|Input)$/,
};
const TRACKED_ROLES = new Set(["button", "tab", "switch", "menuitem"]);

/**
 * Handlers that aren't an action of their own: closing an overlay by clicking
 * its backdrop (the Close button and Escape do the same), or only stopping a
 * click from reaching the backdrop.
 */
const NOT_AN_ACTION = /^(close|onClose|\(\w*\)\s*=>\s*\w+\.stopPropagation\(\))$/;

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(rel);
    if (!entry.name.endsWith(".tsx") || /\.(test|stories)\.tsx$/.test(entry.name)) return [];
    return [rel];
  });
}

function attr(node: ts.JsxOpeningLikeElement, name: string) {
  return node.attributes.properties.find(
    (a): a is ts.JsxAttribute => ts.isJsxAttribute(a) && a.name.getText() === name,
  );
}

/** Elements that handle an interaction the default listeners can't see, as `file:line <tag> handler` */
function unseenInteractions(file: string, text: string): string[] {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText();
      // Other components' callbacks (onPage, onClose, onLoad) aren't DOM events
      const domLike = /^[a-z]/.test(tag) || tag in SEEN;
      const role = attr(node, "role")?.initializer;
      const tracked = attr(node, "data-track") || (role && ts.isStringLiteral(role) && TRACKED_ROLES.has(role.text));
      for (const a of node.attributes.properties) {
        if (!ts.isJsxAttribute(a)) continue;
        const name = a.name.getText();
        if (!domLike || !INTERACTION.test(name) || tracked || SEEN[tag]?.test(name)) continue;
        const handler =
          a.initializer && ts.isJsxExpression(a.initializer) ? a.initializer.expression?.getText() : undefined;
        if (handler && NOT_AN_ACTION.test(handler)) continue;
        const line = sf.getLineAndCharacterOfPosition(node.getStart()).line + 1;
        found.push(`${file}:${line} <${tag}> ${name}`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return found;
}

describe("analytics coverage", () => {
  const files = [...sourceFiles("app"), ...sourceFiles("components")];

  it("every interactive element is seen by the default analytics listeners", () => {
    const unseen = files.flatMap((f) => unseenInteractions(f, fs.readFileSync(path.join(ROOT, f), "utf8")));
    expect(
      unseen,
      "These elements handle a click, submit or change that analytics can't see. " +
        'Use a <button>, or add data-track="What it does" (see components/layout/analytics-events.tsx)',
    ).toEqual([]);
  });

  it.each([
    ["<div onClick={() => go()} />", 1],
    ["<img onClick={toggleZoom} />", 1],
    ['<div onClick={() => go()} data-track="Zoom photo" />', 0],
    ['<span role="button" onClick={open} />', 0],
    ["<button onClick={go} />", 0],
    ["<form onSubmit={send} />", 0],
    ["<select onChange={pick} />", 0],
    ["<div onClick={close} />", 0],
    ["<img onClick={(e) => e.stopPropagation()} />", 0],
    ["<div onKeyDown={keys} />", 0],
    ["<PaginationNav onPage={setPage} />", 0],
  ])("%s is flagged %i times", (jsx, count) => {
    expect(unseenInteractions("x.tsx", `const x = ${jsx};`)).toHaveLength(count);
  });

  it("every event the code sends is in the AGENTS.md event table, and the other way round", () => {
    const sent = new Set<string>();
    const libFiles = fs.readdirSync(path.join(ROOT, "lib")).map((n) => `lib/${n}`);
    for (const f of [...files, ...libFiles]) {
      if (!/\.tsx?$/.test(f) || /\.test\.tsx?$/.test(f)) continue;
      const text = fs.readFileSync(path.join(ROOT, f), "utf8");
      for (const m of text.matchAll(/\btrackEvent\(\s*"([a-z_]+)"/g)) sent.add(m[1]);
      // classifyLink() returns event names that analytics-events.tsx sends
      for (const m of text.matchAll(/\bname:\s*"([a-z_]+)",\s*props:/g)) sent.add(m[1]);
    }

    const agents = fs.readFileSync(path.join(ROOT, "AGENTS.md"), "utf8");
    const table = agents.slice(agents.indexOf("| Event | Fired by |"));
    const rows = table.slice(0, table.search(/\n(?!\|)/)).split("\n").slice(2);
    // The first cell of each row names the events
    const documented = new Set(rows.flatMap((row) => [...row.split("|")[1].matchAll(/`([a-z_]+)`/g)].map((m) => m[1])));

    expect(sent.size).toBeGreaterThan(10);
    expect([...sent].filter((n) => !documented.has(n)).sort(), "Sent but missing from the AGENTS.md event table").toEqual([]);
    expect([...documented].filter((n) => !sent.has(n)).sort(), "In the AGENTS.md event table but never sent").toEqual([]);
  });
});
