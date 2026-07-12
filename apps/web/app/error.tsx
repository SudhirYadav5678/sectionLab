"use client";

import { Button } from "../components/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="grid min-h-[60vh] place-items-center px-4">
      <div className="max-w-lg rounded-card border border-line bg-white p-8 text-center">
        <h1 className="font-display text-4xl font-semibold">Something went wrong</h1>
        <p className="mt-3 text-muted">Retry the page. If the issue remains, check the API logs with the request ID.</p>
        <Button onClick={reset} className="mt-5">Retry</Button>
      </div>
    </main>
  );
}
