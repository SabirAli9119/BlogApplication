import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Flame, Sparkles, Compass, TrendingUp, Users, PenLine } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import {
  useBlogList,
  useFeatured,
  usePopularCategories,
  useRecommended,
  useTrending,
} from "@/queries/blogs";
import { APP_NAME } from "@/config/app";

import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Skeleton from "@/components/ui/Skeleton";
import Avatar from "@/components/ui/Avatar";
import { displayName } from "@/lib/user";

import BlogCard, {
  BlogCardSkeleton,
  BlogRowSkeleton,
} from "@/components/blog/BlogCard";
import CategoryChips from "@/components/blog/CategoryChips";
import TrendingList from "@/components/blog/TrendingList";
import { cx } from "@/lib/utils";

/* -------------------------------- Content -------------------------------- */

// Shortened list for a punchier effect
const HERO_LINES = [
  { headline: "Stories worth reading,", subline: "ideas worth sharing." },
  { headline: "Where writers gather,", subline: "where readers belong." },
  { headline: "Create with courage,", subline: "share with heart." },
  { headline: "Write what you know,", subline: "discover what you don't." },
  { headline: "Find your words,", subline: "find your people." },
  { headline: "Words worth keeping,", subline: "voices worth hearing." },
  { headline: "Craft the moment,", subline: "share the meaning." },
  { headline: "Think deeply,", subline: "write freely." },
];

const TAGLINE_LINES = [
  "Free to join · No credit card required",
  "Publish in minutes · Edit forever",
  "Free forever · No hidden fees",
  "Sign up in seconds · Start writing today",
];

/* -------------------------- Typewriter hook ------------------------------- */

function useTypewriter(
  phrases,
  {
    typeSpeed = 28,
    deleteSpeed = 14,
    holdTime = 1400,
    pauseBetween = 300,
    startDelay = 200,
  } = {}
) {
  const [index, setIndex] = useState(0);
  const [text, setText] = useState("");
  const [phase, setPhase] = useState("idle");
  const timeout = useRef(null);

  useEffect(() => {
    if (phase !== "idle") return;
    timeout.current = setTimeout(() => setPhase("typing"), startDelay);
    return () => clearTimeout(timeout.current);
  }, [phase, startDelay]);

  useEffect(() => {
    if (phase === "idle") return;

    const full = phrases[index % phrases.length];

    if (phase === "typing") {
      if (text.length < full.length) {
        timeout.current = setTimeout(() => {
          setText(full.slice(0, text.length + 1));
        }, typeSpeed);
      } else {
        timeout.current = setTimeout(() => setPhase("holding"), holdTime);
      }
    } else if (phase === "holding") {
      timeout.current = setTimeout(() => setPhase("deleting"), 120);
    } else if (phase === "deleting") {
      if (text.length > 0) {
        timeout.current = setTimeout(() => {
          setText(full.slice(0, Math.max(0, text.length - 3)));
        }, deleteSpeed);
      } else {
        timeout.current = setTimeout(() => {
          setIndex((i) => (i + 1) % phrases.length);
          setPhase("typing");
        }, pauseBetween);
      }
    }

    return () => clearTimeout(timeout.current);
  }, [text, phase, index, phrases, typeSpeed, deleteSpeed, holdTime, pauseBetween]);

  return {
    text,
    isTyping: phase === "typing",
    isDeleting: phase === "deleting",
    index: index % phrases.length,
    total: phrases.length,
  };
}

/* ----------------------------- Blinking caret ----------------------------- */

function Caret({ visible = true }) {
  if (!visible) return null;
  return (
    <span
      aria-hidden="true"
      className="ml-1 inline-block h-[0.8em] w-[3px] translate-y-[0.05em] animate-pulse rounded-sm bg-emerald-500 align-middle dark:bg-emerald-400"
    />
  );
}

/* --------------------------- Scroll reveal hook --------------------------- */

function useScrollReveal({
  threshold = 0.15,
  rootMargin = "0px 0px -80px 0px",
  once = true,
} = {}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setVisible(false);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, rootMargin, once]);

  return [ref, visible];
}

function Reveal({ as: Tag = "div", className, delay = 0, children, ...rest }) {
  const [ref, visible] = useScrollReveal();

  return (
    <Tag
      ref={ref}
      className={cx(
        "transition-[opacity,transform] duration-500 ease-out will-change-transform",
        visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
        "motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none",
        className
      )}
      style={{ transitionDelay: `${delay}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/* ----------------------------- Section header ----------------------------- */

function SectionHeader({ id, title, icon: Icon, to, linkLabel }) {
  return (
    <div className="mb-5 flex min-w-0 items-end justify-between gap-3 sm:mb-6">
      <div className="flex min-w-0 items-center gap-2">
        {Icon && (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <Icon className="size-3.5" aria-hidden="true" />
          </span>
        )}
        <h2
          id={id}
          className="min-w-0 truncate font-serif text-xl font-bold tracking-tight text-stone-900 dark:text-stone-50 sm:text-2xl"
        >
          {title}
        </h2>
      </div>

      {to && (
        <Link
          to={to}
          className={cx(
            "group flex shrink-0 items-center gap-1 rounded-md text-xs font-semibold text-emerald-700",
            "underline-offset-4 transition-colors hover:text-emerald-900 hover:underline",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
            "dark:text-emerald-400 dark:hover:text-emerald-300 dark:focus-visible:ring-offset-stone-950",
            "sm:text-sm motion-reduce:transition-none"
          )}
        >
          {linkLabel}
          <ArrowRight
            className="size-3 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
            aria-hidden="true"
          />
        </Link>
      )}
    </div>
  );
}

/* ----------------------------- Section error ------------------------------ */

function SectionError({ error, onRetry, label = "this section" }) {
  return (
    <Alert tone="error">
      <div className="flex flex-wrap items-center gap-2">
        <span>{error?.message || `We couldn't load ${label}.`}</span>
        <button
          type="button"
          onClick={() => onRetry()}
          className={cx(
            "rounded-md px-2 py-0.5 font-semibold text-emerald-700",
            "underline decoration-emerald-700/30 underline-offset-2",
            "transition-colors hover:bg-emerald-50 hover:no-underline",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
            "dark:text-emerald-400 dark:decoration-emerald-400/30",
            "dark:hover:bg-emerald-500/10 dark:focus-visible:ring-offset-stone-900",
            "motion-reduce:transition-none"
          )}
        >
          Try again
        </button>
      </div>
    </Alert>
  );
}

/* ---------------------------------- Hero ---------------------------------- */

function Hero({ trending, authors }) {
  const headline1 = useTypewriter(HERO_LINES.map((l) => l.headline), {
    typeSpeed: 40,
    deleteSpeed: 20,
    holdTime: 2000,
  });

  const headline2 = useTypewriter(HERO_LINES.map((l) => l.subline), {
    typeSpeed: 40,
    deleteSpeed: 20,
    holdTime: 2000,
  });

  const tagline = useTypewriter(TAGLINE_LINES, {
    typeSpeed: 30,
    deleteSpeed: 15,
    holdTime: 2500,
    startDelay: 800,
  });

  const topTrending = trending?.data?.[0];
  const topAuthor = authors?.data?.[0];

  return (
    <section className="relative isolate overflow-hidden border-b border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-950">
      {/* Ambient blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-32 -top-32 size-[500px] animate-blob rounded-full bg-emerald-200/30 blur-3xl dark:bg-emerald-500/10" />
        <div className="absolute -right-40 top-20 size-[600px] animate-blob-slow rounded-full bg-teal-200/25 blur-3xl dark:bg-teal-500/10" />
      </div>

      {/* Split Layout Container */}
      <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-8 lg:px-8 lg:py-24">
        
        {/* LEFT: Typewriter Text & CTA */}
        <div className="text-center lg:text-left">
          <span
            className={cx(
              "inline-flex animate-fade-in items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider",
              "border border-emerald-200 bg-emerald-50/80 text-emerald-700 shadow-sm backdrop-blur",
              "dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
              "sm:text-xs"
            )}
          >
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            Now open · {APP_NAME}
          </span>

          <h1
            className="mt-6 font-serif text-4xl font-extrabold leading-[1.15] tracking-tight text-stone-950 sm:text-5xl lg:text-6xl dark:text-white"
            aria-label="Stories worth reading, ideas worth sharing."
          >
            <span className="block min-h-[1.15em]">
              {headline1.text}
              <Caret visible={headline1.isTyping || headline1.isDeleting} />
            </span>
            <span className="mt-2 block min-h-[1.15em] bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 bg-clip-text text-transparent dark:from-emerald-400 dark:via-teal-400 dark:to-emerald-300">
              {headline2.text}
              <Caret visible={headline2.isTyping || headline2.isDeleting} />
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-lg text-base leading-7 text-stone-600 sm:text-lg sm:leading-8 lg:mx-0 dark:text-stone-300">
            A place to write, read, and connect with people who care about what
            you have to say.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
            <Button as={Link} to="/register" size="lg" className="w-full sm:w-auto">
              Start writing
            </Button>

            <Button as={Link} to="/search" size="lg" variant="secondary" className="w-full sm:w-auto">
              <span className="inline-flex items-center gap-1.5">
                <Compass className="size-4" aria-hidden="true" />
                Explore stories
              </span>
            </Button>
          </div>

          <p className="mt-6 min-h-[1.2em] text-xs font-medium text-stone-500 dark:text-stone-400">
            {tagline.text}
            <Caret visible={tagline.isTyping || tagline.isDeleting} />
          </p>
        </div>

        {/* RIGHT: Live Activity Widget (Desktop only) */}
        <div className="relative mx-auto hidden w-full max-w-md lg:block">
          {/* Decorative background glow */}
          <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-emerald-500/10 via-transparent to-teal-500/10 blur-2xl" />

          <div className="relative rounded-3xl border border-stone-200/80 bg-white/60 p-6 shadow-2xl shadow-stone-200/50 backdrop-blur-xl dark:border-stone-800/80 dark:bg-stone-900/60 dark:shadow-black/50">
            
            {/* Top: Trending Story */}
            <div className="mb-6">
              <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="size-4" /> Trending right now
              </div>
              {topTrending ? (
                <Link to={`/blog/${topTrending.slug}`} className="group block">
                  <h3 className="font-serif text-xl font-bold text-stone-900 transition-colors group-hover:text-emerald-700 dark:text-stone-50 dark:group-hover:text-emerald-400">
                    {topTrending.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm text-stone-600 dark:text-stone-400">
                    {topTrending.description || "Read this trending story now."}
                  </p>
                </Link>
              ) : (
                <div className="space-y-2">
                   <Skeleton className="h-6 w-3/4" />
                   <Skeleton className="h-4 w-full" />
                </div>
              )}
            </div>

            <div className="h-px w-full bg-stone-200 dark:bg-stone-800" />

            {/* Bottom: Top Author */}
            <div className="mt-6 flex items-center justify-between">
              <div>
                <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                  <Users className="size-4" /> Author of the week
                </div>
                {topAuthor ? (
                  <div className="flex items-center gap-3">
                    <Avatar user={topAuthor} size="md" />
                    <div>
                      <p className="font-bold text-stone-900 dark:text-stone-50">
                        {displayName(topAuthor)}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        {topAuthor.headline || "Writer"}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-10 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Join CTA inside widget */}
            <div className="mt-8 rounded-xl bg-emerald-50 p-4 text-center dark:bg-emerald-500/10">
              <p className="text-sm font-medium text-emerald-900 dark:text-emerald-200">
                Join thousands of readers and writers today.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------- Welcome --------------------------------- */

function Welcome({ user }) {
  return (
    <section
      className={cx(
        "border-b",
        "border-stone-200 bg-gradient-to-br from-white via-emerald-50/40 to-stone-50",
        "dark:border-stone-800 dark:from-stone-950 dark:via-emerald-950/20 dark:to-stone-900"
      )}
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-8 sm:px-6 sm:py-10 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="min-w-0 animate-fade-in">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Your workspace
          </p>
          <h1 className="mt-1 break-words font-serif text-2xl font-bold tracking-tight text-stone-950 sm:text-3xl md:text-4xl dark:text-white">
            Welcome back{user.firstName ? `, ${user.firstName}` : ""}.
          </h1>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
            What will you share today?
          </p>
        </div>

        <div className="flex w-full animate-fade-in flex-col gap-2 sm:w-auto sm:flex-row">
          <Button as={Link} to="/write" className="w-full justify-center sm:w-auto">
            Write a story
          </Button>
          <Button as={Link} to="/dashboard" variant="secondary" className="w-full justify-center sm:w-auto">
            Your dashboard
          </Button>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------- Stagger --------------------------------- */

function Stagger({ as: Tag = "div", className, children, step = 60 }) {
  return (
    <Tag className={className}>
      {Array.isArray(children)
        ? children.map((child, index) =>
            child ? (
              <div
                key={child.key ?? index}
                className="min-w-0 animate-fade-in motion-reduce:animate-none motion-reduce:opacity-100"
                style={{ animationDelay: `${index * step}ms` }}
              >
                {child}
              </div>
            ) : null
          )
        : children}
    </Tag>
  );
}

/* ---------------------------- Featured skeleton --------------------------- */

function FeaturedSkeleton() {
  return (
    <section aria-label="Featured stories loading" aria-busy="true">
      <Skeleton className="h-7 w-36 sm:h-8 sm:w-44" />
      <Skeleton className="mt-4 h-56 w-full rounded-2xl sm:h-72 lg:h-80" />
      <div className="mt-5 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((n) => (
          <BlogCardSkeleton key={n} />
        ))}
      </div>
    </section>
  );
}

function RowListSkeleton({ count = 3, label = "stories" }) {
  return (
    <div className="space-y-4" aria-label={`${label} loading`} aria-busy="true">
      {Array.from({ length: count }, (_, n) => (
        <BlogRowSkeleton key={n} />
      ))}
    </div>
  );
}

/* -------------------------------- Home page ------------------------------- */

export default function Home() {
  useDocumentTitle();
  const { user } = useAuth();

  const topics = usePopularCategories();
  const featured = useFeatured(4);
  const trending = useTrending(5);
  const latest = useBlogList({ limit: 8 });
  const recommended = useRecommended(4, Boolean(user));

  const featuredPosts = featured.data ?? [];
  const latestPosts = latest.data?.items ?? [];
  const recommendedPosts = recommended.data ?? [];
  const trendingPosts = trending.data ?? [];
  const topicList = topics.data?.slice(0, 10) ?? [];

  return (
    <>
      {user ? (
        <Welcome user={user} />
      ) : (
        <Hero trending={trending} authors={featured} /> // Passing trending & featured data for the right widget
      )}

      <main className="mx-auto w-full max-w-7xl min-w-0 px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        <div className="space-y-12 sm:space-y-16 lg:space-y-20">
          {topicList.length > 0 && (
            <Reveal as="section" aria-label="Popular topics" className="min-w-0">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                <Sparkles className="size-3" aria-hidden="true" />
                Explore by topic
              </div>
              <CategoryChips
                categories={topicList}
                getHref={(category) =>
                  `/search?category=${encodeURIComponent(category.slug ?? "")}`
                }
                label="Popular topics"
              />
            </Reveal>
          )}

          {featured.isLoading && <FeaturedSkeleton />}
          {featured.isError && (
            <SectionError
              error={featured.error}
              onRetry={featured.refetch}
              label="featured stories"
            />
          )}

          {featuredPosts.length > 0 && (
            <Reveal
              as="section"
              aria-labelledby="featured-heading"
              className="min-w-0"
              delay={80}
            >
              <SectionHeader
                id="featured-heading"
                title="Featured this week"
                icon={Sparkles}
                to="/search"
                linkLabel="See all"
              />
              <div className="min-w-0 animate-slide-up motion-reduce:animate-none">
                <BlogCard blog={featuredPosts[0]} variant="featured" />
              </div>
              {featuredPosts.length > 1 && (
                <Stagger
                  className="mt-5 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6"
                  step={80}
                >
                  {featuredPosts.slice(1, 4).map((blog) => (
                    <BlogCard key={blog.id} blog={blog} />
                  ))}
                </Stagger>
              )}
            </Reveal>
          )}

          <div className="grid min-w-0 grid-cols-1 items-start gap-10 lg:grid-cols-3 lg:gap-10 xl:gap-12">
            <div className="min-w-0 space-y-12 sm:space-y-14 lg:col-span-2">
              {user && recommended.isLoading && (
                <section aria-label="Recommended stories loading" aria-busy="true">
                  <Skeleton className="h-7 w-52" />
                  <div className="mt-4">
                    <RowListSkeleton count={3} label="recommended stories" />
                  </div>
                </section>
              )}
              {user && recommended.isError && (
                <SectionError
                  error={recommended.error}
                  onRetry={recommended.refetch}
                  label="recommendations"
                />
              )}
              {user && recommendedPosts.length > 0 && (
                <Reveal as="section" aria-labelledby="recommended-heading" className="min-w-0">
                  <SectionHeader id="recommended-heading" title="Recommended for you" icon={Flame} />
                  <Stagger className="min-w-0 space-y-3 sm:space-y-4" step={60}>
                    {recommendedPosts.map((blog) => (
                      <BlogCard key={blog.id} blog={blog} variant="row" />
                    ))}
                  </Stagger>
                </Reveal>
              )}

              <Reveal as="section" aria-labelledby="latest-heading" className="min-w-0">
                <SectionHeader id="latest-heading" title="Latest stories" to="/search" linkLabel="Browse all" />
                {latest.isLoading && <RowListSkeleton count={4} label="latest stories" />}
                {latest.isError && (
                  <SectionError error={latest.error} onRetry={latest.refetch} label="latest stories" />
                )}
                {latest.isSuccess && latestPosts.length === 0 && (
                  <EmptyState
                    icon={Compass}
                    title="No stories yet"
                    message="Be the first to publish something."
                    action={
                      <Button as={Link} to="/write">
                        Write a story
                      </Button>
                    }
                  />
                )}
                {latestPosts.length > 0 && (
                  <Stagger className="min-w-0 space-y-3 sm:space-y-4" step={50}>
                    {latestPosts.map((blog) => (
                      <BlogCard key={blog.id} blog={blog} variant="row" />
                    ))}
                  </Stagger>
                )}
              </Reveal>
            </div>

            <Reveal
              as="aside"
              aria-labelledby="trending-heading"
              className="min-w-0 w-full lg:sticky lg:top-24 lg:self-start"
              delay={100}
            >
              <div
                className={cx(
                  "relative overflow-hidden rounded-2xl border p-4 shadow-sm sm:p-6",
                  "border-stone-200 bg-gradient-to-br from-white to-stone-50/50",
                  "dark:border-stone-800 dark:from-stone-900 dark:to-stone-900/50"
                )}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-16 size-40 rounded-full bg-amber-100/60 blur-3xl dark:bg-amber-500/10"
                />
                <div className="relative">
                  <SectionHeader id="trending-heading" title="Trending now" icon={Flame} />
                  <p className="-mt-2 mb-5 text-xs text-stone-500 dark:text-stone-400">
                    Stories people are reading right now
                  </p>
                  {trending.isLoading && (
                    <div className="space-y-5" aria-label="Trending stories loading" aria-busy="true">
                      {[0, 1, 2].map((n) => (
                        <Skeleton key={n} className="h-16 w-full rounded-xl" />
                      ))}
                    </div>
                  )}
                  {trending.isError && (
                    <SectionError error={trending.error} onRetry={trending.refetch} label="trending stories" />
                  )}
                  {trendingPosts.length > 0 && <TrendingList blogs={trendingPosts} />}
                  {trending.isSuccess && trendingPosts.length === 0 && (
                    <p className="rounded-xl bg-stone-50 px-4 py-6 text-center text-sm text-stone-500 dark:bg-stone-800 dark:text-stone-400">
                      Nothing is trending yet.
                    </p>
                  )}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </main>
    </>
  );
}