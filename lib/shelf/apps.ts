// ── The shelf: Travis's learning apps, in one place ─────────────────────────
//
// One list, shown on the front page and on /home. No order to follow and no
// level to reach: pick one. Every blurb says what the app does today.
//
// Adding an app that runs on its own: add it to scripts/import-apps.mjs, import
// it, put a 640x400 picture in public/shelf/<id>.webp, and list it here.

/** Where an app runs, which decides how its card opens. */
export type AppKind =
  /** One of Bola's own screens. Needs an account. */
  | "account"
  /** A copy served from public/apps/. Open to anyone. */
  | "hosted"
  /** Already live at an address of its own. Open to anyone. */
  | "elsewhere";

export interface ShelfApp {
  id: string;
  name: string;
  /** One line, about what you do in it. */
  blurb: string;
  kind: AppKind;
  href: string;
}

const hosted = (id: string, name: string, blurb: string): ShelfApp =>
  ({ id, name, blurb, kind: "hosted", href: `/apps/${id}/index.html` });

export const SHELF: readonly ShelfApp[] = [
  { id: "learn", name: "Learn with Boa", blurb: "Pick a course on data or AI and talk it through with Boa.", kind: "account", href: "/home/learn" },
  hosted("code-ninja", "Code Ninja", "Grow a tree with a few lines of code, one twist at a time."),
  hosted("math-primers", "Math Primers", "Six hands-on lessons on the maths behind machine learning."),
  hosted("dosage", "Dosage", "Data science and AI topics in a few quick swipes."),
  hosted("agentic-discipline", "Agentic Discipline", "See why an AI assistant gets stuck and how to fix it."),
  hosted("how-things-work", "How Things Work", "Working blueprints of engines, watches and the body."),
  { id: "git-galaxy", name: "Git Galaxy", blurb: "Learn Git in space. Every commit lights a star.", kind: "elsewhere", href: "https://git-galaxy-one.vercel.app/" },
  { id: "cases", name: "The Case Room", blurb: "Make the call on a business case, then see an expert's.", kind: "account", href: "/cases" },
  hosted("pattern-primers", "Code Pattern Primers", "Daily SQL, Python and ML drills that keep skills from rusting."),
  hosted("dbt-reps", "dbt Reps", "Practise dbt from memory. What you miss comes back."),
  hosted("mathlab", "MathLab", "Drag vectors, fit a line and trace a prediction error."),
  hosted("ml-field-guides", "ML Field Guides", "Machine learning models you can drag, click and break."),
  hosted("interactive-graphs", "Interactive Graphs", "Find peak sales hours and see how conversions change revenue."),
  { id: "whitepaper", name: "WhitePaper", blurb: "Interactive papers to read, highlight and scribble on.", kind: "elsewhere", href: "https://whitepaper-psi.vercel.app/" },
  hosted("ml-recall", "ML Recall", "Flashcards for the AWS machine learning engineer exam."),
  { id: "code", name: "Code Drills", blurb: "Short, timed Python and SQL drills in your browser.", kind: "account", href: "/code/start" },
  { id: "cloud", name: "Cloud Skills", blurb: "What each AWS, Google Cloud and Azure service is for.", kind: "account", href: "/cloud" },
  hosted("aws-toolkit", "AWS Toolkit", "Connect AWS services to solve ten retail data challenges."),
  hosted("sleep-voyager", "Sleep Voyager", "Point your phone at the sky and drift among the stars."),
];
