import { createHighlighter, type Highlighter, type ThemeRegistration } from "shiki";

const KLEOS_MONO_LIGHT_THEME: ThemeRegistration = {
  name: "kleos-mono-light",
  type: "light",
  colors: {
    "editor.background": "transparent",
    "editor.foreground": "#0a0a0a",
  },
  tokenColors: [
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "#666666", fontStyle: "italic" },
    },
    {
      scope: [
        "keyword",
        "storage.type",
        "storage.modifier",
        "keyword.control",
        "keyword.operator.expression",
        "keyword.operator.new",
      ],
      settings: { foreground: "#0a0a0a", fontStyle: "bold" },
    },
    {
      scope: [
        "string",
        "string.quoted",
        "string.template",
        "punctuation.definition.string",
      ],
      settings: { foreground: "#404040" },
    },
    {
      scope: [
        "constant.numeric",
        "constant.language",
        "constant.character",
        "variable.language",
      ],
      settings: { foreground: "#262626" },
    },
    {
      scope: [
        "entity.name.function",
        "support.function",
        "meta.function-call entity.name.function",
      ],
      settings: { foreground: "#0a0a0a", fontStyle: "bold" },
    },
    {
      scope: [
        "entity.name.type",
        "support.type",
        "support.class",
        "entity.name.class",
        "entity.other.inherited-class",
      ],
      settings: { foreground: "#262626" },
    },
    {
      scope: ["entity.name.tag", "support.class.component"],
      settings: { foreground: "#0a0a0a", fontStyle: "bold" },
    },
    {
      scope: ["entity.other.attribute-name"],
      settings: { foreground: "#525252" },
    },
    {
      scope: ["punctuation", "meta.brace", "keyword.operator"],
      settings: { foreground: "#666666" },
    },
    {
      scope: ["variable", "variable.parameter", "variable.other.property"],
      settings: { foreground: "#171717" },
    },
  ],
};

const KLEOS_MONO_DARK_THEME: ThemeRegistration = {
  name: "kleos-mono-dark",
  type: "dark",
  colors: {
    "editor.background": "transparent",
    "editor.foreground": "#ededed",
  },
  tokenColors: [
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "#999999", fontStyle: "italic" },
    },
    {
      scope: [
        "keyword",
        "storage.type",
        "storage.modifier",
        "keyword.control",
        "keyword.operator.expression",
        "keyword.operator.new",
      ],
      settings: { foreground: "#ffffff", fontStyle: "bold" },
    },
    {
      scope: [
        "string",
        "string.quoted",
        "string.template",
        "punctuation.definition.string",
      ],
      settings: { foreground: "#b5b5b5" },
    },
    {
      scope: [
        "constant.numeric",
        "constant.language",
        "constant.character",
        "variable.language",
      ],
      settings: { foreground: "#d4d4d4" },
    },
    {
      scope: [
        "entity.name.function",
        "support.function",
        "meta.function-call entity.name.function",
      ],
      settings: { foreground: "#ffffff", fontStyle: "bold" },
    },
    {
      scope: [
        "entity.name.type",
        "support.type",
        "support.class",
        "entity.name.class",
        "entity.other.inherited-class",
      ],
      settings: { foreground: "#d4d4d4" },
    },
    {
      scope: ["entity.name.tag", "support.class.component"],
      settings: { foreground: "#ffffff", fontStyle: "bold" },
    },
    {
      scope: ["entity.other.attribute-name"],
      settings: { foreground: "#a3a3a3" },
    },
    {
      scope: ["punctuation", "meta.brace", "keyword.operator"],
      settings: { foreground: "#999999" },
    },
    {
      scope: ["variable", "variable.parameter", "variable.other.property"],
      settings: { foreground: "#e5e5e5" },
    },
  ],
};

let highlighterPromise: Promise<Highlighter> | null = null;

function getHighlighterInstance(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: [KLEOS_MONO_LIGHT_THEME, KLEOS_MONO_DARK_THEME],
      langs: ["tsx", "ts", "bash", "css", "json"],
    });
  }
  return highlighterPromise;
}

export type HighlightLang = "tsx" | "ts" | "bash" | "css" | "json";

export async function highlightCode(
  code: string,
  lang: HighlightLang = "tsx",
): Promise<string> {
  const trimmed = code.trimEnd();
  if (!trimmed) return "";
  const highlighter = await getHighlighterInstance();
  return highlighter.codeToHtml(trimmed, {
    lang,
    themes: {
      light: "kleos-mono-light",
      dark: "kleos-mono-dark",
    },
  });
}
