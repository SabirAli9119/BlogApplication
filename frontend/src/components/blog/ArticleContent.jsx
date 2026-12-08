import { useMemo } from "react";
import DOMPurify from "dompurify";

DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  if (node.tagName === "A" && node.getAttribute("href")) {
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noopener noreferrer nofollow");
  }
});

export default function ArticleContent({ html }) {
  const clean = useMemo(
    () =>
      DOMPurify.sanitize(html || "", {
        USE_PROFILES: { html: true },
      }),
    [html]
  );

  return (
    <div className="article-content-enter relative">
      <div
        className="
          prose max-w-none
          prose-stone dark:prose-invert

          /* ------- Base sizing: fluid, mobile-first ------- */
          prose-sm sm:prose-base lg:prose-lg

          /* ------- Headings ------- */
          prose-headings:font-serif
          prose-headings:font-bold
          prose-headings:tracking-tight
          prose-headings:text-stone-900 dark:prose-headings:text-stone-50

          prose-h1:mb-6 prose-h1:text-3xl sm:prose-h1:text-4xl
          prose-h2:mt-10 sm:prose-h2:mt-12
          prose-h2:border-b prose-h2:border-stone-200 dark:prose-h2:border-stone-800
          prose-h2:pb-3 prose-h2:text-2xl sm:prose-h2:text-3xl
          prose-h3:mt-8 prose-h3:text-xl sm:prose-h3:text-2xl

          /* ------- Body ------- */
          prose-p:leading-7 sm:prose-p:leading-8
          prose-p:text-stone-700 dark:prose-p:text-stone-300

          /* ------- Links ------- */
          prose-a:font-medium
          prose-a:text-emerald-700 dark:prose-a:text-emerald-400
          prose-a:decoration-emerald-300 dark:prose-a:decoration-emerald-500/40
          prose-a:underline-offset-4
          hover:prose-a:decoration-emerald-600 dark:hover:prose-a:decoration-emerald-400

          /* ------- Emphasis ------- */
          prose-strong:text-stone-900 dark:prose-strong:text-stone-50
          prose-em:text-stone-800 dark:prose-em:text-stone-200

          /* ------- Blockquotes ------- */
          prose-blockquote:border-l-4
          prose-blockquote:border-emerald-500 dark:prose-blockquote:border-emerald-400
          prose-blockquote:rounded-r-xl
          prose-blockquote:bg-emerald-50/70 dark:prose-blockquote:bg-emerald-500/5
          prose-blockquote:px-5 prose-blockquote:py-2
          prose-blockquote:font-serif
          prose-blockquote:not-italic
          prose-blockquote:text-stone-700 dark:prose-blockquote:text-stone-300

          /* ------- Media ------- */
          prose-img:my-8 prose-img:rounded-2xl
          prose-img:shadow-lg prose-img:transition-shadow
          prose-img:duration-500
          hover:prose-img:shadow-xl

          /* ------- Dividers ------- */
          prose-hr:border-stone-200 dark:prose-hr:border-stone-800

          /* ------- Lists ------- */
          prose-li:marker:text-emerald-600 dark:prose-li:marker:text-emerald-400
          prose-ul:my-6 prose-ol:my-6

          /* ------- Tables ------- */
          prose-table:overflow-hidden
          prose-th:bg-stone-100 dark:prose-th:bg-stone-800
          prose-th:px-4 prose-th:py-3
          prose-td:px-4 prose-td:py-3

          /* ------- Code ------- */
          prose-pre:rounded-2xl
          prose-pre:border prose-pre:border-stone-800 dark:prose-pre:border-stone-700
          prose-pre:bg-stone-950

          prose-code:rounded-md
          prose-code:bg-stone-100 dark:prose-code:bg-stone-800
          prose-code:px-1.5 prose-code:py-0.5
          prose-code:text-emerald-800 dark:prose-code:text-emerald-300
          prose-code:font-normal
          prose-code:before:content-none
          prose-code:after:content-none

          /* Inline code inside a pre should not get the chip background */
          [&_pre_code]:bg-transparent
          [&_pre_code]:p-0
          [&_pre_code]:text-inherit

          /* ------- Figures ------- */
          prose-figure:my-8
          prose-figcaption:text-center
          prose-figcaption:text-sm
          prose-figcaption:text-stone-500 dark:prose-figcaption:text-stone-400
        "
        dangerouslySetInnerHTML={{ __html: clean }}
      />

      <style>{`
        .article-content-enter {
          animation: articleFadeIn 700ms ease-out both;
        }

        .article-content-enter img {
          animation: articleImageIn 800ms ease-out both;
        }

        .article-content-enter h2,
        .article-content-enter h3 {
          scroll-margin-top: 100px;
        }

        @keyframes articleFadeIn {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes articleImageIn {
          from {
            opacity: 0.65;
            transform: scale(0.985);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .article-content-enter,
          .article-content-enter img {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}