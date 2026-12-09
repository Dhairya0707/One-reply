"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignedIn, SignedOut, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { Chrome } from "lucide-react";
import { OneReplyMark } from "@/components/OneReplyMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/wensity/button";
import { HamburgerMenu } from "@/components/wensity/animated-hamburger-menu";
import {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuLink,
} from "@/components/wensity/navigation-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetBody,
  SheetFooter,
  SheetTitle,
} from "@/components/wensity/sheet";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";

const NAV_LINKS = [
  { id: "demo", href: "/#demo", label: "Product" },
  { id: "how-it-works", href: "/#how-it-works", label: "How it works" },
  { id: "features", href: "/#features", label: "Features" },
  { id: "pricing", href: "/#pricing", label: "Pricing" },
  { id: "faq", href: "/#faq", label: "FAQ" },
  { id: "help", href: "/help", label: "Help" },
  { id: "about", href: "/about", label: "About" },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const trackSignup = () => {
    let article: string | undefined;
    try { article = sessionStorage.getItem('onereply-blog-source') ?? undefined; } catch { /* Storage is optional. */ }
    trackEvent('signup_clicked', { placement: pathname ?? undefined, article });
  };
  const [scrolled, setScrolled] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [activeSection, setActiveSection] = React.useState<string | null>(null);

  const handleNavClick = React.useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
      setMobileOpen(false);
      if (pathname !== "/") return;

      const target = document.getElementById(id);
      if (!target) return;

      e.preventDefault();
      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      target.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        block: "start",
      });
      window.history.replaceState(null, "", `#${id}`);
      setActiveSection(id);
    },
    [pathname],
  );

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    if (pathname !== "/") {
      setActiveSection(null);
      return;
    }

    const sectionIds = NAV_LINKS.map((item) => item.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        rootMargin: "-25% 0px -55% 0px",
        threshold: 0,
      },
    );

    elements.forEach((el) => observer.observe(el));

    const handleTopReset = () => {
      if (window.scrollY < 180) {
        setActiveSection(null);
      }
    };
    window.addEventListener("scroll", handleTopReset, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleTopReset);
    };
  }, [pathname]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 px-4 pt-3 sm:px-6 sm:pt-4 pointer-events-none transition-[background] duration-200",
        scrolled &&
          "bg-gradient-to-b from-[var(--bg)] from-45% via-[var(--bg)]/85 via-75% to-transparent",
      )}
    >
      <div className="mx-auto max-w-[1160px] pointer-events-auto">
        <div
          className={cn(
            "craft-frame frame-nav bg-[var(--bg)] transition-[border-color,box-shadow,background-color] duration-300",
            scrolled &&
              "border-[var(--border-strong)] shadow-[0_18px_48px_-16px_rgba(0,0,0,0.55)]",
          )}
        >
          <div
            className={cn(
              "craft-inner flex lg:grid lg:grid-cols-[1fr_auto_1fr] h-[52px] items-center justify-between gap-4 px-3.5 sm:px-4",
              scrolled
                ? "!bg-[var(--surface)]"
                : "!bg-[var(--surface)] supports-[backdrop-filter]:!bg-[var(--surface)]/95 backdrop-blur-xl",
            )}
          >
            {/* Left: Brand */}
            <Link
              href="/"
              onClick={(e) => {
                if (pathname !== "/") return;
                e.preventDefault();
                const prefersReduced = window.matchMedia(
                  "(prefers-reduced-motion: reduce)",
                ).matches;
                window.scrollTo({
                  top: 0,
                  behavior: prefersReduced ? "auto" : "smooth",
                });
                window.history.replaceState(null, "", "/");
                setActiveSection(null);
              }}
              className="justify-self-start flex items-center gap-2.5 text-[var(--fg)] hover:opacity-85 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primitive-ring)] rounded-md px-1 py-0.5 shrink-0"
            >
              <OneReplyMark size={18} className="text-[var(--fg)]" />
              <span className="font-display text-[15.5px] font-bold tracking-[-0.025em]">
                OneReply
              </span>
            </Link>

            {/* Center: Direct Wensity Glide Navigation (Zero Dropdowns) */}
            <div className="hidden md:flex items-center justify-center lg:justify-self-center">
              <NavigationMenu size="compact">
                <NavigationMenuList>
                  {NAV_LINKS.map((item) => (
                    <NavigationMenuItem key={item.id} value={item.id}>
                      <NavigationMenuLink
                        asChild
                        active={activeSection === item.id}
                        className="relative z-10 px-3 py-1.5 text-[13px] whitespace-nowrap transition-colors duration-200 data-[active]:text-[var(--fg)] data-[active]:bg-[var(--pill-bg)]"
                      >
                        <Link
                          href={item.href}
                          onClick={(e) => handleNavClick(e, item.id)}
                        >
                          {item.label}
                        </Link>
                      </NavigationMenuLink>
                    </NavigationMenuItem>
                  ))}
                </NavigationMenuList>
              </NavigationMenu>
            </div>

            {/* Right: Utility & Conversion Actions */}
            <div className="flex items-center gap-2 shrink-0 lg:justify-self-end">
              <ThemeToggle className="size-8 rounded-[var(--primitive-radius-control-sm)]" />

              <div className="hidden sm:flex items-center gap-1.5">
                <SignedOut>
                  <span
                    aria-hidden="true"
                    className="h-4 w-px bg-[var(--border)] mx-0.5"
                  />
                  <SignInButton mode="modal">
                    <Button variant="ghost" size="sm">
                      Sign in
                    </Button>
                  </SignInButton>
                  <SignUpButton mode="modal">
                    <Button
                      variant="default"
                      size="sm"
                      leftIcon={<Chrome className="size-3.5" />}
                      onClick={trackSignup}
                    >
                      Add to Chrome
                    </Button>
                  </SignUpButton>
                </SignedOut>
                <SignedIn>
                  <span
                    aria-hidden="true"
                    className="h-4 w-px bg-[var(--border)] mx-0.5"
                  />
                  <Link href="/dashboard">
                    <Button variant="secondary" size="sm">
                      Dashboard
                    </Button>
                  </Link>
                  <UserButton
                    afterSignOutUrl="/"
                    appearance={{
                      elements: {
                        avatarBox:
                          "w-7 h-7 rounded-full border border-[var(--border-strong)]",
                      },
                    }}
                  />
                </SignedIn>
              </div>

              {/* Mobile drawer trigger */}
              <div className="md:hidden flex items-center">
                <HamburgerMenu
                  variant="squeeze"
                  open={mobileOpen}
                  onOpenChange={setMobileOpen}
                  aria-label={mobileOpen ? "Close menu" : "Open menu"}
                  aria-controls="mobile-nav-sheet"
                  size={18}
                  className="text-[var(--fg)]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sheet Drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          id="mobile-nav-sheet"
          side="right"
          className="w-[300px] sm:w-[340px]"
        >
          <SheetHeader className="text-left">
            <SheetTitle className="flex items-center gap-2.5">
              <OneReplyMark size={17} />
              <span>OneReply</span>
            </SheetTitle>
          </SheetHeader>
          <SheetBody className="py-4">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item.id)}
                    className={cn(
                      "px-3 py-2.5 text-[15px] font-medium rounded-lg transition-colors",
                      isActive
                        ? "text-[var(--fg)] bg-[var(--pill-bg)]"
                        : "text-[var(--fg-soft)] hover:text-[var(--fg)] hover:bg-[var(--primitive-surface-hover)]",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </SheetBody>
          <SheetFooter className="sm:flex-col sm:justify-start gap-2.5 border-t border-[var(--border)]">
            <SignedOut>
              <SignInButton mode="modal">
                <Button
                  variant="secondary"
                  size="md"
                  className="w-full"
                  onClick={() => setMobileOpen(false)}
                >
                  Sign in
                </Button>
              </SignInButton>
              <SignUpButton mode="modal">
                <Button
                  variant="default"
                  size="md"
                  leftIcon={<Chrome className="size-4" />}
                  className="w-full"
                  onClick={() => { setMobileOpen(false); trackSignup(); }}
                >
                  Add to Chrome
                </Button>
              </SignUpButton>
            </SignedOut>
            <SignedIn>
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="w-full"
              >
                <Button variant="default" size="md" className="w-full">
                  Open dashboard
                </Button>
              </Link>
            </SignedIn>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </header>
  );
}
