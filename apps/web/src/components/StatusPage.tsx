import Link from "next/link";
import { DaylightShell } from "@/components/DaylightShell";

export function StatusPage({
  code,
  title,
  message,
  actions = [
    <Link key="home" href="/" className="ink-btn">
      Back to home
    </Link>,
    <Link key="help" href="/help" className="paper-btn">
      Get help
    </Link>,
  ],
}: {
  code: string;
  title: string;
  message: string;
  actions?: React.ReactNode[];
}) {
  return (
    <DaylightShell showFooterCta={false}>
      <div className="subpage-wrap flex items-center justify-center py-20 sm:py-28">
        <section className="subpage-card w-full max-w-[520px]">
          <p className="font-mono text-[13px] font-semibold text-[#1657a5]">
            {code}
          </p>
          <h1 className="mt-2 !text-[32px] sm:!text-[36px] !leading-[1.1] !tracking-[-0.04em] text-[#112739]">
            {title}
          </h1>
          <p className="mt-3 text-[15.5px] leading-relaxed text-[#465d70]">
            {message}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">{actions}</div>
        </section>
      </div>
    </DaylightShell>
  );
}
