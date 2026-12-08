// Only shown while developing: the raw answer, so a surprising shape is easy to spot
export default function DevJson({ data, label = "Raw API answer (development only)" }) {
  if (!import.meta.env.DEV || data === undefined) return null;
  return (
    <details className="mt-8 rounded-lg border border-dashed bg-zinc-50 p-3 text-xs">
      <summary className="cursor-pointer font-medium text-zinc-600">{label}</summary>
      <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words">{JSON.stringify(data, null, 2)}</pre>
    </details>
  );
}