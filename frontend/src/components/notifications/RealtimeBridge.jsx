import { useNotificationSocket } from "@/hooks/useNotificationSocket";

export default function RealtimeBridge() {
  useNotificationSocket();
  return null;
}