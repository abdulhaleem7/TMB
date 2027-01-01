"use client";

import { useEffect } from "react";
import { Button } from "./ui/button";

export function ErrorView({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="shell grid flex-1 place-content-center gap-5 py-24 text-center">
      <h1 className="font-display text-4xl">This page did not load</h1>
      <p className="text-bark">Check your connection, then try again.</p>
      <div>
        <Button onClick={() => retry()}>Try again</Button>
      </div>
    </div>
  );
}
