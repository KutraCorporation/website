import type {Metadata} from "next";
import Hero from "@/components/Hero";
import {getTranslations} from "next-intl/server";
import EcosystemSection from "@/components/EcosystemSection";
import CommunitySection from "@/components/CommunitySection";
import {baseUrl, generateSiteMetadata, getLangBaseUrl, getLocalizedUrl, products, safeJsonLd, teams} from "@/lib/utils";
import {i18n} from "@/i18n/i18n";

const combinedSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${baseUrl}/#organization`,
      "name": "Apeiron",
      "url": baseUrl,
      "logo": {
        "@type": "ImageObject",
        "@id": `${baseUrl}/#logo`,
        "url": `${baseUrl}/img/logo.webp`,
      },
      "description": "A technology ecosystem focused on building useful software and open technologies for human progress."
    },
    {
      "@type": "WebSite",
      "@id": `${baseUrl}/#website`,
      "url": baseUrl,
      "name": "Apeiron",
      "publisher": {"@id": `${baseUrl}/#organization`}
    }
  ]
};

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'hero'});
  const pageUrl = getLangBaseUrl(locale);

  const languages = Object.fromEntries(
    i18n.locales.map((lang) => [lang, getLocalizedUrl(lang, "")])
  );

  const baseMetadata = generateSiteMetadata({
    title: `${t("tagline")} - Apeiron`,
    description: t('metaDescription'),
    url: pageUrl,
    locale,
    images: [{url: `${baseUrl}img/hero-bg.png`, width: 1200, height: 630, alt: 'Apeiron'}]
  });

  return {
    ...baseMetadata,
    alternates: {
      ...baseMetadata.alternates,
      languages: {
        'x-default': `${getLangBaseUrl('en')}`,
        ...languages
      },
    },
  };
}

export default function Home() {
  return (
    <>
      <script
        id="apeiron-graph-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{__html: safeJsonLd(combinedSchema)}}
      />
      <div className="flex flex-col min-h-screen bg-[#0a0a0a]">
        <section className="relative flex items-center justify-center pt-32 pb-0 overflow-hidden hero-mesh">
          <div className="container relative z-10 px-6 text-center">
            <Hero/>
          </div>
        </section>
        <EcosystemSection products={products.slice(0, 8)}/>
        <CommunitySection/>
      </div>
    </>
  );
}
