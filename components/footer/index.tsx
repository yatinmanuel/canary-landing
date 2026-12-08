import Link from "next/link";

import { container } from "@/components/basic/primitives";
import { Signature } from "@/components/footer/signature";
import { Canary } from "@/components/ui/icons";
import { site } from "@/lib/site";

const links = [
  { title: "Privacy", href: "/privacy" },
  { title: "Terms", href: "/terms" },
];

const linkClass =
  "inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:min-h-0";

/* One quiet row: the bird on the left, then copyright, email and the legal
   links inline. Below it, the oversized line-hatched wordmark fading out at
   the bottom of the page (see `Signature`). Link columns come back once there
   are pages to list. */
export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-border bg-background">
      <div className={`${container} flex flex-col gap-5 pb-14 pt-8 sm:flex-row sm:items-center sm:justify-between sm:pb-20`}>
        <Canary className="h-auto w-8 fill-foreground" />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[13px] text-muted-foreground">
          <p>© {new Date().getFullYear()} {site.company}</p>
          <a href={`mailto:${site.email}`} className={linkClass}>
            {site.email}
          </a>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={linkClass}>
              {l.title}
            </Link>
          ))}
        </div>
      </div>

      {/* Fades the whole band out from top to bottom. */}
      <div className="[mask-image:linear-gradient(to_top,transparent,#000)]">
        <Signature label={`${site.name} home`} />
      </div>
    </footer>
  );
}
