import { ROLES } from "../constants/roles.js";
import { ApiError } from "./ApiError.js";

export const RANK = { [ROLES.USER]: 0, [ROLES.ADMIN]: 1, [ROLES.SUPER_ADMIN]: 2 };

// You can only act on accounts with a lower role than yours, and never on your own.
export const assertCanManage = (admin, target) => {
  if (String(admin._id) === String(target._id)) throw ApiError.badRequest("You can't do this to your own account");
  if (RANK[target.role] >= RANK[admin.role]) {
    throw new ApiError(403, "You can't manage an account with the same or a higher role", null, "ROLE_RANK");
  }
};