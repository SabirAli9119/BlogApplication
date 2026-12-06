import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { idOf } from "@/lib/normalize";
import { displayName } from "@/lib/user";
import Avatar from "@/components/ui/Avatar";
import FollowButton from "./FollowButton";

export default function UserRow({ person }) {
  const { user } = useAuth();
  const isSelf = Boolean(user) && idOf(user) === person.id;
  const name = displayName(person);

  return (
    <li className="flex items-center gap-4 py-4">
      <Avatar user={person} />
      <div className="min-w-0 flex-1">
        {person.username ? (
          <Link to={`/u/${person.username}`} className="font-medium hover:underline">{name}</Link>
        ) : (
          <span className="font-medium">{name}</span>
        )}
        {person.username && <p className="text-sm text-zinc-500">@{person.username}</p>}
        {person.headline && <p className="truncate text-sm text-zinc-600">{person.headline}</p>}
      </div>
      {!isSelf && <FollowButton profile={person} size="sm" />}
    </li>
  );
}