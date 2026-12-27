import type { SignalId } from "./data.ts";

/** The five in-depth fixes. Each one is a Markdown file in skills/leave-lemon-squeezy/references, shown on the site and shipped in the skill.
 *  today and after draw the picture at the top of each page. A star marks the part that changes. */
export const FIXES: { slug: string; title: string; icon: "key" | "bell" | "repeat" | "cart" | "link"; covers: string; line: string; who: string; ids: SignalId[]; today: string[]; after: string[] }[] = [
  { slug: "license-keys", title: "License keys", icon: "key", covers: "Your own license address, moving keys and activations, apps already installed, offline use", line: "Start here. Installed apps need an update, and that takes weeks.", who: "Engineer", ids: ["license"],
    today: ["Your app", "*Lemon Squeezy", "Key accepted"], after: ["Your app", "*An address you own", "Key accepted"] },
  { slug: "webhooks", title: "Webhooks", icon: "bell", covers: "Every event matched to Stripe, Paddle and Polar, signatures, repeats, running two handlers at once", line: "The messages that tell your app who has paid.", who: "Engineer", ids: ["webhook"],
    today: ["*Lemon Squeezy", "Your code", "Customer gets access"], after: ["*New provider", "*New handler", "Customer gets access"] },
  { slug: "subscriptions", title: "Subscriptions", icon: "repeat", covers: "Status by status, plan changes, cancelling, moving live customers without charging twice", line: "Move people who already pay, without charging them twice.", who: "Engineer, founder approves", ids: ["subscription"],
    today: ["Customer's card", "*Lemon Squeezy", "Renewal paid"], after: ["Customer's card", "*New provider", "Renewal paid"] },
  { slug: "checkout", title: "Checkout, library and settings", icon: "cart", covers: "Creating a checkout field by field, removing the package, new settings, keeping two providers running", line: "The code that opens a checkout or reads an order.", who: "Engineer, product tests", ids: ["api", "sdk", "config"],
    today: ["Your code", "*Lemon Squeezy", "Checkout page"], after: ["Your code", "*New provider", "Checkout page"] },
  { slug: "buy-links", title: "Buy links and pop-up checkout", icon: "link", covers: "Finding every link, a link address you own, replacing the pop-up", line: "Every button and link that opens a Lemon Squeezy page.", who: "Product, engineer approves", ids: ["link", "overlay"],
    today: ["Buy button", "*Lemon Squeezy page"], after: ["Buy button", "*An address you own", "Any provider's page"] },
];
export const fixFor = (id: SignalId) => `/guide/${FIXES.find((f) => f.ids.includes(id))!.slug}/`;
