import Link from "next/link";
import { StatusPage } from "@/components/StatusPage";

export default function UnauthorizedPage() {
  return (
    <StatusPage
      code="401"
      title="Sign in to continue"
      message="This page requires an active OneReply session."
      actions={[
        <Link key="sign-in" href="/sign-in" className="ink-btn">
          Sign in
        </Link>,
        <Link key="home" href="/" className="paper-btn">
          Back to home
        </Link>,
      ]}
    />
  );
}
