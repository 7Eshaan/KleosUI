import { createHighlighter, type Highlighter, type ThemeRegistration } from "shiki";

const KLEOS_EDITORIAL_THEME: ThemeRegistration = {
  name: "kleos-editorial",
  type: "light",
  colors: {
    "editor.background": "transparent",
    "editor.foreground": "#171715",
  },
  tokenColors: [
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "#63625d", fontStyle: "italic" },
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
      settings: { foreground: "#243df5" },
    },
    {
      scope: [
        "string",
        "string.quoted",
        "string.template",
        "punctuation.definition.string",
      ],
      settings: { foreground: "#1f684e" },
    },
    {
      scope: [
        "constant.numeric",
        "constant.language",
        "constant.character",
        "variable.language",
      ],
      settings: { foreground: "#9e3f19" },
    },
    {
      scope: [
        "entity.name.function",
        "support.function",
        "meta.function-call entity.name.function",
      ],
      settings: { foreground: "#171715", fontStyle: "bold" },
    },
    {
      scope: [
        "entity.name.type",
        "support.type",
        "support.class",
        "entity.name.class",
        "entity.other.inherited-class",
      ],
      settings: { foreground: "#3646b8" },
    },
    {
      scope: ["entity.name.tag", "support.class.component"],
      settings: { foreground: "#243df5" },
    },
    {
      scope: ["entity.other.attribute-name"],
      settings: { foreground: "#52514b" },
    },
    {
      scope: ["punctuation", "meta.brace", "keyword.operator"],
      settings: { foreground: "#63625d" },
    },
    {
      scope: ["variable", "variable.parameter", "variable.other.property"],
      settings: { foreground: "#171715" },
    },
  ],
};

const KLEOS_MOONLIT_THEME: ThemeRegistration = {
  name: "kleos-moonlit",
  type: "dark",
  colors: {
    "editor.background": "transparent",
    "editor.foreground": "#edece6",
  },
  tokenColors: [
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "#7e8496", fontStyle: "italic" },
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
      settings: { foreground: "#89a1ff" },
    },
    {
      scope: [
        "string",
        "string.quoted",
        "string.template",
        "punctuation.definition.string",
      ],
      settings: { foreground: "#6fd4a8" },
    },
    {
      scope: [
        "constant.numeric",
        "constant.language",
        "constant.character",
        "variable.language",
      ],
      settings: { foreground: "#f0a574" },
    },
    {
      scope: [
        "entity.name.function",
        "support.function",
        "meta.function-call entity.name.function",
      ],
      settings: { foreground: "#f4f3ee", fontStyle: "bold" },
    },
    {
      scope: [
        "entity.name.type",
        "support.type",
        "support.class",
        "entity.name.class",
        "entity.other.inherited-class",
      ],
      settings: { foreground: "#a8b8ff" },
    },
    {
      scope: ["entity.name.tag", "support.class.component"],
      settings: { foreground: "#89a1ff" },
    },
    {
      scope: ["entity.other.attribute-name"],
      settings: { foreground: "#b8bcc8" },
    },
    {
      scope: ["punctuation", "meta.brace", "keyword.operator"],
      settings: { foreground: "#8d92a3" },
    },
    {
      scope: ["variable", "variable.parameter", "variable.other.property"],
      settings: { foreground: "#edece6" },
    },
  ],
};

let highlighterPromise: Promise<Highlighter> | null = null;

function getHighlighterInstance(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: [KLEOS_EDITORIAL_THEME, KLEOS_MOONLIT_THEME],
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
      light: "kleos-editorial",
      dark: "kleos-moonlit",
    },
  });
}
