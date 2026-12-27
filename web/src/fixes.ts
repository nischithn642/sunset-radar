import type { SignalId } from "./data.ts";

/** The five in-depth fixes. Each one is a Markdown file in skills/leave-lemon-squeezy/references, shown on the site and shipped in the skill. */
export const FIXES: { slug: string; title: string; covers: string; who: string; ids: SignalId[] }[] = [
  { slug: "license-keys", title: "License keys", covers: "Your own license address, moving keys and activations, apps already installed, offline use", who: "Engineer. Start this one first.", ids: ["license"] },
  { slug: "webhooks", title: "Webhooks", covers: "Every event matched to Stripe, Paddle and Polar, signatures, repeats, running two handlers at once", who: "Engineer", ids: ["webhook"] },
  { slug: "subscriptions", title: "Subscriptions", covers: "Status by status, plan changes, cancelling, moving live customers without charging twice", who: "Engineer, with a founder's approval", ids: ["subscription"] },
  { slug: "checkout", title: "Checkout, library and settings", covers: "Creating a checkout field by field, removing the package, new settings, keeping two providers running", who: "Engineer changes it. Product or operations tests it.", ids: ["api", "sdk", "config"] },
  { slug: "buy-links", title: "Buy links and pop-up checkout", covers: "Finding every link, a link address you own, replacing the pop-up", who: "Product or operations prepares it. Engineer approves it.", ids: ["link", "overlay"] },
];
export const fixFor = (id: SignalId) => `/guide/${FIXES.find((f) => f.ids.includes(id))!.slug}/`;
