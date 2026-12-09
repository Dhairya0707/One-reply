import type { Metadata } from "next";
export function siteMetadata(path: string, title: string, description: string, type: "website" | "article" = "website"): Metadata {
  return { title, description, alternates: { canonical: path }, openGraph: { title, description, url: path, type, images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "OneReply: your thoughts, your voice, better replies on X" }] }, twitter: { card: "summary_large_image", title, description, images: [{ url: "/og-image.png", alt: "OneReply: your thoughts, your voice, better replies on X" }] } };
}

export function draftPolicyMetadata(path: string, title: string, description: string): Metadata {
  return { ...siteMetadata(path, title, description), robots: { index: false, follow: false } };
}

export function privatePageMetadata(title: string, description: string): Metadata {
  return { title, description, robots: { index: false, follow: false } };
}
