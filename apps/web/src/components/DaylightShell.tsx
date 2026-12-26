"use client";

import * as React from "react";
import { useEffect, useState } from "react";
import { SignedIn, SignedOut } from "@clerk/nextjs";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  CircleHelp,
  Feather,
  Layers,
  Menu,
  PanelRight,
  PenLine,
  Route,
  SlidersHorizontal,
  Tag,
} from "lucide-react";
import { IconBrandChrome } from "@tabler/icons-react";
import { OneReplyMark } from "./OneReplyMark";
import { XMark } from "./XMark";
import { CHROME_WEB_STORE_URL } from "@/lib/chrome-store";
import { Button } from "./wensity/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "./wensity/navigation-menu";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "./wensity/sheet";
import "@/app/daylight.css";

const productLinks = [
  ["Side panel", "#demo", PanelRight],
  ["How it works", "#how-it-works", Route],
  ["Inline tools", "#inline-tools", SlidersHorizontal],
  ["Voice Studio", "#features", Feather],
] as const;

const topPages = [
  ["Pricing", "#pricing", Tag],
  ["FAQ", "#faq", CircleHelp],
  ["Blog", "/blog", BookOpen],
] as const;

const footerGroups = [
  [
    "Product",
    [
      ["Side panel", "#demo"],
      ["Inline tools", "#inline-tools"],
      ["How it works", "#how-it-works"],
      ["Pricing", "#pricing"],
      ["Changelog", "/changelog"],
    ],
  ],
  [
    "Resources",
    [
      ["About", "/about"],
      ["Blog", "/blog"],
      ["Help center", "/help"],
      ["Contact", "/contact"],
    ],
  ],
  [
    "Legal",
    [
      ["Privacy", "/privacy"],
      ["Terms", "/terms"],
      ["Security", "/security"],
      ["Refunds", "/refund"],
    ],
  ],
] as const;

function resolveHref(href: string, isHome: boolean) {
  if (!isHome && href.startsWith("#")) return `/${href}`;
  return href;
}

export function DaylightLogo() {
  return (
    <a href="/" className="wordmark">
      <OneReplyMark size={25} />
      OneReply
    </a>
  );
}

export function DaylightInstallButton({
  placement,
  variant = "ink",
}: {
  placement: string;
  variant?: "ink" | "paper";
}) {
  return (
    <Button
      asChild
      className={variant === "paper" ? "paper-btn" : "ink-btn"}
    >
      <a
        href={CHROME_WEB_STORE_URL}
        target="_blank"
        rel="noopener noreferrer"
        data-placement={placement}
      >
        <IconBrandChrome size={20} aria-hidden />
        Add to Chrome
      </a>
    </Button>
  );
}

export function DaylightHeader({ isHome = false }: { isHome?: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className={scrolled ? "mast-wrap scrolled" : "mast-wrap"}>
      <header className="mast">
        <DaylightLogo />
        <div className="navlinks">
          <NavigationMenu>
            <NavigationMenuList>
              <NavigationMenuItem>
                <NavigationMenuTrigger>
                  <Layers size={16} aria-hidden />
                  Product
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <div className="flex flex-col gap-0.5 p-1.5 min-w-52">
                    {productLinks.map(([label, href, Icon]) => (
                      <NavigationMenuLink
                        key={href}
                        href={resolveHref(href, isHome)}
                        className="w-full justify-start gap-2.5"
                      >
                        <Icon
                          size={16}
                          strokeWidth={1.75}
                          aria-hidden
                          className="shrink-0 text-[#465d70] group-hover/nav-link:text-[#112739]"
                        />
                        {label}
                      </NavigationMenuLink>
                    ))}
                  </div>
                </NavigationMenuContent>
              </NavigationMenuItem>
              {topPages.map(([label, href, Icon]) => (
                <NavigationMenuItem key={label}>
                  <NavigationMenuLink href={resolveHref(href, isHome)}>
                    <Icon size={16} aria-hidden />
                    {label}
                  </NavigationMenuLink>
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
        </div>
        <div className="actions">
          <SignedOut>
            <a href="/sign-in">Sign in</a>
            <Button asChild className="ink-btn compact desktop">
              <a href="/sign-up">
                Get started <ArrowUpRight size={16} />
              </a>
            </Button>
          </SignedOut>
          <SignedIn>
            <Button asChild className="ink-btn compact">
              <a href="/dashboard">Dashboard</a>
            </Button>
          </SignedIn>
          <Button
            variant="ghost"
            className="mobile !text-inherit"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
          >
            <Menu />
          </Button>
        </div>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side="right">
            <SheetHeader>
              <SheetTitle>OneReply</SheetTitle>
            </SheetHeader>
            <SheetBody>
              {[
                ...productLinks,
                ...topPages,
                ["Help", "/help", CircleHelp] as const,
              ].map(([label, href, Icon]) => (
                <a
                  className="flex items-center gap-3 py-3 text-[#112739]"
                  key={href}
                  href={resolveHref(href, isHome)}
                  onClick={() => setOpen(false)}
                >
                  <Icon
                    size={17}
                    strokeWidth={1.75}
                    aria-hidden
                    className="shrink-0 text-[#465d70]"
                  />
                  {label}
                </a>
              ))}
            </SheetBody>
          </SheetContent>
        </Sheet>
      </header>
    </div>
  );
}

export function DaylightFooter({
  showCta = true,
  isHome = false,
}: {
  showCta?: boolean;
  isHome?: boolean;
}) {
  return (
    <footer className={showCta ? "outro" : "outro outro-compact"}>
      <div className="wrap">
        {showCta ? (
          <section className="take-cta" aria-labelledby="closing-cta-title">
            <div className="take-cta-copy">
              <h2 id="closing-cta-title">
                What’s <em>your take?</em>
              </h2>
              <p>
                Open a post on X, drop in a rough thought, and get a draft in your own voice right beside the thread.
              </p>
              <div className="take-cta-actions">
                <DaylightInstallButton placement="footer" />
                <Button asChild className="paper-btn">
                  <a href={resolveHref("#demo", isHome)}>
                    Try the live example
                    <ArrowUpRight size={16} aria-hidden />
                  </a>
                </Button>
              </div>
              <ul className="take-cta-facts" aria-label="Included on Free">
                <li>
                  <Check size={14} strokeWidth={2.4} aria-hidden />
                  <span>20 free replies daily</span>
                </li>
                <li>
                  <Check size={14} strokeWidth={2.4} aria-hidden />
                  <span>Personal Voice Studio</span>
                </li>
                <li>
                  <Check size={14} strokeWidth={2.4} aria-hidden />
                  <span>You always decide what posts</span>
                </li>
              </ul>
            </div>

            <div className="take-cta-card" aria-hidden="true">
              <div className="take-cta-note">
                <span className="take-cta-note-label">
                  <PenLine size={13} strokeWidth={2} />
                  Your rough take
                </span>
                <p className="take-cta-handwriting">
                  “ship the simple version first, fix what people hit”
                </p>
              </div>

              <div className="take-cta-thread">
                <span className="take-cta-line" />
                <div className="take-cta-draft">
                  <p>
                    I’d ship the simple version first and see where people actually get stuck. Real friction beats guessing every time.
                  </p>
                  <div className="take-cta-draft-bar">
                    <span className="take-cta-brand">
                      <OneReplyMark size={15} />
                      Draft ready
                    </span>
                    <span className="take-cta-key">
                      Insert <kbd>⌘ ↵</kbd>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : null}
        <div className="directory">
          <div>
            <DaylightLogo />
            <p>Draft replies in your own voice, right beside the post on X.</p>
          </div>
          {footerGroups.map(([title, items]) => (
            <nav key={title} aria-label={title}>
              <h3>{title}</h3>
              {items.map(([label, href]) => (
                <a key={href} href={resolveHref(href, isHome)}>
                  {label}
                </a>
              ))}
            </nav>
          ))}
        </div>
        <div className="credits">
          <span>© {new Date().getFullYear()} OneReply</span>
          <a
            href="https://x.com/dhairyadarji786"
            target="_blank"
            rel="noopener noreferrer"
          >
            Built by <XMark size={15} /> @dhairyadarji786
          </a>
        </div>
      </div>
    </footer>
  );
}

export function DaylightShell({
  children,
  showFooterCta = false,
}: {
  children: React.ReactNode;
  showFooterCta?: boolean;
}) {
  return (
    <div className="daylight min-h-screen flex flex-col">
      <DaylightHeader isHome={false} />
      <main className="flex-1">{children}</main>
      <DaylightFooter showCta={showFooterCta} isHome={false} />
    </div>
  );
}
