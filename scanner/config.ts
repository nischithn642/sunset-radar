// Everything specific to the API being shut down lives in this file.
// To point the radar at another API, change this file only.

export const TARGET = {
  name: "Lemon Squeezy",
  shutdown: "2027-03-31",
  startBy: "2027-01-15", // the vendor says "mid-January 2027"
  notice: "https://docs.lemonsqueezy.com/migration",
};

// Repos with no push since this date are treated as inactive.
export const ACTIVE_SINCE = "2025-12-27";

// SDK packages. ecosyste.ms lists the public repos that depend on them.
export const PACKAGES: { ecosystem: string; name: string }[] = [
  { ecosystem: "npm", name: "@lemonsqueezy/lemonsqueezy.js" },
  { ecosystem: "npm", name: "lemonsqueezy.ts" },
  { ecosystem: "npm", name: "@lemonsqueezy/wedges" },
  { ecosystem: "npm", name: "@lmsqueezy/better-auth" },
  { ecosystem: "npm", name: "lemonsqueezy-webhooks" },
  { ecosystem: "packagist", name: "lemonsqueezy/laravel" },
  { ecosystem: "pypi", name: "lemonsqueezy" },
  { ecosystem: "pypi", name: "lemonsqueezy-py-api" },
  { ecosystem: "go", name: "github.com/NdoleStudio/lemonsqueezy-go" },
  { ecosystem: "rubygems", name: "lemonsqueezy" },
  { ecosystem: "cargo", name: "lemonsqueezy" },
];

// GitHub repository search. It reads README, name, description and topics, not code,
// so a hit here is only a candidate until 2-scan.ts finds a real line of code.
export const REPO_SEARCHES = [
  "lemonsqueezy in:readme,name,description,topics",
  '"lemon squeezy" in:readme,name,description,topics',
];

// Literal strings for grep.app, which searches code in about a million public repos.
export const CODE_SEARCHES = {
  wide: ["lemonsqueezy", "api.lemonsqueezy.com", "lemonsqueezy.com/checkout/buy", "lemonsqueezy.com/buy/", "lemon squeezy"],
  narrow: [
    "api.lemonsqueezy.com/v1/licenses/activate", "api.lemonsqueezy.com/v1/licenses/validate",
    "api.lemonsqueezy.com/v1/checkouts", "api.lemonsqueezy.com/v1/subscriptions",
    "app.lemonsqueezy.com/js/lemon.js", "assets.lemonsqueezy.com/lemon.js", "lemonsqueezy-button",
    "lemonSqueezySetup(", "createLemonSqueezyCheckout", "LEMONSQUEEZY_API_KEY", "LEMON_SQUEEZY_API_KEY",
    "LEMONSQUEEZY_WEBHOOK_SECRET", "LEMON_SQUEEZY_WEBHOOK_SECRET", "LEMONSQUEEZY_STORE_ID", "LEMON_SQUEEZY_STORE_ID",
    "lemonsqueezy_subscription_id", "lemon_squeezy_id", "handleLemonSqueezy",
  ],
  languages: ["TypeScript", "TSX", "JavaScript", "JSX", "Python", "PHP", "Swift", "Rust", "Go", "Ruby", "C#", "Java", "Kotlin", "Dart", "Vue", "Svelte", "Astro", "HTML", "Markdown", "MDX", "YAML", "JSON", "SQL"],
};

// What each kind of code line means for the migration.
// `work` is a judgement, not a measurement. It feeds the "Work" part of the score.
export type SignalId = "license" | "webhook" | "subscription" | "api" | "sdk" | "overlay" | "link" | "config";
export const SIGNALS: { id: SignalId; label: string; work: number; why: string; test: RegExp }[] = [
  { id: "license", label: "License API", work: 30, why: "The code asks Lemon Squeezy whether a license key is valid. The recommended successor has no license keys.",
    test: /api\.lemonsqueezy\.com\/v1\/(licenses|license-keys)\b|\/licenses\/(activate|validate|deactivate)\b|\b(activateLicense|validateLicense|deactivateLicense|listLicenseKeys|LemonSqueezyLicens\w*)\s*\(/ },
  { id: "webhook", label: "Webhook handler", work: 20, why: "Payment events arrive in a new format, with new names and a new signature.",
    test: /LEMON_?SQUEEZY_(WEBHOOK_)?(SIGNING_)?SECRET|lemon-?_?squeezy[\w\/-]*webhook|webhooks?[\/_-]lemon-?_?squeezy|\b(subscription_payment_(success|failed|recovered|refunded)|license_key_(created|updated)|subscription_(paused|unpaused|expired|resumed))\b/i },
  { id: "subscription", label: "Subscription calls", work: 15, why: "Plan changes, cancellations and renewals run through the old API.",
    test: /api\.lemonsqueezy\.com\/v1\/(subscriptions|subscription-items|subscription-invoices|usage-records)|\b(updateSubscription|cancelSubscription|getSubscription|listSubscriptions)\s*\(|lemon_?squeezy_?(subscription|customer)_?id/i },
  { id: "api", label: "Other API calls", work: 12, why: "Direct calls to an address that stops working.",
    test: /api\.lemonsqueezy\.com|\b(createCheckout|lemonSqueezySetup|getAuthenticatedUser|listOrders|getOrder|listVariants|listProducts)\s*\(/ },
  { id: "sdk", label: "SDK package", work: 8, why: "A Lemon Squeezy library is a direct dependency.",
    test: /["'](@lemonsqueezy\/[\w.-]+|lemonsqueezy\.ts|@lmsqueezy\/[\w.-]+|lemonsqueezy\/laravel|lmsqueezy\/laravel)["'\/]|NdoleStudio\/lemonsqueezy-go/ },
  { id: "overlay", label: "Checkout overlay", work: 6, why: "The embedded checkout script has no direct replacement on Stripe Managed Payments.",
    test: /(app|assets)\.lemonsqueezy\.com\/(js\/)?lemon\.js|lemonsqueezy-button|createLemonSqueezy|LemonSqueezy\.(Url|Setup)/ },
  { id: "link", label: "Checkout link", work: 4, why: "Buy buttons point at a page that will stop taking payments.",
    test: /[\w-]+\.lemonsqueezy\.com\/(checkout|buy|billing)|lemonsqueezy\.com\/checkout\/buy/ },
  { id: "config", label: "Settings", work: 3, why: "Environment settings name Lemon Squeezy.",
    test: /LEMON_?SQUEEZY_[A-Z_]+/ },
];

// Quick pre-check so most files are skipped without running every pattern.
export const ANY_MENTION = /lemon[\s_-]?squeezy|lmsqueezy/i;

// Other payment providers. Shows a possible move already under way.
export const OTHER_PROVIDERS: Record<string, RegExp> = {
  "Stripe": /["'](stripe|@stripe\/[\w-]+)["']\s*[:\]]|from ["']stripe["']|import stripe\b|stripe\/stripe-php|STRIPE_SECRET_KEY/,
  "Paddle": /["']@paddle\/[\w-]+["']|PADDLE_(API|WEBHOOK|VENDOR|CLIENT)|api\.paddle\.com/,
  "Polar": /["']@polar-sh\/[\w-]+["']|POLAR_(ACCESS|WEBHOOK|SECRET|ORGANIZATION)|api\.polar\.sh/,
  "Creem": /["'](@?creem[\w\/-]*)["']\s*:|CREEM_(API|WEBHOOK)|api\.creem\.io/,
  "Dodo Payments": /["'](@dodopayments\/[\w-]+|dodopayments)["']|DODO_(PAYMENTS|API|WEBHOOK)|dodopayments\.com/,
  "Freemius": /["']@freemius\/[\w-]+["']|FREEMIUS_|api\.freemius\.com/,
  "Gumroad": /api\.gumroad\.com|GUMROAD_/,
};
