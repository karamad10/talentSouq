"use client";

import RootError from "./error";
import "./globals.css";

/** When the root layout itself breaks. Next.js drops that layout, so this brings its own <html>. */
export default function GlobalError(props: { error: unknown; reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <title>Something went wrong · TalentSouq</title>
        <RootError {...props} />
      </body>
    </html>
  );
}
