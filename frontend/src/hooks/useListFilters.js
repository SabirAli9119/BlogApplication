import { useSearchParams } from "react-router-dom";

export function useListFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const get = (key) => searchParams.get(key) || "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  // set({ status: "banned" }); empty values remove the filter; any change except page goes back to page 1
  const set = (changes) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value === "" || value === null || value === undefined || value === false) next.delete(key);
      else next.set(key, String(value));
    }
    if (!("page" in changes)) next.delete("page");
    setSearchParams(next, { replace: true });
  };

  return { get, page, set };
}