import Link from "next/link";
import { OneReplyMark } from "@/components/OneReplyMark";
import { Button } from "@/components/wensity/button";
export function StatusPage({ code, title, message, actions = [<Link key="home" href="/"><Button variant="default">Back to home</Button></Link>, <Link key="help" href="/help"><Button variant="secondary">Get help</Button></Link>] }: { code: string; title: string; message: string; actions?: React.ReactNode[] }) {
  return <main className="relative z-10 flex min-h-screen items-center justify-center px-4 py-12"><section className="craft-frame frame-master w-full max-w-[520px]"><div className="craft-inner p-7 sm:p-9"><div className="flex items-center gap-2"><OneReplyMark size={19}/><span className="font-display font-bold">OneReply</span></div><p className="mt-8 font-mono text-sm text-[var(--accent)]">{code}</p><h1 className="mt-2 text-title text-3xl text-[var(--fg)]">{title}</h1><p className="mt-3 text-[var(--muted-foreground)]">{message}</p><div className="mt-7 flex flex-wrap gap-3">{actions}</div></div></section></main>;
}
