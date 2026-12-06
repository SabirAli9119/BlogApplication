import { cx } from "@/lib/utils";

export default function StepIndicator({ steps, current }) {
  return (
    <ol className="flex items-start gap-2" aria-label="Sign-up progress">
      {steps.map((label, index) => {
        const state = index < current ? "done" : index === current ? "current" : "todo";
        return (
          <li
            key={label}
            className="flex flex-1 flex-col gap-1"
            aria-current={state === "current" ? "step" : undefined}
          >
            <span className={cx("h-1.5 rounded-full", state === "todo" ? "bg-zinc-200" : "bg-brand-600")} />
            <span
              className={cx(
                "hidden text-xs sm:block",
                state === "current" ? "font-medium text-zinc-900" : "text-zinc-500"
              )}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}