import { createClient } from "@/lib/supabase/server";
import { verifyUserAccess } from "@/lib/supabase/verify-access";
import { readAnswers, readShelfState } from "@/lib/meter/server";
import HomeHeader from "./HomeHeader";
import MeterHome from "@/components/meter/MeterHome";

// The landing page after signing in: five questions the first time, then the
// meter and up to six things to try (PRD-meter.md). Every surface in the app
// is one tap away at /home/everything.
export default async function HomePage() {
  const supabase = await createClient();
  const { user } = await verifyUserAccess(supabase);
  const [saved, shelf] = await Promise.all([readAnswers(user.id), readShelfState(supabase, user.id)]);

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-[#0A0F1E] sm:h-screen">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="animate-breathe absolute top-0 left-0 h-[600px] w-[600px] -translate-x-1/3 -translate-y-1/3 rounded-full bg-sky-500/20 blur-3xl" />
        <div className="animate-breathe-delayed absolute bottom-0 right-0 h-[700px] w-[700px] translate-x-1/3 translate-y-1/3 rounded-full bg-emerald-500/10 blur-3xl" />
      </div>
      <HomeHeader email={user.email ?? ""} />
      <MeterHome saved={saved} shelf={shelf} />
    </div>
  );
}
