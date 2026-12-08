import { Link, useLocation, useParams } from "react-router-dom";
import { FileQuestion } from "lucide-react";

import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { emptyInitial, initialFromStory } from "@/lib/draft";
import { useStory } from "@/queries/writing";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Skeleton from "@/components/ui/Skeleton";
import ErrorState from "@/components/feedback/ErrorState";
import StoryEditor from "@/components/editor/StoryEditor";

function LoadingEditor() {
  return (
    <div
      className="mx-auto max-w-6xl space-y-4 px-4 py-10"
      aria-busy="true"
      aria-label="Loading editor"
    >
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );
}

function LoadedEditor({ id }) {
  const story = useStory(id);

  if (story.isLoading) return <LoadingEditor />;

  if (story.isError) {
    const { status, message } = story.error;

    if (status === 404 || status === 403) {
      return (
        <div className="mx-auto max-w-xl px-4 py-16">
          <EmptyState
            icon={FileQuestion}
            title="We can't open this story"
            message="It may have been deleted, or it belongs to someone else."
            action={
              <Button as={Link} to="/dashboard/articles">
                Go to My articles
              </Button>
            }
          />
        </div>
      );
    }

    return <ErrorState message={message} onRetry={story.refetch} />;
  }

  return <StoryEditor initial={initialFromStory(story.data)} />;
}

export default function Write() {
  const { id } = useParams();
  const location = useLocation();

  useDocumentTitle("Write");

  return (
    <div className="min-h-screen w-full bg-white text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      {!id ? (
        <StoryEditor key={location.key} initial={emptyInitial()} />
      ) : (
        <LoadedEditor key={`${id}:${location.key}`} id={id} />
      )}
    </div>
  );
}