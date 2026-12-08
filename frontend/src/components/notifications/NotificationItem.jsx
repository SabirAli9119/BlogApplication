import { Link } from "react-router-dom";
import { Bell, Flag, Heart, Megaphone, MessageCircle, ShieldAlert, UserPlus, X } from "lucide-react";
import { notificationLink } from "@/lib/notifications";
import { timeAgo } from "@/lib/format";
import { cx } from "@/lib/utils";

function iconFor(type) {
  if (/like/i.test(type)) return Heart;
  if (/comment|reply|mention/i.test(type)) return MessageCircle;
  if (/follow/i.test(type)) return UserPlus;
  if (/security|login|password|session/i.test(type)) return ShieldAlert;
  if (/announce|system|broadcast/i.test(type)) return Megaphone;
  if (/moderat|report|suspend|ban|appeal|remov/i.test(type)) return Flag;
  return Bell;
}

// onOpen runs when the notification is clicked (to mark it read); onDelete adds a small × button
export default function NotificationItem({ notification, onOpen, onDelete }) {
  const to = notificationLink(notification);
  const Icon = iconFor(notification.type);

  const content = (
    <>
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-600">
        <Icon aria-hidden="true" className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cx("block text-sm", !notification.read && "font-medium")}>{notification.message}</span>
        <span className="block text-xs text-zinc-500">{timeAgo(notification.createdAt)}</span>
      </span>
      {!notification.read && (
        <span role="img" aria-label="Unread" className="mt-2 size-2 shrink-0 rounded-full bg-brand-600" />
      )}
    </>
  );

  const rowClass = "flex flex-1 items-start gap-3 rounded-lg px-3 py-3 text-left hover:bg-zinc-50";

  return (
    <li className={cx("flex items-start", !notification.read && "bg-brand-50/60")}>
      {to ? (
        <Link to={to} onClick={() => onOpen?.(notification)} className={rowClass}>
          {content}
        </Link>
      ) : (
        <button type="button" onClick={() => onOpen?.(notification)} className={rowClass}>
          {content}
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={() => onDelete(notification)}
          aria-label="Delete this notification"
          className="m-2 rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      )}
    </li>
  );
}