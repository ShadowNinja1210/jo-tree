import Link from "next/link";
import { GrowthMark } from "./growth-mark";
import { PlainFrame } from "./plain-frame";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <PlainFrame>
      <main className="blank">
        <GrowthMark status="seed" filled={false} decorative />
        <h1>This page does not exist</h1>
        <p>The project or ticket may have been deleted, or the address has a typo.</p>
        <Link href="/" className="button-link">
          All projects
        </Link>
      </main>
    </PlainFrame>
  );
}
