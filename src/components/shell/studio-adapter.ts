"use client";
// The Studio box talks to the main agent, the same one as the panel on the
// right: it searches open events and streams against your Profile, reads your
// Goals and offers one-tap actions. A business link as the first message goes
// to the business reader instead (the profile read that scores a business).
import type { ChatModelAdapter, ChatModelRunResult } from "@assistant-ui/react";
import { createAssistantAdapter } from "@/features/assistant/client";
import { createOnboardingAdapter } from "@/features/onboarding/client";
import { findLink } from "@/features/profile/client";

export function createStudioAdapter(spaceId: string | null): ChatModelAdapter {
  const onboarding = createOnboardingAdapter(spaceId);
  const assistant = createAssistantAdapter();
  return {
    async *run(options) {
      const users = options.messages.filter((m) => m.role === "user");
      const last = users.at(-1);
      const text = (last?.content ?? [])
        .map((p) => (p.type === "text" ? p.text : ""))
        .join(" ");
      const target =
        users.length === 1 && findLink(text) ? onboarding : assistant;
      const out = target.run(options) as
        | AsyncGenerator<ChatModelRunResult>
        | Promise<ChatModelRunResult>;
      if (Symbol.asyncIterator in out) yield* out;
      else yield await out;
    },
  };
}
