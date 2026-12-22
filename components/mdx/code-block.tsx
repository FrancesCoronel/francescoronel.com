import type { ComponentProps } from "react";
import { CopyCodeButton } from "@/components/ui/copy-code-button";
import { languageLabel } from "@/lib/code-highlighting";

type PreProps = ComponentProps<"pre"> & { "data-language"?: string };

/**
 * A code block in a post: a bar with the language and a copy button, then the
 * highlighted code (rehype-pretty-code). Styles live under .code-block in
 * app/globals.css.
 */
export function CodeBlock({ children, ...props }: PreProps) {
  const language = props["data-language"];
  const label = languageLabel(language);
  return (
    <div data-code-block className="code-block not-prose">
      <div className="code-block-bar">
        <span className="code-block-language">{label}</span>
        <CopyCodeButton language={language} />
      </div>
      {/* Long lines scroll sideways on wider screens, so the block has to be
          focusable for keyboard users to scroll it (WCAG 2.1.1) */}
      <pre tabIndex={0} {...props}>
        {children}
      </pre>
    </div>
  );
}
