import { User } from "../models/index.js";
import { ACCOUNT_STATUS } from "../constants/roles.js";
import { EVENTS, NOTIFICATION_TYPES } from "../constants/eventTypes.js";
import { logActivity } from "../services/activity.service.js";
import { createNotification } from "../services/notification.service.js";

const TEMPORARY = [ACCOUNT_STATUS.SUSPENDED, ACCOUNT_STATUS.BANNED];

// Returns how many accounts it reactivated. Permanent ones (no end date) are never touched.
export const liftExpiredSuspensions = async (now = new Date()) => {
  const due = await User.find({
    status: { $in: TEMPORARY },
    statusUntil: { $lte: now },
    deletedAt: { $exists: false },
  })
    .select("_id")
    .limit(200)
    .lean();

  let lifted = 0;
  for (const user of due) {
    // the filter makes this safe if an admin changed the account a moment ago
    const result = await User.updateOne(
      { _id: user._id, status: { $in: TEMPORARY }, statusUntil: { $lte: now } },
      { $set: { status: ACCOUNT_STATUS.ACTIVE }, $unset: { statusUntil: "", statusReason: "" } }
    );
    if (!result.modifiedCount) continue;

    lifted++;
    await logActivity({ user: user._id, event: EVENTS.ACCOUNT_RECOVERY, resourceType: "user", resourceId: user._id });
    await createNotification({
      recipient: user._id,
      type: NOTIFICATION_TYPES.MODERATION,
      message: "The restriction on your account has ended. Welcome back!",
    });
  }
  return lifted;
};