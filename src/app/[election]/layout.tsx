import Link from "next/link";
import { notFound } from "next/navigation";
import { ElectionSwitcher } from "@/components/election-switcher";
import { ModuleNav } from "@/components/module-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { electionName, getElectionBySlug, listElections } from "@/lib/election";
import { sourcesHref } from "@/lib/sources";

export default async function ElectionLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ election: string }>;
}>) {
  const { election: slug } = await params;
  const election = await getElectionBySlug(slug);

  if (!election) {
    notFound();
  }
  const elections = await listElections();

  return (
    <>
      <header className="border-b-[3px] border-ink px-[max(4vw,16px)] pt-3">
        <div className="mx-auto max-w-[1240px]">
          <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1">
            <p className="flex items-center gap-2.5 font-display text-[22px] font-extrabold">
              <span
                aria-hidden="true"
                className="inline-block h-[26px] w-2.5 border border-line bg-[linear-gradient(var(--blue)_0_33%,var(--bg)_33%_66%,var(--red)_66%)]"
              />
              Observatoire Électoral
            </p>
            <div className="flex items-center gap-3">
              <ElectionSwitcher
                elections={elections.map((e) => ({ slug: e.slug, label: electionName(e) }))}
                current={election.slug}
              />
              <ThemeToggle />
            </div>
          </div>
          <ModuleNav electionSlug={election.slug} />
        </div>
      </header>
      <main className="px-[max(4vw,16px)] py-[clamp(20px,3vw,40px)]">
        <div className="mx-auto max-w-[1240px]">{children}</div>
      </main>
      <footer className="border-t border-line px-[max(4vw,16px)] py-5 text-sm">
        <div className="mx-auto max-w-[1240px]">
          {/* Toutes les sources et tous les crédits photos (décision de Pablo du 14/12/2026). */}
          <Link href={sourcesHref(election.slug)} className="text-mute underline underline-offset-2 hover:text-ink">
            Sources et crédits
          </Link>
        </div>
      </footer>
    </>
  );
}
