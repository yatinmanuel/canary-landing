"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Menu, Moon, Sun, X } from "lucide-react";

import { Lockup } from "@/components/branding/lockup";
import { mailto } from "@/lib/site";
import { WaitlistButton } from "@/components/waitlist/waitlist";

const LINKS = [
  { title: "Who it\u2019s for", href: "/#who" },
  { title: "What it catches", href: "/#events" },
  { title: "How it works", href: "/#how" },
  { title: "Replay", href: "/#replay" },
  { title: "FAQ", href: "/#faq" },
  { title: "Vision", href: "/vision" },
];
// The bar carries the page's own sections; Vision and contact live in the menu and the footer.
const BAR = LINKS.filter((l) => l.href.startsWith("/#"));


function ThemeToggle({ className }: { className: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  // false on the server and during hydration, true once running in the browser.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  // Until mounted the theme is unknown; treat it as dark (the default) so the
  // server and first client render agree.
  const dark = !mounted || resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={`grid h-9 w-9 place-items-center rounded-[10px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${className}`}
    >
      {/* resolvedTheme is unknown on the server; render the icon after mount so
          it can’t hydrate wrong. */}
      {mounted && (dark ? <Sun aria-hidden className="h-4 w-4" /> : <Moon aria-hidden className="h-4 w-4" />)}
    </button>
  );
}

/* Always pinned to the top. On the home page it starts transparent over the
   dark hero with a white lockup. As soon as the page scrolls it takes a dark
   frosted fill (still white), so nothing in the hero slides under bare text,
   and once the hero has gone it switches to the theme's solid fill. On every
   other page it is solid from the start.

   Desktop: logo, the page's sections, then the theme toggle and the one button. Phones: the theme toggle moves into the menu so the logo, the waitlist
   button and a 44px menu button fit at 360px without squeezing. */
export default function BasicHeader() {
  const isHome = usePathname() === "/";
  const [pastHero, setPastHero] = useState(false);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!isHome) return;
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
      setPastHero(window.scrollY > window.innerHeight - 80);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [isHome]);

  const overHero = isHome && !pastHero && !menu;
  const fill = overHero ? "fill-white" : "fill-primary";
  const muted = overHero ? "text-white/85 hover:text-white" : "text-muted-foreground hover:text-foreground";

  return (
    <header
      className={`${isHome ? "fixed" : "sticky"} inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-200 ${
        overHero
          ? scrolled
            ? "border-b border-white/10 bg-[#0c0a09]/70 backdrop-blur-md"
            : "border-b border-transparent bg-transparent"
          : "border-b border-border bg-background"
      }`}
    >
      {/* Side offsets as on warp.co: 16px, 32px from 1024px, and the row capped at 1230px so wide screens centre it. Three columns: the nav sits in the middle as a real grid item, so it can never run into the logo or the actions. */}
      <div className="mx-auto grid w-full max-w-[1294px] grid-cols-[1fr_auto] items-center gap-4 px-4 py-3 sm:py-4 lg:grid-cols-[1fr_auto_1fr] lg:px-8">
        <Link
          href="/"
          aria-label="Canary home"
          className="-my-3 flex shrink-0 items-center justify-self-start rounded-sm py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-transparent"
        >
          <Lockup textHeight={16} fill={fill} />
        </Link>

        <nav aria-label="Sections" className="hidden items-center gap-7 lg:flex">
          {BAR.map((l) => (
            <Link key={l.href} href={l.href} className={`rounded-sm text-[14px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${muted}`}>
              {l.title}
            </Link>
          ))}
        </nav>

        <div className="flex items-center justify-self-end gap-1 sm:gap-2">
          <ThemeToggle className={`max-sm:hidden ${muted}`} />
          <WaitlistButton from="header" className="!h-11 !px-4 !text-[13px] sm:!h-9">Join the waitlist</WaitlistButton>
          <button
            type="button"
            onClick={() => setMenu(!menu)}
            aria-expanded={menu}
            aria-controls="mobile-menu"
            aria-label={menu ? "Close menu" : "Open menu"}
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-[10px] transition-colors sm:h-9 sm:w-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden ${muted}`}
          >
            {menu ? <X aria-hidden className="h-4 w-4" /> : <Menu aria-hidden className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {menu && (
        <nav id="mobile-menu" aria-label="Sections" className="mx-auto w-full max-w-[1294px] px-4 pb-5 lg:hidden">
          <ul className="border-t border-border">
            {LINKS.map((l) => (
              <li key={l.href} className="border-b border-border">
                <Link href={l.href} onClick={() => setMenu(false)} className="flex py-4 text-[17px] font-medium text-foreground">
                  {l.title}
                </Link>
              </li>
            ))}
            <li className="border-b border-border">
              <a href={mailto("Canary")} onClick={() => setMenu(false)} className="flex py-4 text-[17px] font-medium text-foreground">
                Get in touch
              </a>
            </li>
            <li className="flex items-center justify-between border-b border-border py-1 sm:hidden">
              <span className="text-[17px] font-medium text-foreground">Theme</span>
              <ThemeToggle className="!h-11 !w-11 text-foreground" />
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
