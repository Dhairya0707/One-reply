import Link from "next/link";
import { StatusPage } from "@/components/StatusPage";

export default function MaintenancePage() {
  return (
    <StatusPage
      code="MAINTENANCE"
      title="OneReply is taking a short pause"
      message="The service is temporarily unavailable while we complete maintenance. Try again in a few minutes."
      actions={[
        <Link key="home" href="/" className="ink-btn">
          Refresh home
        </Link>,
        <Link key="help" href="/help" className="paper-btn">
          Help center
        </Link>,
      ]}
    />
  );
}
