/* Evacor design system v2.15.0 · GENERATED from tokens.json by scripts/build-monaco.ts. Do not edit.
   Monaco reads a plain JS theme object, not CSS custom properties, so — unlike every other
   adapter in shell/ — this one carries resolved hex per theme instead of `var(--*)`. It stays
   current with tokens.json the same way native/theme.ts does: `pnpm check:fix` regenerates it,
   `pnpm check` fails when it drifts.

   Syntax colour reuses the six indicator hues (never a new literal): comments the muted ink,
   strings mint, numbers coral, keywords and tags periwinkle, types and attribute names sky,
   errors crimson. That is content colour, the same as BlockNote/Tiptap's own highlight picker,
   so it stays fixed rather than becoming a per-app choice. */

export type EvacorMonacoThemeName = "evacor-brand" | "evacor-dark" | "evacor-light";

interface EvacorMonacoRule {
  token: string;
  foreground?: string;
  background?: string;
  fontStyle?: string;
}

/** The subset of monaco.editor.IStandaloneThemeData this file needs; avoids a monaco-editor dependency here. */
export interface EvacorMonacoThemeData {
  base: "vs" | "vs-dark";
  inherit: boolean;
  rules: EvacorMonacoRule[];
  colors: Record<string, string>;
}

export const evacorMonacoThemes: Record<EvacorMonacoThemeName, EvacorMonacoThemeData> = {
  "evacor-brand": {
    base: "vs-dark",
    inherit: true,
    rules: [
      {
        token: "",
        foreground: "C8C8C8",
      },
      {
        token: "comment",
        foreground: "7E7E7E",
        fontStyle: "italic",
      },
      {
        token: "string",
        foreground: "60CD96",
      },
      {
        token: "number",
        foreground: "EE913F",
      },
      {
        token: "keyword",
        foreground: "5A5AD3",
      },
      {
        token: "type",
        foreground: "4AB0E3",
      },
      {
        token: "function",
        foreground: "F4F4F4",
      },
      {
        token: "variable",
        foreground: "C8C8C8",
      },
      {
        token: "delimiter",
        foreground: "7E7E7E",
      },
      {
        token: "operator",
        foreground: "7E7E7E",
      },
      {
        token: "tag",
        foreground: "5A5AD3",
      },
      {
        token: "attribute.name",
        foreground: "4AB0E3",
      },
      {
        token: "attribute.value",
        foreground: "60CD96",
      },
      {
        token: "invalid",
        foreground: "B9272C",
      },
    ],
    colors: {
      "editor.background": "#101211",
      "editor.foreground": "#C8C8C8",
      "editorCursor.foreground": "#F4F4F4",
      "editor.lineHighlightBackground": "#161817",
      "editorLineNumber.foreground": "#7E7E7E",
      "editorLineNumber.activeForeground": "#F4F4F4",
      "editor.selectionBackground": "#1B1D1C",
      "editor.inactiveSelectionBackground": "#161817",
      "editorIndentGuide.background": "#1B1D1C",
      "editorIndentGuide.activeBackground": "#3B3D3C",
      "editorWhitespace.foreground": "#3B3D3C",
      "editorGutter.background": "#101211",
      "editorWidget.background": "#131817",
      "editorWidget.border": "#3B3D3C",
      "editorSuggestWidget.background": "#131817",
      "editorSuggestWidget.border": "#3B3D3C",
      "editorSuggestWidget.selectedBackground": "#161817",
      "editorSuggestWidget.foreground": "#C8C8C8",
      "editorHoverWidget.background": "#131817",
      "editorHoverWidget.border": "#3B3D3C",
      "editorBracketMatch.background": "#161817",
      "editorBracketMatch.border": "#3B3D3C",
      "scrollbarSlider.background": "#3B3D3C80",
      "scrollbarSlider.hoverBackground": "#3B3D3CB3",
      "scrollbarSlider.activeBackground": "#3B3D3C",
      "diffEditor.insertedTextBackground": "#9AE0BD33",
      "diffEditor.removedTextBackground": "#D94A4F33",
    },
  },
  "evacor-dark": {
    base: "vs-dark",
    inherit: true,
    rules: [
      {
        token: "",
        foreground: "C8C8C8",
      },
      {
        token: "comment",
        foreground: "7E7E7E",
        fontStyle: "italic",
      },
      {
        token: "string",
        foreground: "60CD96",
      },
      {
        token: "number",
        foreground: "EE913F",
      },
      {
        token: "keyword",
        foreground: "5A5AD3",
      },
      {
        token: "type",
        foreground: "4AB0E3",
      },
      {
        token: "function",
        foreground: "F4F4F4",
      },
      {
        token: "variable",
        foreground: "C8C8C8",
      },
      {
        token: "delimiter",
        foreground: "7E7E7E",
      },
      {
        token: "operator",
        foreground: "7E7E7E",
      },
      {
        token: "tag",
        foreground: "5A5AD3",
      },
      {
        token: "attribute.name",
        foreground: "4AB0E3",
      },
      {
        token: "attribute.value",
        foreground: "60CD96",
      },
      {
        token: "invalid",
        foreground: "B9272C",
      },
    ],
    colors: {
      "editor.background": "#141414",
      "editor.foreground": "#C8C8C8",
      "editorCursor.foreground": "#F4F4F4",
      "editor.lineHighlightBackground": "#252525",
      "editorLineNumber.foreground": "#7E7E7E",
      "editorLineNumber.activeForeground": "#F4F4F4",
      "editor.selectionBackground": "#2E2E2E",
      "editor.inactiveSelectionBackground": "#252525",
      "editorIndentGuide.background": "#1E1E1E",
      "editorIndentGuide.activeBackground": "#383838",
      "editorWhitespace.foreground": "#383838",
      "editorGutter.background": "#141414",
      "editorWidget.background": "#181818",
      "editorWidget.border": "#383838",
      "editorSuggestWidget.background": "#181818",
      "editorSuggestWidget.border": "#383838",
      "editorSuggestWidget.selectedBackground": "#252525",
      "editorSuggestWidget.foreground": "#C8C8C8",
      "editorHoverWidget.background": "#181818",
      "editorHoverWidget.border": "#383838",
      "editorBracketMatch.background": "#252525",
      "editorBracketMatch.border": "#383838",
      "scrollbarSlider.background": "#38383880",
      "scrollbarSlider.hoverBackground": "#383838B3",
      "scrollbarSlider.activeBackground": "#383838",
      "diffEditor.insertedTextBackground": "#9AE0BD33",
      "diffEditor.removedTextBackground": "#D94A4F33",
    },
  },
  "evacor-light": {
    base: "vs",
    inherit: true,
    rules: [
      {
        token: "",
        foreground: "3F4644",
      },
      {
        token: "comment",
        foreground: "747775",
        fontStyle: "italic",
      },
      {
        token: "string",
        foreground: "60CD96",
      },
      {
        token: "number",
        foreground: "EE913F",
      },
      {
        token: "keyword",
        foreground: "5A5AD3",
      },
      {
        token: "type",
        foreground: "4AB0E3",
      },
      {
        token: "function",
        foreground: "111111",
      },
      {
        token: "variable",
        foreground: "3F4644",
      },
      {
        token: "delimiter",
        foreground: "737775",
      },
      {
        token: "operator",
        foreground: "737775",
      },
      {
        token: "tag",
        foreground: "5A5AD3",
      },
      {
        token: "attribute.name",
        foreground: "4AB0E3",
      },
      {
        token: "attribute.value",
        foreground: "60CD96",
      },
      {
        token: "invalid",
        foreground: "B9272C",
      },
    ],
    colors: {
      "editor.background": "#FFFFFF",
      "editor.foreground": "#3F4644",
      "editorCursor.foreground": "#111111",
      "editor.lineHighlightBackground": "#F1F2F1",
      "editorLineNumber.foreground": "#747775",
      "editorLineNumber.activeForeground": "#111111",
      "editor.selectionBackground": "#E4E6E5",
      "editor.inactiveSelectionBackground": "#F1F2F1",
      "editorIndentGuide.background": "#F0F2F1",
      "editorIndentGuide.activeBackground": "#D8DAD9",
      "editorWhitespace.foreground": "#D8DAD9",
      "editorGutter.background": "#FFFFFF",
      "editorWidget.background": "#FFFFFF",
      "editorWidget.border": "#D8DAD9",
      "editorSuggestWidget.background": "#FFFFFF",
      "editorSuggestWidget.border": "#D8DAD9",
      "editorSuggestWidget.selectedBackground": "#F1F2F1",
      "editorSuggestWidget.foreground": "#3F4644",
      "editorHoverWidget.background": "#FFFFFF",
      "editorHoverWidget.border": "#D8DAD9",
      "editorBracketMatch.background": "#F1F2F1",
      "editorBracketMatch.border": "#D8DAD9",
      "scrollbarSlider.background": "#D8DAD980",
      "scrollbarSlider.hoverBackground": "#D8DAD9B3",
      "scrollbarSlider.activeBackground": "#D8DAD9",
      "diffEditor.insertedTextBackground": "#9AE0BD33",
      "diffEditor.removedTextBackground": "#D94A4F33",
    },
  },
};

/**
 * Registers all three themes on a monaco instance. Call once, with the real `monaco` namespace
 * (`import type { Monaco } from '@monaco-editor/react'`, or `monaco-editor`'s own `editor`) —
 * this parameter type is only the slice `defineTheme` needs, so either satisfies it.
 */
export function defineEvacorMonacoThemes(monaco: {
  editor: { defineTheme(name: string, data: EvacorMonacoThemeData): void };
}): void {
  for (const [name, data] of Object.entries(evacorMonacoThemes)) monaco.editor.defineTheme(name, data);
}

/** Evacor's theme name -> the Monaco theme name for `<Editor theme={...} />` or `monaco.editor.setTheme`. */
export const evacorMonacoTheme: Record<"brand" | "dark" | "light", EvacorMonacoThemeName> = {
  brand: "evacor-brand",
  dark: "evacor-dark",
  light: "evacor-light",
};
