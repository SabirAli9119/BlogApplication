import { useSearchParams } from "react-router-dom";

// The current page lives in the address (?page=2), so back, forward and bookmarks all work
export function usePageParam() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const setPage = (number) => {
    const next = new URLSearchParams(searchParams);
    if (number > 1) next.set("page", String(number));
    else next.delete("page");
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return [page, setPage];
}