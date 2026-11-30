import type { Metadata } from "next";
export const metadata: Metadata = { title: "Dashboard | OneReply", description: "Manage OneReply settings and voice profile.", robots: { index: false, follow: false } };
export default function DashboardLayout({ children }: { children: React.ReactNode }) { return children; }
