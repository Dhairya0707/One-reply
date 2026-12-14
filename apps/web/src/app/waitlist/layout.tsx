import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Join Beta Waitlist | OneReply",
  description:
    "Join the OneReply beta waitlist for early access and a 1-month free Creator trial.",
};

export default function WaitlistLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
