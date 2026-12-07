"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const LINKS = [
  { href: "/", label: "Home", match: "exact" as const },
  { href: "/explore/", label: "Explore", match: "prefix" as const },
  { href: "/explore/?kind=thought", label: "Thoughts", match: "none" as const },
  { href: "/#about", label: "About", match: "none" as const },
  { href: "/explore/?kind=puzzle", label: "Fun Lab", match: "none" as const },
];

export default function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  function isActive(href: string, match: "exact" | "prefix" | "none") {
    if (match === "none") return false;
    if (match === "exact") return pathname === "/";
    return pathname.startsWith(href);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Link href="/" className="font-semibold tracking-tight text-ink">
          <span className="text-accent">&gt;_</span> PERSONAL SPACE
        </Link>

        <nav className="hidden gap-6 text-sm md:flex">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={
                isActive(link.href, link.match)
                  ? "text-accent"
                  : "text-muted transition-colors hover:text-ink"
              }
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label="Toggle navigation"
          className="rounded-md border border-line px-3 py-2 text-sm text-muted md:hidden"
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {open && (
        <nav className="flex flex-col gap-1 border-t border-line px-5 py-3 text-sm md:hidden">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="rounded-md px-2 py-2 text-muted transition-colors hover:bg-surface hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
