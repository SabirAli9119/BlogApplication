import { Link } from "react-router-dom";
import {
  Bell,
  Flag,
  Heart,
  Megaphone,
  MessageCircle,
  ShieldAlert,
  UserPlus,
  X,
} from "lucide-react";

import { notificationLink } from "@/lib/notifications";
import { timeAgo } from "@/lib/format";
import { cx } from "@/lib/utils";

/* --------------------------------- Icons ---------------------------------- */

function iconFor(type) {
  if (/like/i.test(type)) return Heart;
  if (/comment|reply|mention/i.test(type)) return MessageCircle;
  if (/follow/i.test(type)) return UserPlus;
  if (/security|login|password|session/i.test(type)) return ShieldAlert;
  if (/announce|system|broadcast/i.test(type)) return Megaphone;
  if (/moderat|report|suspend|ban|appeal|remov/i.test(type)) return Flag;
  return Bell;
}

/**
 * Each notification category gets a semantic accent so items are scannable
 * at a glance. Warm, muted tints keep the list calm rather than rainbow.
 */
function toneFor(type) {
  if (/like/i.test(type))
    return "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400";
  if (/comment|reply|mention/i.test(type))
    return "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400";
  if (/follow/i.test(type))
    return "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400";
  if (/security|login|password|session/i.test(type))
    return "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400";
  if (/announce|system|broadcast/i.test(type))
    return "bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400";
  if (/moderat|report|suspend|ban|appeal|remov/i.test(type))
    return "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400";
  return "bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400";
}

/* ----------------------------- Notification item -------------------------- */

// onOpen runs when the notification is clicked (to mark it read); onDelete adds a small × button
export default function NotificationItem({ notification, onOpen, onDelete }) {
  const to = notificationLink(notification);
  const Icon = iconFor(notification.type);
  const tone = toneFor(notification.type);
  const isUnread = !notification.read;

  const content = (
    <>
      {/* Icon */}
      <span
        className={cx(
          "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full",
          tone
        )}
      >
        <Icon aria-hidden="true" className="size-4" />
      </span>

      {/* Message + time */}
      <span className="min-w-0 flex-1">
        <span
          className={cx(
            "block text-sm leading-snug",
            isUnread
              ? "font-medium text-stone-900 dark:text-stone-50"
              : "text-stone-700 dark:text-stone-300"
          )}
        >
          {notification.message}
        </span>

        <span className="mt-0.5 block text-xs text-stone-500 dark:text-stone-400">
          {timeAgo(notification.createdAt)}
        </span>
      </span>

      {/* Unread dot */}
      {isUnread && (
        <span
          aria-hidden="true"
          className="mt-2 size-2 shrink-0 rounded-full bg-emerald-500"
        />
      )}
    </>
  );

  const rowClass = cx(
    "flex flex-1 items-start gap-3 rounded-lg px-3 py-3 text-left",
    "transition-colors duration-150 motion-reduce:transition-none",
    "hover:bg-stone-50 dark:hover:bg-stone-800/60",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-inset"
  );

  return (
    <li
      className={cx(
        "flex items-start",
        // Unread tint — subtle brand wash
        isUnread &&
          "bg-emerald-50/60 dark:bg-emerald-500/[0.06]"
      )}
    >
      {to ? (
        <Link
          to={to}
          onClick={() => onOpen?.(notification)}
          className={rowClass}
        >
          {content}
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => onOpen?.(notification)}
          className={cx(rowClass, "w-full")}
        >
          {content}
        </button>
      )}

      {onDelete && (
        <button
          type="button"
          onClick={() => onDelete(notification)}
          aria-label="Delete this notification"
          className={cx(
            "m-2 shrink-0 rounded-full p-1.5",
            "text-stone-400 transition-colors duration-150 motion-reduce:transition-none",
            "hover:bg-stone-100 hover:text-stone-700",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-1",
            "dark:text-stone-500 dark:hover:bg-stone-800 dark:hover:text-stone-300",
            "dark:focus-visible:ring-offset-stone-900"
          )}
        >
          <X aria-hidden="true" className="size-3.5" />
        </button>
      )}
    </li>
  );
}