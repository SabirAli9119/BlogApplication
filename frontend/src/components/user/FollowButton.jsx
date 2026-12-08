import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { useAuth } from "@/hooks/useAuth";
import { useToggleFollow } from "@/queries/social";
import Button from "@/components/ui/Button";
import { Check, UserPlus } from "lucide-react";
import { cx } from "@/lib/utils";

export default function FollowButton({ profile, size = "md" }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toggle = useToggleFollow();

  const known = typeof profile.isFollowing === "boolean";

  // A logged-in person needs to know the current state; a visitor just gets a Follow button
  if (user && !known) return null;

  const following = profile.isFollowing === true;

  const onClick = () => {
    if (!user) {
      toast("Log in to follow people.");
      navigate("/login", { state: { from: location } });
      return;
    }
    toggle.mutate({ target: profile.username || profile.id, following });
  };

  const label = following ? "Following" : "Follow";

  return (
    <Button
      variant={following ? "secondary" : "primary"}
      size={size}
      onClick={onClick}
      loading={toggle.isPending}
      aria-pressed={following}
      aria-label={following ? `Unfollow ${profile.displayName ?? profile.username ?? "this user"}` : `Follow ${profile.displayName ?? profile.username ?? "this user"}`}
      className={cx(
        "group",
        following &&
          "hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
      )}
    >
      {toggle.isPending ? null : following ? (
        <Check className="size-4" aria-hidden="true" />
      ) : (
        <UserPlus className="size-4" aria-hidden="true" />
      )}
      {label}
    </Button>
  );
}