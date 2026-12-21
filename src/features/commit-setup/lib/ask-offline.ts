// Offline Ask Scout: a few honest answers from the setup itself when no model
// is available. Never invents facts about the opportunity. Pure, no I/O.
import type { Schema } from "@/lib/api/index.ts";
import {
  OFFLINE_BUILDER,
  type Opportunity,
  type SetupQuestion,
} from "./build.ts";

type Reply = Schema<"SetupReply">;

export function askOffline(
  message: string,
  items: Opportunity[],
  questions: SetupQuestion[],
): Reply {
  const text = message.toLowerCase();
  const first = items[0];
  const rules =
    first && first.eligibility.length > 0 ? first.eligibility.join("; ") : "";
  if (
    /hour|time|enough|week|busy/.test(text) &&
    questions.some((q) => q.id === "hours")
  )
    return {
      text: "More hours give room to polish the demo, which judges see first. If you have a break coming up, about 15 hours a week fits it.",
      basis: "modelled",
      suggestion: {
        questionId: "hours",
        optionId: "h_15",
        label: "Set your time to 10 to 20 hours",
      },
      by: OFFLINE_BUILDER,
    };
  if (
    /team|friend|partner|join/.test(text) &&
    questions.some((q) => q.id === "team")
  )
    return {
      text: rules
        ? `The rules say: ${rules}. Check team size there before you add someone.`
        : "The official page lists no team limits that we could read. Check it before you add someone.",
      basis: "rules",
      suggestion: {
        questionId: "team",
        optionId: "team_2",
        label: "Change to a team of 2",
      },
      by: OFFLINE_BUILDER,
    };
  if (/rule|eligib|qualify|allowed|can i/.test(text))
    return {
      text: rules
        ? `What the official page says: ${rules}.`
        : "The official page lists no entry conditions that we could read. Open it to check the details.",
      basis: "rules",
      by: OFFLINE_BUILDER,
    };
  return {
    text: "I can't answer that well right now because the model is offline. Your note is kept, and Scout will use it when research starts.",
    by: OFFLINE_BUILDER,
  };
}
