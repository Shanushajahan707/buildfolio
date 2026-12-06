import { jsonLdString } from "@/lib/seo";

/**
 * Renders a JSON-LD script tag. `data` must already be validated,
 * server-side project data — never raw user HTML.
 */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLdString(data) }}
    />
  );
}
