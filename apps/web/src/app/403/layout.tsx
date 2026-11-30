import { privatePageMetadata } from "@/lib/site-metadata";
export const metadata = privatePageMetadata("Access denied | OneReply", "This OneReply page is not available to the current account.");
export default function ForbiddenLayout({ children }: { children: React.ReactNode }) { return children; }
