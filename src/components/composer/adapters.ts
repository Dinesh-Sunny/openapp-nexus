"use client";

// Runtime adapters shared by the hero and Studio composer: any file type can
// be staged as a chip (content is noted on send, not uploaded yet), dictation
// uses the browser Web Speech API, and Studio gets follow-up suggestions.
import {
  type AttachmentAdapter,
  createSuggestionAdapter,
  WebSpeechDictationAdapter,
} from "@assistant-ui/react";

export const composerAttachmentAdapter: AttachmentAdapter = {
  accept: "*",
  async add({ file }) {
    return {
      id: crypto.randomUUID(),
      type: file.type.startsWith("image/") ? "image" : "document",
      name: file.name,
      contentType: file.type || "application/octet-stream",
      file,
      status: { type: "requires-action", reason: "composer-send" },
    };
  },
  async send(attachment) {
    return {
      ...attachment,
      status: { type: "complete" },
      content: [{ type: "text", text: `[Attached file: ${attachment.name}]` }],
    };
  },
  async remove() {},
};

export const composerDictationAdapter = new WebSpeechDictationAdapter();

const FOLLOW_UP_SUGGESTIONS = [
  "Turn this into a goal",
  "Find playbooks for this",
  "Match creators for my first task",
] as const;

export const studioSuggestionAdapter = createSuggestionAdapter({
  complete: async () => FOLLOW_UP_SUGGESTIONS,
  count: FOLLOW_UP_SUGGESTIONS.length,
});
