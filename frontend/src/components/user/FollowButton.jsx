import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useToggleFollow } from "@/queries/social";
import Button from "@/components/ui/Button";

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

  return (
    <Button
      variant={following ? "secondary" : "primary"}
      size={size}
      onClick={onClick}
      loading={toggle.isPending}
      aria-pressed={following}
    >
      {following ? "Following" : "Follow"}
    </Button>
  );
}