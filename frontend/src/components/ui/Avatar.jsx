import { cx } from "@/lib/utils";
import { getAvatarUrl, getInitials } from "@/lib/user";

const sizes = { sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-16 text-lg", xl: "size-24 text-3xl" };

export default function Avatar({ user, size = "md", className }) {
  const url = getAvatarUrl(user);
  if (url) {
    // decorative: the person's name is always shown next to it
    return <img src={url} alt="" className={cx("rounded-full object-cover", sizes[size], className)} />;
  }
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-flex items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-700",
        sizes[size],
        className
      )}
    >
      {getInitials(user)}
    </span>
  );
}