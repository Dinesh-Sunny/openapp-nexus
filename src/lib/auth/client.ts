"use client";
// Browser side of email-code sign-in: send a code, then sign in with it.
import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({ plugins: [emailOTPClient()] });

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
}
