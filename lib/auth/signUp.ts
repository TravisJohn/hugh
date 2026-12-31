// ── Whether new people can make an account ──────────────────────────────────
//
// Closed since 2026-12-31. Sign-up needs a confirmation email, and without an email
// service of our own Supabase sends those only to its own team, so a new person fills
// in the form and gets stuck. Signing in to an existing account is unaffected.
//
// To reopen: connect an email service in Supabase (Authentication, Emails, SMTP
// Settings), sign up once with an outside address, then set this to true.
export const SIGN_UP_OPEN: boolean = false;

/** What stands where "Sign up" was while it is closed. */
export const SIGN_UP_SOON = "Accounts opening soon";
