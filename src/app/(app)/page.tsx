import Link from "next/link";
import { ProfileReader } from "@/features/profile";

export default function Page() {
  return (
    <>
      <nav
        aria-label="Main"
        className="mx-auto flex w-full max-w-(--max) items-center justify-between px-(--side) pt-6"
      >
        <Link href="/" className="eyebrow">
          Openapp
        </Link>
        <Link
          href="/playbooks"
          className="label underline-offset-4 hover:underline"
        >
          Playbooks
        </Link>
      </nav>
      <ProfileReader />
    </>
  );
}
