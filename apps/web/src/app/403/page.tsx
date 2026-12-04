import { StatusPage } from "@/components/StatusPage";
import { privatePageMetadata } from "@/lib/site-metadata";
export const metadata = privatePageMetadata(
  "Access denied | OneReply",
  "This account cannot access the requested OneReply page.",
);
export default function ForbiddenPage() {
  return (
    <StatusPage
      code="403"
      title="You can’t open this page"
      message="Your current account does not have access. Check the account you signed in with or return to the home page."
    />
  );
}
