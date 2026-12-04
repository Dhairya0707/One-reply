import type { Metadata } from "next";
export function siteMetadata(path: string, title: string, description: string, type: "website" | "article" = "website"): Metadata {
  return { title, description, alternates: { canonical: path }, openGraph: { title, description, url: path, type, images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "OneReply reply drafting beside an X post" }] }, twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] } };
}

export function draftPolicyMetadata(path: string, title: string, description: string): Metadata {
  return { ...siteMetadata(path, title, description), robots: { index: false, follow: false } };
}

export function privatePageMetadata(title: string, description: string): Metadata {
  return { title, description, robots: { index: false, follow: false } };
}
