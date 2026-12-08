import { cx } from "@/lib/utils";
import { getAvatarUrl, getInitials } from "@/lib/user";

const sizes = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-16 text-lg",
  xl: "size-24 text-3xl",
};

export default function Avatar({ user, size = "md", className }) {
  const url = getAvatarUrl(user);
  const base = cx("rounded-full object-cover shrink-0", sizes[size], className);

  if (url) {
    // decorative: the person's name is always shown next to it
    return (
      <img
        src={url}
        alt=""
        loading="lazy"
        decoding="async"
        className={cx(base, "ring-1 ring-stone-200/70 dark:ring-stone-700/70")}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-flex items-center justify-center rounded-full font-semibold select-none",
        "bg-emerald-100 text-emerald-800",
        "ring-1 ring-emerald-200/60 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/20",
        sizes[size],
        className
      )}
    >
      {getInitials(user)}
    </span>
  );
}