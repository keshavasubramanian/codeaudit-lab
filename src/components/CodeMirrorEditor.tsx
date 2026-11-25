import { useEffect, useRef } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { HighlightStyle, bracketMatching, indentOnInput, syntaxHighlighting } from "@codemirror/language";
import { python } from "@codemirror/lang-python";
import { tags as t } from "@lezer/highlight";

interface CodeMirrorEditorProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
}

// Colours come from the app's CSS variables, so light/dark theme switching needs no JS.
const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.operatorKeyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword], color: "var(--pen)" },
  { tag: [t.string, t.number, t.bool, t.null, t.special(t.string)], color: "var(--fix)" },
  { tag: [t.comment, t.docString], color: "var(--ink-muted)", fontStyle: "italic" },
  { tag: [t.function(t.definition(t.variableName)), t.definition(t.variableName), t.className], fontWeight: "600" },
  { tag: [t.self, t.atom], color: "var(--pen)", fontStyle: "italic" },
]);

const theme = EditorView.theme({
  "&": { height: "100%", color: "var(--ink)", backgroundColor: "var(--tile)", fontSize: "0.82rem" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: "var(--mono)", lineHeight: "1.7", overflow: "auto" },
  ".cm-content": { caretColor: "var(--ink)", padding: "0.75rem 0" },
  ".cm-cursor": { borderLeftColor: "var(--ink)" },
  ".cm-gutters": { backgroundColor: "var(--tile)", color: "var(--ink-muted)", border: "none", borderRight: "1px solid var(--hairline)" },
  ".cm-activeLine": { backgroundColor: "var(--hairline)" },
  ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--ink)" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": { backgroundColor: "var(--pen-wash)" },
  "&.cm-focused .cm-matchingBracket": { backgroundColor: "var(--fix-wash)", outline: "1px solid var(--fix)" },
  "&.cm-focused .cm-nonmatchingBracket": { backgroundColor: "var(--pen-wash)", outline: "1px solid var(--pen)" },
});

export default function CodeMirrorEditor({ value, onChange, label }: CodeMirrorEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const initialValue = useRef(value);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!host.current) return;
    const view = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: initialValue.current,
        extensions: [
          lineNumbers(),
          highlightActiveLineGutter(),
          highlightActiveLine(),
          drawSelection(),
          history(),
          indentOnInput(),
          bracketMatching(),
          python(),
          syntaxHighlighting(highlight),
          // No indentWithTab: Tab must stay free so keyboard users can leave the editor. Mod-] / Mod-[ indent in the default keymap.
          keymap.of([...defaultKeymap, ...historyKeymap]),
          theme,
          EditorView.contentAttributes.of({ "aria-label": label, spellcheck: "false", autocapitalize: "off", autocorrect: "off" }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) onChangeRef.current(u.state.doc.toString());
          }),
        ],
      }),
    });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [label]);

  // Parent-driven changes (e.g. "Reset to the AI draft") replace the document; our own edits already match.
  useEffect(() => {
    const view = viewRef.current;
    if (view && view.state.doc.toString() !== value) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } });
    }
  }, [value]);

  return <div ref={host} className="fixlab-cm" />;
}
