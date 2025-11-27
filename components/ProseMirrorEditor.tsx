"use client";

import React, { useEffect, useRef } from "react";

import { EditorState } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import { Schema, DOMParser } from "prosemirror-model";
import { baseKeymap } from "prosemirror-commands";
import { history } from "prosemirror-history";
import { keymap } from "prosemirror-keymap";
import { schema as basicSchema } from "prosemirror-schema-basic";

import "prosemirror-view/style/prosemirror.css";


export interface EditorAPI {
  getText: () => string;
  setText: (text: string) => void;
  insertTextAtSelection: (char: string) => void;
  view: EditorView;
}

interface ProseMirrorEditorProps {
  onReady: (api: EditorAPI) => void;
}


export default function ProseMirrorEditor({ onReady }: ProseMirrorEditorProps) {
  const editorRootRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);

  useEffect(() => {
    if (!editorRootRef.current) return;
    if (viewRef.current) return; 

    //when user opens the app
    const emptyDiv = document.createElement("div");
    const doc = DOMParser.fromSchema(basicSchema).parse(emptyDiv);

    const state = EditorState.create({
      doc,
      plugins: [
        history(),
        keymap(baseKeymap),
      ],
    });

    //editors appears on screen
    const view = new EditorView(editorRootRef.current, {
      state,
      dispatchTransaction(tr) {
        const newState = view.state.apply(tr);
        view.updateState(newState);
      },
      attributes: {
        class: "ProseMirror",
        spellcheck: "false",
      },
    });

    viewRef.current = view;


    const api: EditorAPI = {
      getText: () => {
        return view.state.doc.textContent || "";
      },

      setText: (text: string) => {
        const { state } = view;
        const tr = state.tr.replaceWith(
          0,
          state.doc.content.size,
          state.schema.text(text)
        );
        view.dispatch(tr);
        view.focus();
      },

      insertTextAtSelection: (char: string) => {
        const { state } = view;
        const { from, to } = state.selection;
        const tr = state.tr.insertText(char, from, to);
        view.dispatch(tr);
        view.focus();
      },

      view,
    };

  
    onReady(api);


    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [onReady]);

  return (
    <div
      ref={editorRootRef}
      style={{
        width: "100%",
        height: "100%",
        minHeight: "300px",
        cursor: "text",
      }}
    />
  );
}
