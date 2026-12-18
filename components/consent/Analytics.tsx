"use client";

import Script from "next/script";
import { useConsent } from "./useConsent";

/** Google Analytics, loaded only after the visitor allows analytics cookies. */
export function Analytics({ gaId }: { gaId: string }) {
  const { consent } = useConsent();
  if (!gaId || !/^G-[A-Z0-9]+$/i.test(gaId) || !consent?.analytics) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
      <Script id="ga4" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
      </Script>
    </>
  );
}
