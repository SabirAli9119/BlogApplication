import { Link, useParams, useSearchParams } from "react-router-dom";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useFollowList } from "@/queries/users";
import Alert from "@/components/ui/Alert";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import Skeleton from "@/components/ui/Skeleton";
import UserRow from "@/components/user/UserRow";

// kind is "followers" or "following"
export default function FollowList({ kind }) {
  const { username } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const isFollowers = kind === "followers";
  const heading = isFollowers ? "Followers" : "Following";
  useDocumentTitle(`${heading} · @${username}`);

  const list = useFollowList(username, kind, page);
  const items = list.data?.items ?? [];
  const meta = list.data?.meta;

  const goToPage = (number) => {
    setSearchParams(number > 1 ? { page: String(number) } : {});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link to={`/u/${username}`} className="text-sm text-brand-700 hover:underline">
        ← @{username}
      </Link>
      <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight">{heading}</h1>

      <div className="mt-6">
        {list.isLoading && (
          <div className="space-y-4">
            {[0, 1, 2].map((n) => (
              <Skeleton key={n} className="h-14 w-full" />
            ))}
          </div>
        )}
        {list.isError && (
          <Alert tone="error">
            {list.error.message}{" "}
            <button type="button" onClick={() => list.refetch()} className="font-medium underline">Try again</button>
          </Alert>
        )}
        {list.isSuccess && items.length === 0 && (
          <EmptyState
            title={isFollowers ? "No followers yet" : "Not following anyone yet"}
            message={isFollowers ? "When people follow this author, they'll show up here." : "People this author follows will show up here."}
          />
        )}
        <ul className="divide-y">
          {items.map((person) => (
            <UserRow key={person.id ?? person.username} person={person} />
          ))}
        </ul>
      </div>

      {meta && <Pagination className="mt-8" page={meta.page} totalPages={meta.totalPages} onChange={goToPage} />}
    </div>
  );
}