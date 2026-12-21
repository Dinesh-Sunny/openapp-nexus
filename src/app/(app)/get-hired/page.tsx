import type { Metadata } from "next";
import { GetHiredHome } from "@/features/get-hired/client";

export const metadata: Metadata = {
  title: "Get hired · Openapp",
};

export default function Page() {
  return <GetHiredHome />;
}
