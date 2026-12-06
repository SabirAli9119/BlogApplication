import { useMemo } from "react";
import DOMPurify from "dompurify";

// Links inside stories open in a new tab, safely
DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  if (node.tagName === "A" && node.getAttribute("href")) {
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noopener noreferrer nofollow");
  }
});

export default function ArticleContent({ html }) {
  const clean = useMemo(() => DOMPurify.sanitize(html || "", { USE_PROFILES: { html: true } }), [html]);
  return (
    <div
      className="prose prose-lg prose-zinc max-w-none prose-headings:font-serif prose-a:text-brand-700 prose-img:rounded-xl"
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}