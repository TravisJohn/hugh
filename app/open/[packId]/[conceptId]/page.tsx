import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyUserAccess } from "@/lib/supabase/verify-access";
import { logSafeError } from "@/lib/observability/log";
import { loadPack, PACK_REFUSAL_MESSAGE } from "@/lib/packs/catalog";
import { askHref, openStep, type OpenGoal } from "@/lib/tracker/openCard";
import { qualifiedConceptId } from "@/lib/packs/track";
import OpenCard, { type OpenAction } from "@/components/meter/OpenCard";

// Opens one card from the shelf, straight to Boa. This page only looks at what
// the learner already has; OpenCard does whatever is needed, so loading or
// prefetching the address never starts anything by itself.

interface Props {
  params: Promise<{ packId: string; conceptId: string }>;
}

interface CardRow {
  id:            string;
  title:         string;
  kanban_column: string;
  tracks:        { goal_id: string };
}

export default async function OpenPage({ params }: Props) {
  const { packId, conceptId } = await params;
  const supabase = await createClient();
  const { user } = await verifyUserAccess(supabase);

  const loaded = loadPack(packId);
  if (!loaded.ok) {
    if (loaded.reason === "unknown") notFound();
    return <OpenCard title={null} packId={packId} action={{ kind: "refused", message: PACK_REFUSAL_MESSAGE[loaded.reason] }} />;
  }
  const card = loaded.pack.cards?.find(c => c.conceptIds.includes(conceptId));
  if (!card) notFound();

  const [found, boards] = await Promise.all([
    supabase
      .from("milestones")
      .select("id, title, kanban_column, tracks!track_id!inner(goal_id, user_id)")
      .eq("tracks.user_id", user.id)
      .not("tracks.goal_id", "is", null)
      .contains("concept_ids", [qualifiedConceptId(packId, conceptId)])
      .order("created_at", { ascending: false })
      .limit(1),
    supabase
      .from("learning_goals")
      .select("id, track_status, track_started_at, created_at")
      .eq("user_id", user.id)
      .eq("pack_id", packId)
      .order("created_at", { ascending: false })
      .limit(1),
  ]);

  let action: OpenAction;
  if (found.error || boards.error) {
    // Never read as "they don't have it yet", which would start a second board.
    logSafeError("open card read", found.error ?? boards.error);
    action = { kind: "unreadable" };
  } else {
    const mine = (found.data as unknown as CardRow[])[0] ?? null;
    // A Server Component renders once per request, so this is a request time.
    // eslint-disable-next-line react-hooks/purity
    const step = openStep(mine !== null, (boards.data as OpenGoal[])[0] ?? null, Date.now());
    action = step.kind === "ask" && mine
      ? { kind: "ask", milestoneId: mine.id, href: askHref(mine.tracks.goal_id, mine.id, mine.title), fresh: mine.kanban_column === "backlog" }
      : step.kind === "ask" ? { kind: "unreadable" } : step;
  }

  return <OpenCard title={card.title} packId={packId} action={action} />;
}
