import Button from "@/components/ui/Button";

export default function ErrorState({
  title = "Something went wrong",
  message = "We couldn't reach the server. Please check your connection and try again.",
  onRetry,
}) {
  return (
    <div role="alert" className="mx-auto flex min-h-[40vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <h2 className="font-serif text-2xl font-bold">{title}</h2>
      <p className="mt-2 text-zinc-600">{message}</p>
      {onRetry && (
        <Button className="mt-6" onClick={() => onRetry()}>
          Try again
        </Button>
      )}
    </div>
  );
}