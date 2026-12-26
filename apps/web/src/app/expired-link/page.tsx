import Link from "next/link";
import { StatusPage } from "@/components/StatusPage";

export default function ExpiredLinkPage() {
  return (
    <StatusPage
      code="LINK EXPIRED"
      title="That link has expired"
      message="Start again from OneReply and request a fresh link if you still need it."
      actions={[
        <Link key="home" href="/" className="ink-btn">
          Go to home
        </Link>,
        <Link key="contact" href="/contact" className="paper-btn">
          Contact support
        </Link>,
      ]}
    />
  );
}
