import { breadcrumbListSchema, jsonLdGraph, organizationNode, softwareApplicationNode, softwareSourceCodeNode, webSiteSchema } from "@mdwrk/structured-data";
import { RELEASES } from "./releases";

const origin = "https://tigrbl.com";
const image = origin + "/assets/discovery-card.png";
const imageAlt = "Tigrbl — schema-first Python framework";

function tags(title: string, description: string, canonical: string, article: boolean) {
  return {
    description,
    "og:type": article ? "article" : "website",
    "og:site_name": "Tigrbl", "og:title": title, "og:description": description, "og:url": canonical,
    "og:image": image, "og:image:secure_url": image, "og:image:alt": imageAlt,
    "og:image:type": "image/png", "og:image:width": "1200", "og:image:height": "630",
    "twitter:card": "summary_large_image", "twitter:title": title, "twitter:description": description,
    "twitter:image": image, "twitter:image:alt": imageAlt,
  };
}

const titles = {
  "/contact": ["Contact Us — Tigrbl", "Send the Tigrbl team a message."],
  "/": ["Tigrbl — Schema-First ASGI Python Framework", "Define API operations once and project them across REST, JSON-RPC, SSE, and WebSocket."],
  "/how-it-works": ["Technical Architecture — Tigrbl", "Explore how Tigrbl authors, describes, plans, and executes API operations."],
  "/ecosystem": ["Package Ecosystem — Tigrbl", "Explore the framework layers, operation packs, engine plugins, and client tools."],
  "/releases": ["Release Registry & Changelogs — Tigrbl", "Track published framework releases, Python support, and changes."],
  "/examples": ["Interactive Python API Examples — Tigrbl", "Explore examples for health checks, CRUD tables, schema validation, and streaming."],
  "/get-started": ["Get Started & Installation — Tigrbl", "Install the Tigrbl framework and verify Python prerequisites."],
} as const;
export const routes = Object.keys(titles) as Array<keyof typeof titles>;

export function routeMetadata(path: string) {
  const route = routes.find((candidate) => candidate === path) || "/";
  const [title, description] = titles[route];
  const canonical = origin + route;
  const orgId = origin + "/#organization";
  const siteId = origin + "/#website";
  const nodes = [
    organizationNode({ id: orgId, name: "Tigrbl", url: origin + "/", sameAs: ["https://github.com/tigrbl"] }),
    webSiteSchema({ id: siteId, name: "Tigrbl", url: origin + "/" }),
    { "@type": route === "/contact" ? "ContactPage" : "WebPage", "@id": canonical + "#webpage", name: title, description, url: canonical, isPartOf: { "@id": siteId } },
  ];
  if (route === "/") {
    const release = RELEASES.find((item) => item.isRecommended) || RELEASES[0];
    nodes.push(
      { ...softwareApplicationNode({ id: origin + "/#software", name: "Tigrbl", description, url: canonical,
        applicationCategory: "DeveloperApplication", operatingSystem: "Cross-platform", softwareVersion: release.version,
        offers: { "@type": "Offer", price: 0, priceCurrency: "USD", url: release.pypiUrl } }),
        downloadUrl: release.pypiUrl, publisher: { "@id": orgId }, license: "https://www.apache.org/licenses/LICENSE-2.0" },
      softwareSourceCodeNode({ id: origin + "/#source", name: "Tigrbl source code",
        codeRepository: "https://github.com/tigrbl/tigrbl", programmingLanguage: "Python" }),
    );
  } else {
    nodes.push(breadcrumbListSchema({ id: canonical + "#breadcrumbs", items: [
      { label: "Home", href: origin + "/" }, { label: title.replace(/ — Tigrbl$/, ""), href: canonical },
    ] }));
  }
  const graph = JSON.stringify(jsonLdGraph(nodes)).replaceAll("<", "\\u003c");
  return { title, canonical, graph, tags: tags(title, description, canonical, false) };
}

export function updatePageHead(path: string) {
  const { title, canonical, tags, graph } = routeMetadata(path);
  document.title = title;
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.head.appendChild(document.createElement('link'));
    link.rel = 'canonical';
  }
  link.href = canonical;
  for (const [key, value] of Object.entries(tags)) {
    const attr = key.startsWith('og:') ? 'property' : 'name';
    let tag = document.querySelector<HTMLMetaElement>('meta[' + attr + '="' + key + '"]');
    if (!tag) {
      tag = document.head.appendChild(document.createElement('meta'));
      tag.setAttribute(attr, key);
    }
    tag.content = value;
  }
  document.getElementById('json-ld-schema')?.remove();
  let script = document.querySelector<HTMLScriptElement>('#page-structured-data');
  if (!script) {
    script = document.head.appendChild(document.createElement('script'));
    script.id = 'page-structured-data';
    script.type = 'application/ld+json';
  }
  script.textContent = graph;
}
