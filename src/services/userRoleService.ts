import type { User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { db } from "./firebase";

/**
 * Decides which buttons to show. firestore.rules checks the same claims and
 * the same document again before it allows anything.
 */
export const isUserModerator = async (user: User): Promise<boolean> => {
  const { claims } = await user.getIdTokenResult(true);

  if (
    claims.admin === true ||
    claims.moderator === true ||
    claims.role === "admin" ||
    claims.role === "moderator"
  ) {
    return true;
  }

  const roleDocument = await getDoc(doc(db, "user_roles", user.uid));
  const data = roleDocument.data();

  return (
    data?.isModerator === true ||
    data?.role === "moderator" ||
    data?.role === "admin"
  );
};
