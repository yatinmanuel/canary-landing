import Link from "next/link";

import { container } from "@/components/basic/primitives";
import { Signature } from "@/components/footer/signature";
import { Canary } from "@/components/ui/icons";
import { site } from "@/lib/site";

const columns = [
  {
    title: "Product",
    links: [
      { title: "Who it’s for", href: "/#who" },
      { title: "What it catches", href: "/#events" },
      { title: "How it works", href: "/#how" },
      { title: "Replay", href: "/#replay" },
      { title: "FAQ", href: "/#faq" },
    ],
  },
  { title: "Company", links: [{ title: "Vision", href: "/vision" }] },
  {
    title: "Legal",
    links: [
      { title: "Privacy", href: "/privacy" },
      { title: "Terms", href: "/terms" },
    ],
  },
];

const linkClass =
  "rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function Legal({ className }: { className: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-muted-foreground ${className}`}>
      <p>© {new Date().getFullYear()} {site.company}</p>
      <a href={`mailto:${site.email}`} className={linkClass}>
        {site.email}
      </a>
    </div>
  );
}

/* The bird on the left with copyright and email below it, then three link columns, then
   the oversized line-hatched wordmark fading out at the bottom of the page
   (see `Signature`). On phones the links go two across and the copyright
   moves to the end, just above the wordmark. */
export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-border bg-background">
      <div className={`${container} grid grid-cols-2 gap-x-6 gap-y-9 pb-[88px] pt-6 sm:pb-[136px] sm:pt-8 lg:grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,1fr))] lg:gap-10`}>
        <div className="col-span-2 flex flex-col justify-between gap-10 lg:col-span-1 lg:min-h-[268px]">
          <Canary className="h-auto w-10 fill-foreground" />
          <Legal className="hidden lg:flex" />
        </div>

        {columns.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="mb-4 text-[14px] font-medium text-foreground">{c.title}</h2>
            <ul className="grid gap-3 text-[14px]">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={linkClass}>
                    {l.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <Legal className="col-span-2 mt-8 lg:hidden" />
      </div>

      {/* Fades the whole band out from top to bottom. */}
      <div className="-mt-4 [mask-image:linear-gradient(to_top,transparent,#000)] sm:-mt-12">
        <Signature label={`${site.name} home`} />
      </div>
    </footer>
  );
}
