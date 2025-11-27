// machines/editorMachine.ts
import { createMachine, assign, fromPromise } from "xstate";
import { continueWritingServer } from "@/lib/aiClient";

export type WritingStyle = "creative" | "formal" | "casual";


//inputText------>	What the user typed
//continuation	------>AI generated continuation
//error	------>Any backend/AI failure
//writingStyle	------>creative / formal / casual
//history------>	Past generations for Undo
export interface EditorContext {
  inputText: string;
  continuation: string;
  error: string | null;
  writingStyle: WritingStyle;
  history: Array<{
    timestamp: number;
    inputText: string;
    continuation: string;
    style: WritingStyle;
  }>;
}
//Event	Triggered When
//START------>	User  clicks Continue Writing
//SET_STYLE	 ------>User selects Creative/Formal/Casual
//UNDO_LAST	 ------>User clicks Undo
//RESET	 ------>User clicks Reset
//CLEAR_ERROR	 ------>User dismisses error

export type EditorEvent =
  | { type: "START"; inputText: string }
  | { type: "RESET" }
  | { type: "CLEAR_ERROR" }
  | { type: "SET_STYLE"; style: WritingStyle }
  | { type: "UNDO_LAST" };

export const editorMachine = createMachine(
  {
    types: {} as {
      context: EditorContext;
      events: EditorEvent;
    },

    context: {
      inputText: "",
      continuation: "",
      error: null,
      writingStyle: "creative",
      history: [],
    },

    initial: "idle",

    states: {
      idle: {
        on: {
          START: {
            target: "generating",
            actions: "assignInput",
            guard: "hasValidInput",
          },
          SET_STYLE: {
            actions: "setWritingStyle",
          },
          UNDO_LAST: {
            actions: "undoLastContinuation",
            guard: "hasHistory",
          },
        },
      },

      generating: {
        invoke: {
          id: "invokeAI",
          src: "invokeAI",

          input: ({ context, event }) => {
            const e = event as any;
            return {
              text: e.inputText || context.inputText,
              style: context.writingStyle,
            };
          },

          onDone: {
            target: "success",
            actions: ["assignContinuation", "addToHistory"],
          },

          onError: {
            target: "error",
            actions: "assignError",
          },
        },
      },

      success: {
        on: {
          START: {
            target: "generating",
            actions: "assignInput",
            guard: "hasValidInput",
          },
          SET_STYLE: {
            actions: "setWritingStyle",
          },
          UNDO_LAST: {
            actions: "undoLastContinuation",
            guard: "hasHistory",
          },
        },
      },

      error: {
        on: {
          START: {
            target: "generating",
            actions: ["assignInput", "clearError"],
            guard: "hasValidInput",
          },
          CLEAR_ERROR: {
            target: "idle",
            actions: "clearError",
          },
          RESET: {
            target: "idle",
            actions: "resetContext",
          },
        },
      },
    },
  },

  {
    actors: {
      invokeAI: fromPromise(
        async ({ input }: { input: { text: string; style: WritingStyle } }) => {
          console.log(" invokeAI received:", input);

          const stylePrompts = {
            creative:
              "Continue this text in a creative, engaging, and imaginative way:",
            formal:
              "Continue this text in a formal, professional, and structured way:",
            casual:
              "Continue this text in a casual, friendly, and conversational way:",
          };

          const messages = [
            {
              role: "user",
              content: `${stylePrompts[input.style]}\n\n${input.text}`,
            },
          ];

          const aiResponse = await continueWritingServer(messages);
          console.log("AI returned:", aiResponse);

          return aiResponse;
        }
      ),
    },

    actions: {
      assignInput: assign(({ event }) => {
        if (event.type === "START") {
          return { inputText: event.inputText };
        }
        return {};
      }),

      assignContinuation: assign({
        continuation: ({ event }) => {
          console.log(" assignContinuation received =", event);
          // XState v5: onDone event has 'output' property
          const e = event as any;
          return e.output ?? "";
        },
        error: () => null,
      }),

      assignError: assign({
        error: ({ event }) => {
          console.error(" AI Error:", event);
          // XState v5: onError event has 'error' property
          const e = event as any;
          const error = e.error as Error;
          return error?.message || "Failed to generate continuation";
        },
        continuation: () => "",
      }),

      clearError: assign({
        error: () => null,
      }),

      setWritingStyle: assign({
        writingStyle: ({ event }) => {
          if (event.type === "SET_STYLE") {
            return event.style;
          }
          return "creative";
        },
      }),

      addToHistory: assign({
        history: ({ context }) => {
          return [
            ...context.history,
            {
              timestamp: Date.now(),
              inputText: context.inputText,
              continuation: context.continuation,
              style: context.writingStyle,
            },
          ];
        },
      }),

      undoLastContinuation: assign({
        history: ({ context }) => {
          return context.history.slice(0, -1);
        },
        continuation: () => "",
      }),

      resetContext: assign({
        inputText: () => "",
        continuation: () => "",
        error: () => null,
        history: () => [],
      }),
    },

    guards: {
      hasValidInput: ({ event }) => {
        if (event.type === "START") {
          return event.inputText.trim().length > 0;
        }
        return false;
      },

      hasHistory: ({ context }) => {
        return context.history.length > 0;
      },
    },
  }
);