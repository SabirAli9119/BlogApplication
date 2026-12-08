import { useState, useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { ArrowLeft, PenLine, Sparkles, TrendingUp, Users, Feather } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { APP_NAME } from "@/config/app";
import { cx } from "@/lib/utils";
import { api } from "@/lib/api";
import { useTrending } from "@/queries/blogs";
import { displayName } from "@/lib/user";
import Avatar from "@/components/ui/Avatar";
import Skeleton from "@/components/ui/Skeleton";

/* --------------------------------- Typewriter Hook -------------------------------- */
const PHRASES = [
  "favorite read.",
  "next big idea.",
  "daily inspiration.",
  "favorite author.",
  "creative spark.",
  "new perspective.",
  "morning coffee story.",
  "weekend adventure.",
  "hidden gem.",
  "thought-provoking piece.",
  "latest obsession.",
  "midnight thought.",
  "untold story.",
  "brilliant concept.",
  "favorite escape."
];

function useTypewriter(phrases, typeSpeed = 70, deleteSpeed = 40, pause = 2000) {
  const [text, setText] = useState("");
  const [index, setIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const currentPhrase = phrases[index % phrases.length];

    const timeout = setTimeout(() => {
      if (!isDeleting) {
        setText(currentPhrase.substring(0, text.length + 1));
        if (text === currentPhrase) {
          setTimeout(() => setIsDeleting(true), pause);
        }
      } else {
        setText(currentPhrase.substring(0, text.length - 1));
        if (text === "") {
          setIsDeleting(false);
          setIndex((prev) => (prev + 1) % phrases.length);
        }
      }
    }, isDeleting ? deleteSpeed : typeSpeed);

    return () => clearTimeout(timeout);
  }, [text, isDeleting, index, phrases, typeSpeed, deleteSpeed, pause]);

  return text;
}

/* --------------------------------- Auth Layout -------------------------------- */

export default function AuthLayout() {
  const location = useLocation();
  const isRegister = location.pathname.includes("register");

  const typewriterText = useTypewriter(PHRASES);

  // Fetch real data
  const { data: trendingData, isLoading: loadingTrending } = useTrending(3, {
    enabled: isRegister,
  });

  const { data: authorsData, isLoading: loadingAuthors } = useQuery({
    queryKey: ["top-authors"],
    queryFn: () => api.get("/users/top-authors?limit=3").then((res) => res.data),
    enabled: isRegister,
    staleTime: 1000 * 60 * 5,
  });

  const trendingStories = trendingData ?? [];
  const topAuthors = authorsData ?? [];

  return (
    <div className="flex min-h-screen w-full bg-stone-50 dark:bg-stone-950">
      
      {/* LEFT PANEL: Dark Background, Text inherits white */}
      <div className="relative hidden w-1/2 flex-col overflow-y-auto bg-stone-900 p-12 lg:flex dark:bg-stone-950 dark:border-r dark:border-stone-800 text-white">
        
        {/* Ambient background */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 top-0 size-[500px] rounded-full bg-emerald-500/20 blur-[100px] dark:bg-emerald-500/10" />
          <div className="absolute -right-24 bottom-0 size-[500px] rounded-full bg-teal-500/20 blur-[100px] dark:bg-teal-500/10" />
        </div>

        <div className="relative z-10 flex h-full flex-col">
          
          {/* Top Brand */}
          <div className="mb-16">
            <Link to="/" className="inline-flex items-center gap-2.5 rounded-lg text-white group">
              <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-500 shadow-sm transition-transform duration-300 group-hover:scale-105 group-hover:rotate-6">
                <PenLine className="size-5" aria-hidden="true" />
              </span>
              <span className="font-serif text-3xl font-bold tracking-tight">
                {APP_NAME}
              </span>
            </Link>
          </div>

          <div className="w-full max-w-lg flex-1">
            {isRegister ? (
              <div className="animate-fade-in space-y-12">
                <div>
                  <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400 shadow-sm backdrop-blur-md">
                    <Users className="size-4" aria-hidden="true" />
                    Join our community
                  </div>
                  
                  <h1 className="font-serif text-[2.75rem] font-bold leading-[1.15] tracking-tight text-white xl:text-6xl">
                    Discover your next <br />
                    <span className="relative mt-2 inline-block min-h-[1.2em] text-emerald-400">
                      {typewriterText}
                      <span className="ml-1 inline-block h-[1em] w-[3px] translate-y-[0.15em] animate-pulse bg-emerald-400" />
                    </span>
                  </h1>
                  
                  <p className="mt-6 max-w-md text-lg leading-relaxed text-stone-400">
                    A community of readers and writers sharing ideas that matter. 
                    Start writing today and connect with thousands of passionate minds.
                  </p>
                </div>

                <div className="pt-4">
                  <h3 className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-stone-500">
                    <TrendingUp className="size-4 text-emerald-500" /> Trending this week
                  </h3>
                  {loadingTrending ? (
                    <div className="space-y-4">
                      <Skeleton className="h-8 w-full bg-stone-800/50" />
                      <Skeleton className="h-8 w-3/4 bg-stone-800/50" />
                      <Skeleton className="h-8 w-5/6 bg-stone-800/50" />
                    </div>
                  ) : trendingStories.length > 0 ? (
                    <ul className="space-y-4">
                      {trendingStories.map((blog, i) => (
                        <li key={blog.id} className="group flex items-start gap-4 text-stone-300">
                          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-stone-800 text-xs font-bold text-emerald-400 transition-colors group-hover:bg-emerald-500 group-hover:text-white">
                            {i + 1}
                          </span>
                          <Link 
                            to={`/blog/${blog.slug}`}
                            className="text-base font-medium leading-snug transition-colors group-hover:text-white line-clamp-1"
                          >
                            {blog.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-stone-500">No trending stories yet.</p>
                  )}
                </div>

                <div>
                  <h3 className="mb-5 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-stone-500">
                    <Sparkles className="size-4 text-emerald-500" /> Famous Authors
                  </h3>
                  {loadingAuthors ? (
                    <div className="flex gap-6">
                      <Skeleton className="size-12 rounded-full bg-stone-800/50" />
                      <Skeleton className="size-12 rounded-full bg-stone-800/50" />
                      <Skeleton className="size-12 rounded-full bg-stone-800/50" />
                    </div>
                  ) : topAuthors.length > 0 ? (
                    <div className="flex flex-wrap gap-8">
                      {topAuthors.map((author) => (
                        <div key={author.id} className="flex flex-col items-center text-center group cursor-pointer">
                          <div className="mb-3 rounded-full ring-2 ring-emerald-500/30 ring-offset-2 ring-offset-stone-900 transition-all duration-300 group-hover:ring-emerald-400 group-hover:scale-105">
                            <Avatar user={author} size="md" />
                          </div>
                          <p className="text-sm font-semibold text-white truncate max-w-[90px]">
                            {displayName(author)}
                          </p>
                          {author.headline && (
                            <p className="text-[11px] text-stone-500 truncate max-w-[90px] mt-0.5">
                              {author.headline}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-stone-500">No authors found.</p>
                  )}
                </div>
              </div>
            ) : (
              // LOGIN: Show simple, elegant text
              <div className="animate-fade-in mt-12">
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400 shadow-sm">
                  <Sparkles className="size-4" aria-hidden="true" />
                  Welcome back
                </div>
                
                <h1 className="font-serif text-5xl font-bold leading-[1.15] tracking-tight text-white xl:text-7xl">
                  Start your story<br />
                  <span className="relative mt-2 inline-block min-h-[1.2em] text-emerald-400">
                    {typewriterText}
                    <span className="ml-1 inline-block h-[1em] w-[3px] translate-y-[0.15em] animate-pulse bg-emerald-400" />
                  </span>
                </h1>
                
                <p className="mt-6 max-w-md text-lg leading-relaxed text-stone-400">
                  A place to write, read, and connect with people who care about what
                  you have to say. Pick up right where you left off.
                </p>
              </div>
            )}
          </div>

          <div className="mt-auto pt-10 text-sm text-stone-600 flex items-center gap-2">
            <Feather className="size-4" />
            © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: Light Background, Text inherits dark (or white in dark mode) */}
      <div className="relative flex w-full flex-col justify-center overflow-y-auto bg-stone-50 px-4 py-8 sm:px-8 lg:w-1/2 lg:px-16 xl:px-24 dark:bg-stone-950">
        
        {/* This wrapper forces the text color for all children (like your forms) */}
        <div className="mx-auto w-full max-w-md text-stone-900 dark:text-stone-100">
          
          <div className="mb-8 flex justify-center lg:hidden">
            <Link to="/" className="flex items-center gap-2 rounded-lg">
              <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <PenLine className="size-5" aria-hidden="true" />
              </span>
              <span className="font-serif text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-50">
                {APP_NAME}
              </span>
            </Link>
          </div>

          <main id="main" aria-label="Authentication">
            <Outlet />
          </main>

          <div className="mt-10 text-center">
            <Link
              to="/"
              className={cx(
                "inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100",
                "transition-colors motion-reduce:transition-none"
              )}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}