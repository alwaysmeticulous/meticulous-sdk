import { createHighlighter } from "@tanstack/highlight/core";
import type { HighlightTokenClass } from "@tanstack/highlight/core";
import { json } from "@tanstack/highlight/languages/json";
import { useMemo } from "react";
import type { FunctionComponent } from "react";

const highlighter = createHighlighter({ languages: [json] });
const MAX_HIGHLIGHTED_JSON_LENGTH = 32_768;
const tokenColors: Partial<Record<HighlightTokenClass, string>> = {
  property: "text-indigo-300",
  string: "text-green-200",
  number: "text-amber-200",
  literal: "text-amber-200",
};

export const JsonPanel: FunctionComponent<{ value: unknown }> = ({ value }) => {
  const source = JSON.stringify(value, null, 2) ?? "";
  const content = useMemo(() => highlightJson(source), [source]);

  return (
    <pre className="px-4 py-3.5 font-mono text-xs/5 wrap-anywhere whitespace-pre-wrap text-zinc-300 sm:px-5">
      <code className="select-all">{content}</code>
    </pre>
  );
};

const highlightJson = (source: string) => {
  // Large replay states stay copyable without rendering thousands of token spans.
  if (source.length > MAX_HIGHLIGHTED_JSON_LENGTH) {
    return source;
  }

  const { tokens } = highlighter.tokenize(source, { lang: "json" });
  return tokens.map(({ className, value }, index) => {
    const color = className && tokenColors[className];
    return color ? (
      <span key={index} className={color}>
        {value}
      </span>
    ) : (
      value
    );
  });
};
