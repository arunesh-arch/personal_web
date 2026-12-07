"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import SiteNav from "@/components/site-nav";
import SiteFooter from "@/components/site-footer";
import EntryCard from "@/components/entry-card";
import { fetchPublishedEntries } from "@/lib/entries";
import { profile } from "@/lib/profile";
import type { Entry } from "@/lib/types";

function SectionHeading({
  eyebrow,
  title,
  action,
}: {
  eyebrow: string;
  title: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="mb-2 text-xs tracking-[0.2em] text-accent">{eyebrow}</p>
        <h2 className="text-2xl font-semibold text-ink sm:text-3xl">{title}</h2>
      </div>
      {action && (
        <Link href={action.href} className="text-sm text-accent hover:underline">
          {action.label} &rarr;
        </Link>
      )}
    </div>
  );
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-line bg-surface/50 p-6 text-sm text-muted">
      {children}
    </p>
  );
}

export default function HomePage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await fetchPublishedEntries();
        if (!cancelled) setEntries(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load content.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const projects = entries.filter((entry) => entry.kind === "project").slice(0, 3);
  const thoughts = entries.filter((entry) => entry.kind === "thought").slice(0, 3);
  const puzzles = entries.filter((entry) => entry.kind === "puzzle").slice(0, 3);

  return (
    <>
      <SiteNav />

      <main>
        {/* Hero */}
        <section className="border-b border-line">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:py-28">
            <p className="mb-4 text-xs tracking-[0.2em] text-accent">
              {profile.location.toUpperCase()} &middot; OPEN TO OPPORTUNITIES
            </p>
            <h1 className="max-w-3xl text-4xl font-bold leading-tight text-ink sm:text-6xl">
              {profile.name}
            </h1>
            <p className="mt-3 font-mono text-lg text-accent">{profile.role}</p>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              {profile.intro}
            </p>

            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                href="/explore/"
                className="rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-canvas"
              >
                View my work
              </Link>
              <a
                href={`mailto:${profile.email}`}
                className="rounded-lg border border-line px-5 py-3 text-sm font-semibold text-ink hover:border-accent/60"
              >
                Get in touch
              </a>
              <a
                href={profile.links.github}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-line px-5 py-3 text-sm font-semibold text-ink hover:border-accent/60"
              >
                GitHub
              </a>
            </div>
          </div>
        </section>

        {/* Explore / projects */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <SectionHeading
            eyebrow="EXPLORE"
            title="Selected projects"
            action={{ href: "/explore/", label: "All projects" }}
          />
          {error && (
            <p className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
              {error}
            </p>
          )}
          {loading ? (
            <EmptyNote>Loading projects...</EmptyNote>
          ) : projects.length === 0 ? (
            <EmptyNote>
              No published projects yet. Sign in to the admin dashboard and publish
              your first project.
            </EmptyNote>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((entry) => (
                <EntryCard key={entry.id} entry={entry} />
              ))}
            </div>
          )}
        </section>

        {/* Thoughts */}
        <section className="border-y border-line bg-surface/40">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
            <SectionHeading
              eyebrow="THOUGHTS"
              title="Notes and write-ups"
              action={{ href: "/explore/?kind=thought", label: "All thoughts" }}
            />
            {loading ? (
              <EmptyNote>Loading notes...</EmptyNote>
            ) : thoughts.length === 0 ? (
              <EmptyNote>No published thoughts yet.</EmptyNote>
            ) : (
              <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
                {thoughts.map((entry) => (
                  <li key={entry.id}>
                    <Link
                      href={`/entry/?id=${entry.id}`}
                      className="flex flex-col gap-1 p-6 hover:bg-surface/60"
                    >
                      <span className="font-medium text-ink">{entry.title}</span>
                      <span className="text-xs text-muted">
                        {new Date(
                          entry.published_at ?? entry.created_at
                        ).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* About */}
        <section id="about" className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <SectionHeading eyebrow="ABOUT" title="Skills, experience and education" />

          <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <h3 className="mb-4 text-sm font-semibold tracking-wide text-ink">
                SKILLS
              </h3>
              <div className="grid gap-5 sm:grid-cols-2">
                {profile.skills.map((group) => (
                  <div
                    key={group.group}
                    className="rounded-xl border border-line bg-surface p-5"
                  >
                    <p className="mb-3 text-xs tracking-widest text-accent">
                      {group.group.toUpperCase()}
                    </p>
                    <ul className="flex flex-wrap gap-2">
                      {group.items.map((item) => (
                        <li
                          key={item}
                          className="rounded-md border border-line px-2.5 py-1 text-xs text-muted"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-10">
              <div>
                <h3 className="mb-4 text-sm font-semibold tracking-wide text-ink">
                  EXPERIENCE
                </h3>
                <ol className="space-y-5 border-l border-line pl-5">
                  {profile.experience.map((job) => (
                    <li key={`${job.role}-${job.org}`}>
                      <p className="font-medium text-ink">{job.role}</p>
                      <p className="text-sm text-muted">
                        {job.org} &middot; {job.period}
                      </p>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                        {job.points.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ol>
              </div>

              <div>
                <h3 className="mb-4 text-sm font-semibold tracking-wide text-ink">
                  EDUCATION
                </h3>
                <ul className="space-y-3">
                  {profile.education.map((item) => (
                    <li key={`${item.qualification}-${item.institution}`}>
                      <p className="font-medium text-ink">{item.qualification}</p>
                      <p className="text-sm text-muted">
                        {item.institution} &middot; {item.period}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Fun Lab */}
        <section className="border-t border-line bg-surface/40">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
            <SectionHeading
              eyebrow="FUN LAB"
              title="Puzzles and experiments"
              action={{ href: "/explore/?kind=puzzle", label: "All puzzles" }}
            />
            {loading ? (
              <EmptyNote>Loading puzzles...</EmptyNote>
            ) : puzzles.length === 0 ? (
              <EmptyNote>No published puzzles yet.</EmptyNote>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {puzzles.map((entry) => (
                  <EntryCard key={entry.id} entry={entry} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Contact */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="rounded-2xl border border-line bg-surface p-8 sm:p-12">
            <h2 className="text-2xl font-semibold text-ink sm:text-3xl">
              Let&rsquo;s talk
            </h2>
            <p className="mt-3 max-w-xl text-muted">
              I am open to internships, full-time roles and interesting problems.
              The fastest way to reach me is email.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={`mailto:${profile.email}`}
                className="rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-canvas"
              >
                {profile.email}
              </a>
              <a
                href={profile.links.linkedin}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-line px-5 py-3 text-sm font-semibold text-ink hover:border-accent/60"
              >
                LinkedIn
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
