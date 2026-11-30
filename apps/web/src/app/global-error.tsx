"use client";
import Link from "next/link";
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <html lang="en"><body className="min-h-screen bg-[#0b0b11] text-white"><main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6"><p className="font-mono text-sm text-violet-300">500 · OneReply</p><h1 className="mt-3 text-3xl font-semibold">Something went wrong.</h1><p className="mt-3 text-white/65">The page could not load. Please try again.</p><div className="mt-7 flex gap-3"><button onClick={reset} className="rounded-full bg-violet-600 px-5 py-3">Try again</button><Link href="/" className="rounded-full border border-white/20 px-5 py-3">Home</Link></div></main></body></html>;
}
