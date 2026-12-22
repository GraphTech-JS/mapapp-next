import { notFound } from "next/navigation";

// Deeper unknown paths (e.g. /privacy/x) should show the localized 404 page too.
export default function CatchAll() {
  notFound();
}
