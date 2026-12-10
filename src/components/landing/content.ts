// The landing page's words, kept apart so they're unit-tested (lengths search engines show in full)
// and shared by the page, its metadata and the structured data.

export const SITE_NAME = "PG Manager";
/** The browser tab and search result title (under 60 characters). */
export const TITLE = "PG Manager: rooms, rent and meals for your PG";
/** The search result and link preview text (under 160 characters). */
export const DESCRIPTION =
  "Run your PG from your phone: rooms and beds, tenants who join by link, rent with receipts and reminders, and a daily meal count for the cook.";

/** Google Search Console's ownership check (the owner's property for the production site). Public by design. */
export const GOOGLE_SITE_VERIFICATION = "iS4OF4-2DT8drLIM-FZU8JA8b-ALGsTFZEbWyQEoj8Y";

export const FAQ: { question: string; answer: string }[] = [
  {
    question: "What does it cost?",
    answer: "Nothing. PG Manager is a personal project with no paid plans and no ads.",
  },
  {
    question: "Do tenants need to sign in?",
    answer:
      "No. You can add tenants yourself, with or without a Gmail. Tenants who join with your PG's Join link sign in with Google, and then see their own room, rent and receipts, and can skip meals themselves.",
  },
  {
    question: "Does it collect rent?",
    answer:
      "It keeps the record. Tenants pay you directly by UPI, cash or bank transfer, and the app shows your UPI QR code and makes a receipt for every payment. There's no payment gateway and no fee.",
  },
  {
    question: "What does the cook see?",
    answer:
      "A Kitchen link that opens without signing in and shows how many Veg and Non-Veg plates each meal needs, today and tomorrow. No names, phone numbers or money. You can replace the link at any time.",
  },
  {
    question: "When are meal counts final?",
    answer:
      "Each meal has a cut-off you choose: by default breakfast at 10 PM the night before, lunch at 9 AM and dinner at 4 PM. After the cut-off, that meal's count is final.",
  },
  {
    question: "Can I run more than one PG, or share the work?",
    answer: "Yes. One Google account can create several PGs, invite admins such as a manager or a partner, and hand over ownership.",
  },
  {
    question: "Can I use it like an app on my phone?",
    answer:
      "Yes, it's made for phones first. In Chrome choose Install app; in Safari choose Share, then Add to Home Screen. It opens full screen with its own icon. It needs an internet connection.",
  },
];

/** schema.org data for search engines: what the app is, and that it's free. */
export function structuredData(url: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    url: `${url}/`,
    description: DESCRIPTION,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Any (in a web browser)",
    inLanguage: "en-IN",
    offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
  };
}
