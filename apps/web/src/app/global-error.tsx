"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-[#112739] antialiased">
        <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
          <div className="rounded-2xl border border-[#dce5ec] bg-white p-8">
            <p className="font-mono text-[13px] font-semibold text-[#1657a5]">
              500 / OneReply
            </p>
            <h1 className="mt-2 text-[32px] font-semibold leading-tight tracking-[-0.04em] text-[#112739]">
              We could not load this page
            </h1>
            <p className="mt-3 text-[15.5px] leading-relaxed text-[#465d70]">
              An unexpected error interrupted the request. Try again, or return to the homepage.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={reset}
                className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-[#122a3b] px-5 text-[15px] font-semibold text-white hover:bg-[#1c3a57]"
              >
                Try again
              </button>
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-[#cbd8e4] bg-white px-5 text-[15px] font-semibold text-[#112739] hover:bg-[#f5f9fd]"
              >
                Back to home
              </Link>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
