"use client";

// Runtime adapters shared by the hero and Studio composer: any file type can
// be staged as a chip (content is noted on send, not uploaded yet), dictation
// uses the browser Web Speech API, and Studio gets follow-up suggestions.
import {
  type AttachmentAdapter,
  createSuggestionAdapter,
  WebSpeechDictationAdapter,
} from "@assistant-ui/react";

// Attach a text file (notes, a CV, a brief, a CSV): its text goes to the agent
// with your message. Other file types aren't read yet, so they aren't offered.
const MAX_ATTACHMENT_CHARS = 8000;

export const composerAttachmentAdapter: AttachmentAdapter = {
  accept: ".txt,.md,.csv,.json,.html,text/plain,text/markdown,text/csv",
  async add({ file }) {
    return {
      id: crypto.randomUUID(),
      type: "document",
      name: file.name,
      contentType: file.type || "text/plain",
      file,
      status: { type: "requires-action", reason: "composer-send" },
    };
  },
  async send(attachment) {
    const raw = await attachment.file.text().catch(() => "");
    const text = raw.slice(0, MAX_ATTACHMENT_CHARS);
    return {
      ...attachment,
      status: { type: "complete" },
      content: [
        {
          type: "text",
          text: text
            ? `Attached file "${attachment.name}"${raw.length > text.length ? " (first part)" : ""}:\n${text}`
            : `Attached file "${attachment.name}" (empty or unreadable).`,
        },
      ],
    };
  },
  async remove() {},
};

export const composerDictationAdapter = new WebSpeechDictationAdapter();

const FOLLOW_UP_SUGGESTIONS = [
  "Which of these do I qualify for?",
  "Start a goal for the best one",
  "What should I do next?",
] as const;

export const studioSuggestionAdapter = createSuggestionAdapter({
  complete: async () => FOLLOW_UP_SUGGESTIONS,
  count: FOLLOW_UP_SUGGESTIONS.length,
});
