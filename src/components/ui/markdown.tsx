import type { ReactNode } from "react";
import { Fragment } from "react";

/**
 * A small, safe Markdown subset for announcements: paragraphs, **bold**,
 * *italic*, [links](https://…) and "- " lists. Builds React elements, never
 * HTML strings, so nothing can be injected.
 */
const INLINE =
  /(?<token>\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/gu;
const LINK = /^\[(?<label>[^\]]+)\]\((?<href>https?:\/\/[^\s)]+)\)$/u;
const BLANK_LINES = /\n{2,}/u;
const LIST_ITEM = /^- /u;

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, index) => {
    const key = `${index}-${part.slice(0, 8)}`;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    const link = part.match(LINK);
    if (link?.groups) {
      return (
        <a
          className="underline"
          href={link.groups.href}
          key={key}
          rel="noopener noreferrer"
          target="_blank"
        >
          {link.groups.label}
        </a>
      );
    }
    return <Fragment key={key}>{part}</Fragment>;
  });
}

export function Markdown({ text }: { text: string }) {
  const blocks = text.trim().split(BLANK_LINES);
  return (
    <div className="flex flex-col gap-2">
      {blocks.map((block, index) => {
        const lines = block.split("\n");
        const key = `${index}-${block.slice(0, 12)}`;
        if (lines.every((line) => LIST_ITEM.test(line))) {
          return (
            <ul className="list-disc pl-5" key={key}>
              {lines.map((line) => (
                <li key={line}>{inline(line.replace(LIST_ITEM, ""))}</li>
              ))}
            </ul>
          );
        }
        return <p key={key}>{inline(lines.join(" "))}</p>;
      })}
    </div>
  );
}
