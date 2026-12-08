import { Link } from "react-router-dom";

import { useAuth } from "@/hooks/useAuth";
import { idOf } from "@/lib/normalize";
import { displayName } from "@/lib/user";
import Avatar from "@/components/ui/Avatar";
import FollowButton from "./FollowButton";
import { cx } from "@/lib/utils";

export default function UserRow({ person }) {
  const { user } = useAuth();
  const isSelf = Boolean(user) && idOf(user) === person.id;
  const name = displayName(person);

  return (
    <li className="flex items-center gap-3 py-4 sm:gap-4">
      {/* Avatar — links to the profile if the username exists */}
      {person.username ? (
        <Link
          to={`/u/${person.username}`}
          className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-stone-950"
          aria-hidden="true"
          tabIndex={-1}
        >
          <Avatar user={person} />
        </Link>
      ) : (
        <Avatar user={person} />
      )}

      {/* Name + meta */}
      <div className="min-w-0 flex-1">
        {person.username ? (
          <Link
            to={`/u/${person.username}`}
            className={cx(
              "rounded-sm font-semibold text-stone-900 transition-colors hover:text-emerald-700",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2",
              "dark:text-stone-50 dark:hover:text-emerald-400 dark:focus-visible:ring-offset-stone-950",
              "motion-reduce:transition-none"
            )}
          >
            {name}
          </Link>
        ) : (
          <span className="font-semibold text-stone-900 dark:text-stone-50">
            {name}
          </span>
        )}

        {person.username && (
          <p className="text-sm text-stone-500 dark:text-stone-400">
            @{person.username}
          </p>
        )}

        {person.headline && (
          <p className="truncate text-sm leading-relaxed text-stone-600 dark:text-stone-400">
            {person.headline}
          </p>
        )}
      </div>

      {/* Follow */}
      {!isSelf && (
        <div className="shrink-0">
          <FollowButton profile={person} size="sm" />
        </div>
      )}
    </li>
  );
}