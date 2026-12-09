import { notFound, redirect } from "next/navigation";
import { getCurrentElection } from "@/lib/election";

export const dynamic = "force-dynamic";

export default async function Home() {
  const election = await getCurrentElection();

  if (!election) {
    notFound();
  }

  redirect(`/${election.slug}`);
}
