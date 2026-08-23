import { useEffect } from "react";

type StructuredData = Record<string, unknown> | Array<Record<string, unknown>>;

export type SeoProps = {
  title: string;
  description: string;
  path: string;
  image?: string;
  keywords?: string;
  noIndex?: boolean;
  structuredData?: StructuredData;
};

const SITE_URL =
  import.meta.env.VITE_SITE_URL?.trim() || window.location.origin;
const DEFAULT_IMAGE = new URL("/icon-512.png", SITE_URL).toString();

function upsertMeta(selector: string, attr: "content" | "href", value: string) {
  let element = document.head.querySelector(selector) as
    | HTMLMetaElement
    | HTMLLinkElement
    | null;
  if (!element) {
    element = selector.startsWith("link")
      ? document.createElement("link")
      : document.createElement("meta");
    const match = selector.match(/\[(name|property|rel)=\"([^\"]+)\"\]/);
    if (match) {
      element.setAttribute(match[1], match[2]);
    }
    document.head.appendChild(element);
  }
  element.setAttribute(attr, value);
}

export function Seo({
  title,
  description,
  path,
  image = DEFAULT_IMAGE,
  keywords,
  noIndex = false,
  structuredData,
}: SeoProps) {
  useEffect(() => {
    const canonicalUrl = new URL(path, SITE_URL).toString();
    const robotsValue = noIndex
      ? "noindex, nofollow"
      : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

    document.title = title;
    upsertMeta('meta[name="description"]', "content", description);
    upsertMeta('meta[name="robots"]', "content", robotsValue);
    upsertMeta('meta[property="og:title"]', "content", title);
    upsertMeta('meta[property="og:description"]', "content", description);
    upsertMeta('meta[property="og:url"]', "content", canonicalUrl);
    upsertMeta('meta[property="og:image"]', "content", image);
    upsertMeta('meta[property="og:site_name"]', "content", "Money Manager");
    upsertMeta('meta[property="og:type"]', "content", "website");
    upsertMeta('meta[name="twitter:card"]', "content", "summary_large_image");
    upsertMeta('meta[name="twitter:title"]', "content", title);
    upsertMeta('meta[name="twitter:description"]', "content", description);
    upsertMeta('meta[name="twitter:image"]', "content", image);
    upsertMeta('link[rel="canonical"]', "href", canonicalUrl);

    if (keywords) {
      upsertMeta('meta[name="keywords"]', "content", keywords);
    }

    let script = document.getElementById("seo-structured-data");
    if (script) {
      script.remove();
    }

    if (structuredData) {
      const nextScript = document.createElement("script");
      nextScript.id = "seo-structured-data";
      nextScript.type = "application/ld+json";
      nextScript.textContent = JSON.stringify(structuredData);
      document.head.appendChild(nextScript);
    }
  }, [description, image, keywords, noIndex, path, structuredData, title]);

  return null;
}
