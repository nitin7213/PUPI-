/**
 * Policy pages. These are structured outlines, not policies: each section says
 * what the business needs to state there. Replace every `todo` with real,
 * reviewed text before launch. Nothing here is legal advice.
 */
export type PolicySection = { heading: string; todo: string };
export type Policy = { slug: string; title: string; summary: string; sections: PolicySection[] };

export const policies: Policy[] = [
  {
    slug: "privacy",
    title: "Privacy Policy",
    summary: "What personal information PUPI collects, why, and what choices you have.",
    sections: [
      { heading: "Who we are", todo: "Legal business name, registered address and a contact for privacy questions." },
      { heading: "What we collect", todo: "Order and contact details, payment data handled by Shopify and its payment providers, cookies and analytics data." },
      { heading: "How we use it", todo: "Fulfilling orders, customer support, legal obligations, and marketing only where you have consent." },
      { heading: "Who we share it with", todo: "Shopify, payment gateways, courier partners, analytics providers. Name each category." },
      { heading: "Cookies", todo: "The cookies the site uses: necessary ones for the cart, sign-in and remembering your cookie choice; analytics (Google Analytics) and social media (Instagram embeds) only if you allow them. How to change your choice: the Cookie settings link at the bottom of every page." },
      { heading: "How long we keep it", todo: "Retention periods for order records and marketing data." },
      { heading: "Your choices", todo: "How to access, correct or delete your data and withdraw consent, and the grievance officer's contact details as required under Indian law." },
    ],
  },
  {
    slug: "terms",
    title: "Terms and Conditions",
    summary: "The terms that apply when you use this site and buy from PUPI.",
    sections: [
      { heading: "About these terms", todo: "Who the agreement is between and which law and courts govern it." },
      { heading: "Orders and pricing", todo: "How orders are accepted, pricing and taxes (GST), and what happens with pricing errors." },
      { heading: "Product use", todo: "Intended use, directions and warnings exactly as on the pack. State that it is not a substitute for medical advice." },
      { heading: "Liability", todo: "Limits of liability, as reviewed by your legal adviser." },
      { heading: "Changes", todo: "How and when these terms can change." },
    ],
  },
  {
    slug: "shipping",
    title: "Shipping Policy",
    summary: "Where PUPI ships, how long it takes and what it costs.",
    sections: [
      { heading: "Where we ship", todo: "Serviceable regions and pin codes." },
      { heading: "Dispatch and delivery times", todo: "Order processing time and delivery estimates by region." },
      { heading: "Shipping charges", todo: "Rates, free-shipping threshold if any, and cash-on-delivery terms if offered." },
      { heading: "Tracking", todo: "How customers receive tracking details and who the courier partners are." },
      { heading: "Delays and lost parcels", todo: "What to do and how to reach support." },
    ],
  },
  {
    slug: "returns",
    title: "Returns and Refunds",
    summary: "When an order can be returned, replaced or refunded.",
    sections: [
      { heading: "What can be returned", todo: "Conditions for returns. Say clearly whether opened skincare items are eligible." },
      { heading: "Damaged or wrong items", todo: "How to report it, the time window, and the proof needed (for example, photos)." },
      { heading: "How refunds work", todo: "Refund method and timeline, for prepaid and cash-on-delivery orders." },
      { heading: "Cancellations", todo: "When and how an order can be cancelled before dispatch." },
    ],
  },
];

export const policyLinks = [
  ...policies.map((p) => ({ href: `/${p.slug}`, label: p.title })),
  { href: "/contact", label: "Contact" },
];
