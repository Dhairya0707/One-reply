import Link from "next/link";
import { StatusPage } from "@/components/StatusPage";

export default function NotFound() {
  return (
    <StatusPage
      code="404"
      title="Page not found"
      message="The page you requested does not exist or may have moved."
      actions={[
        <Link key="home" href="/" className="ink-btn">
          Back to home
        </Link>,
        <Link key="demo" href="/#demo" className="paper-btn">
          Try the example
        </Link>,
        <Link key="help" href="/help" className="paper-btn">
          Help center
        </Link>,
      ]}
    />
  );
}
