// The product's name, and who it is presented to. The tutor is just "Bola"; the
// pages people meet first use the full name. Wording only: nothing is gated on it.

export const PRODUCT = "Bola";

/** The snake's own name. The app is Bola; she is Boa. */
export const MASCOT_NAME = "Boa";

export const EDITION = {
  audience: "Accountants",
  name:     `${PRODUCT} for Accountants`,
} as const;
