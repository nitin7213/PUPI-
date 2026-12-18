import { loadProduct } from "@/lib/commerce";
import { site } from "@/site.config";
import { getSettings } from "@/lib/settings/server";
import { Hero } from "@/components/home/Hero";
import { Kit } from "@/components/home/Kit";
import { Creators } from "@/components/home/Creators";
import { Faq } from "@/components/home/Faq";

export default async function Home() {
  const settings = await getSettings();
  const { faqs, creators } = settings.content;
  const result = await loadProduct();
  const product = result.status === "ok" && !result.product.demo ? result.product : null;
  const offer = product?.variants[0];

  // Structured data for search engines. Product is included only with live Shopify data.
  const jsonLd: object[] = [
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs
        .filter((f) => !f.draft || site.launchReady)
        .map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];
  if (product && offer?.price) {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.title,
      description: product.description || site.description,
      brand: { "@type": "Brand", name: site.name },
      image: product.image?.url,
      offers: {
        "@type": "Offer",
        price: offer.price.amount,
        priceCurrency: offer.price.currencyCode,
        availability: offer.availableForSale ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        url: `${site.url}/#kit`,
      },
    });
  }

  return (
    <>
      <Hero />
      <Kit result={result} />
      <Creators creators={creators} />
      <Faq faqs={faqs} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
