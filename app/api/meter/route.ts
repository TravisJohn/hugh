import { type NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/supabase/auth-helper";
import { parseMeterBody } from "@/lib/meter/questions";
import { saveAnswers } from "@/lib/meter/server";

// PUT /api/meter { answers } or { skipped: true } → { saved: true }
//
// Keeps someone's latest five answers. Spends nothing: the meter and the shelf
// are fixed rules, so there is no model call and nothing to log.

export async function PUT(request: NextRequest) {
  const userId = await getAuthenticatedUserId(request);
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const parsed = parseMeterBody(await request.json().catch(() => null));
  if (!parsed) return NextResponse.json({ error: "Send all five answers, or a skip." }, { status: 400 });

  if (!(await saveAnswers(userId, parsed.answers))) {
    return NextResponse.json({ error: "Your answers couldn't be saved right now." }, { status: 503 });
  }
  return NextResponse.json({ saved: true });
}
