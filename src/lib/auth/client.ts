"use client";
// Browser side of email-code sign-in: send a code, then sign in with it.
import { anonymousClient, emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  plugins: [emailOTPClient(), anonymousClient()],
});

let guestStart: Promise<boolean> | null = null;
/**
 * Starts a guest session so people can try Openapp before signing in. One at a
 * time; true when a session now exists. Signing in later keeps their work.
 */
export function startGuestSession(): Promise<boolean> {
  guestStart ??= authClient.signIn
    .anonymous()
    .then(({ error }) => !error)
    .catch(() => false)
    .finally(() => {
      guestStart = null;
    });
  return guestStart;
}

export const useSession = authClient.useSession;

export async function sendCode(email: string): Promise<string | null> {
  const { error } = await authClient.emailOtp.sendVerificationOtp({
    email,
    type: "sign-in",
  });
  return error ? (error.message ?? "Couldn't send the code. Try again.") : null;
}

export async function signInWithCode(
  email: string,
  otp: string,
): Promise<string | null> {
  const { error } = await authClient.signIn.emailOtp({ email, otp });
  return error ? (error.message ?? "That code didn't work. Try again.") : null;
}

export async function signOut(): Promise<void> {
  await authClient.signOut();
  // Fresh page: drops the in-tab data caches so the next person on a shared
  // browser never sees the last account's data, even for a moment.
  if (typeof window !== "undefined") window.location.assign("/");
}
