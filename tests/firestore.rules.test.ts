/**
 * Runs firestore.rules in the Firestore emulator: `npm run test:rules`.
 */
import { readFileSync } from "node:fs";

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, test } from "vitest";

import { getNextClearedBy } from "../src/utils/communityRules";
import type { CommunityUpdateType } from "../src/types/incident";

const REPORT = "reports/r1";

let env: RulesTestEnvironment;

const as = (uid: string, claims: Record<string, unknown> = {}) =>
  env.authenticatedContext(uid, claims).firestore() as unknown as Firestore;

const baseReport = {
  reporterUid: "owner",
  title: "Flood on Main Street",
  description: "Water is knee deep near the bridge.",
  latitude: -6.2,
  longitude: 106.8,
  imageUri: "https://example.com/a.jpg",
  imageUris: ["https://example.com/a.jpg"],
  status: "active",
  moderationStatus: "visible",
  moderationReason: null,
  moderatedAt: null,
  verificationStatus: "pending",
  verificationCount: 0,
  disputeCount: 0,
  evidenceCount: 0,
  replyCount: 0,
  accurateCount: 0,
  inaccurateCount: 0,
  verifiedBy: [] as string[],
  disputedBy: [] as string[],
  clearedBy: [] as string[],
  conditionUpdateCount: 0,
  latestCommunityUpdateType: null,
  resolutionNote: null,
  resolvedBy: null,
  resolvedAt: null,
};

const seed = (data: Record<string, unknown> = {}) =>
  env.withSecurityRulesDisabled((context) =>
    setDoc(doc(context.firestore() as unknown as Firestore, REPORT), {
      ...baseReport,
      ...data,
    })
  );

const reply = (
  db: Firestore,
  uid: string,
  updateType: CommunityUpdateType,
  before: { replyCount: number; conditionUpdateCount: number; clearedBy: string[] },
  extra: Record<string, unknown> = {}
) => {
  const batch = writeBatch(db);
  const replyRef = doc(collection(db, `${REPORT}/replies`));
  const isCondition = updateType !== "additional_info";

  batch.set(replyRef, {
    message: "Checked it just now.",
    parentReplyId: null,
    updateType,
    moderationStatus: "visible",
    actorKey: uid,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, REPORT), {
    replyCount: before.replyCount + 1,
    latestReplyId: replyRef.id,
    updatedAt: serverTimestamp(),
    ...(isCondition
      ? {
          conditionUpdateCount: before.conditionUpdateCount + 1,
          latestCommunityUpdateType: updateType,
          clearedBy: getNextClearedBy(before.clearedBy, uid, updateType),
        }
      : {}),
    ...extra,
  });

  return batch.commit();
};

const vote = (
  db: Firestore,
  uid: string,
  voteType: "accurate" | "inaccurate",
  report: Record<string, unknown>
) => {
  const batch = writeBatch(db);
  batch.set(doc(db, `${REPORT}/accuracy_votes/${uid}`), {
    voteType,
    proximityStatus: "near_incident",
    actorKey: uid,
  });
  batch.update(doc(db, REPORT), report);
  return batch.commit();
};

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-disaster-report",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
  await seed();
});

afterAll(async () => {
  await env?.cleanup();
});

describe("roles", () => {
  test("an email address alone does not make anyone an admin", async () => {
    const db = as("stranger", { email: "admin@gmail.com" });
    await assertFails(getDoc(doc(db, "sos_logs/any")));
    await assertFails(
      updateDoc(doc(db, REPORT), { moderationStatus: "hidden" })
    );
    await assertFails(
      setDoc(doc(db, "user_roles/stranger"), {
        role: "admin",
        isModerator: true,
      })
    );
  });

  test("a moderator can hide, restore, resolve and reopen", async () => {
    const report = doc(as("mod", { role: "moderator" }), REPORT);
    await assertSucceeds(updateDoc(report, { moderationStatus: "hidden" }));
    await assertSucceeds(
      updateDoc(report, {
        moderationStatus: "visible",
        moderatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(
      updateDoc(report, { status: "resolved", resolvedByActorKey: "mod" })
    );
    await assertSucceeds(
      updateDoc(report, { status: "active", clearedBy: [] })
    );
  });
});

describe("creating a report", () => {
  const newReport = {
    ...baseReport,
    reporterUid: "ana",
    createdAt: serverTimestamp(),
  };

  test("a normal report is accepted", async () => {
    await assertSucceeds(addDoc(collection(as("ana"), "reports"), newReport));
  });

  test.each([
    ["for somebody else", { reporterUid: "bob" }],
    ["with votes already on it", { accurateCount: 50 }],
    ["with people already on the list", { verifiedBy: ["x", "y"] }],
    ["with a public email", { reporterEmail: "ana@example.com" }],
  ])("a report %s is refused", async (_name, change) => {
    await assertFails(
      addDoc(collection(as("ana"), "reports"), { ...newReport, ...change })
    );
  });
});

describe("changing a report directly", () => {
  test.each([
    ["close it", { status: "resolved", resolvedBy: "System" }],
    ["send it to review", { moderationStatus: "under_review", moderationReason: "x" }],
    ["add votes", { accurateCount: 100 }],
    ["add verifications", { verificationCount: 9, verificationStatus: "verified" }],
    ["rewrite the title", { title: "Nothing happened" }],
  ])("a user cannot %s", async (_name, change) => {
    await assertFails(updateDoc(doc(as("bob"), REPORT), change));
  });
});

describe("condition updates", () => {
  const none = { replyCount: 0, conditionUpdateCount: 0, clearedBy: [] };
  const two = { replyCount: 2, conditionUpdateCount: 2, clearedBy: ["a", "b"] };
  const closed = {
    status: "resolved",
    resolutionNote: "Closed after 3 people said it is over.",
    resolvedBy: "System",
    resolvedAt: serverTimestamp(),
  };

  test("a plain reply and a condition update are accepted", async () => {
    await assertSucceeds(reply(as("a"), "a", "additional_info", none));
    await assertSucceeds(
      reply(as("a"), "a", "getting_worse", { ...none, replyCount: 1 })
    );
  });

  test("the third different person can close it", async () => {
    await seed(two);
    await assertSucceeds(reply(as("c"), "c", "safe_now", two, closed));
  });

  test("the same person cannot close it alone", async () => {
    const before = { replyCount: 2, conditionUpdateCount: 2, clearedBy: ["a"] };
    await seed(before);
    await assertFails(reply(as("a"), "a", "safe_now", before, closed));
  });

  test("'getting worse' cannot close it", async () => {
    await seed(two);
    await assertFails(reply(as("c"), "c", "getting_worse", two, closed));
  });

  test("nobody can add other people to the list", async () => {
    await assertFails(
      reply(as("a"), "a", "safe_now", none, {
        ...closed,
        clearedBy: ["a", "x", "y"],
      })
    );
  });

  test("changing your mind removes only you", async () => {
    await seed(two);
    await assertSucceeds(reply(as("a"), "a", "still_happening", two));
  });
});

describe("accuracy votes", () => {
  test("one vote moves the count by one", async () => {
    await assertSucceeds(
      vote(as("a"), "a", "accurate", { accurateCount: 1, inaccurateCount: 0 })
    );
  });

  test("one vote cannot count twice", async () => {
    await assertFails(
      vote(as("a"), "a", "accurate", { accurateCount: 2, inaccurateCount: 0 })
    );
  });

  test("changing a vote moves it across", async () => {
    await vote(as("a"), "a", "accurate", { accurateCount: 1, inaccurateCount: 0 });
    await assertSucceeds(
      vote(as("a"), "a", "inaccurate", { accurateCount: 0, inaccurateCount: 1 })
    );
  });

  test("the reporter cannot vote on their own report", async () => {
    await assertFails(
      vote(as("owner"), "owner", "accurate", { accurateCount: 1, inaccurateCount: 0 })
    );
  });

  const flag = {
    accurateCount: 2,
    inaccurateCount: 3,
    moderationStatus: "under_review",
    moderationReason: "Voted down.",
  };

  test("a majority of five can send it to review", async () => {
    await seed({ accurateCount: 2, inaccurateCount: 2 });
    await assertSucceeds(vote(as("e"), "e", "inaccurate", flag));
  });

  test("the crowd cannot overrule a moderator", async () => {
    await seed({ accurateCount: 2, inaccurateCount: 2, moderatedAt: new Date() });
    await assertFails(vote(as("e"), "e", "inaccurate", flag));
  });
});

describe("photo verifications", () => {
  const verify = (
    uid: string,
    type: "valid" | "invalid" | "condition_update",
    report: Record<string, unknown>
  ) => {
    const db = as(uid);
    const batch = writeBatch(db);
    const ref =
      type === "condition_update"
        ? doc(collection(db, `${REPORT}/verifications`))
        : doc(db, `${REPORT}/verifications/${uid}`);
    batch.set(ref, {
      verificationType: type,
      note: "I am standing right here.",
      imageUri: "https://example.com/b.jpg",
      actorKey: uid,
    });
    batch.update(doc(db, REPORT), {
      evidenceCount: 1,
      latestVerificationId: ref.id,
      ...report,
    });
    return batch.commit();
  };

  test("each kind of verification is accepted", async () => {
    await assertSucceeds(
      verify("a", "valid", { verificationCount: 1, verifiedBy: ["a"] })
    );
    await seed();
    await assertSucceeds(
      verify("b", "invalid", { disputeCount: 1, disputedBy: ["b"] })
    );
    await seed();
    await assertSucceeds(verify("c", "condition_update", {}));
  });

  test("a report is only 'verified' when the counts say so", async () => {
    await assertFails(
      verify("a", "valid", {
        verificationCount: 1,
        verifiedBy: ["a"],
        verificationStatus: "verified",
      })
    );
    await seed({ verificationCount: 1, verifiedBy: ["b"] });
    await assertSucceeds(
      verify("a", "valid", {
        verificationCount: 2,
        verifiedBy: ["b", "a"],
        verificationStatus: "verified",
      })
    );
  });

  test("nobody can verify in another person's name", async () => {
    await assertFails(
      verify("a", "valid", { verificationCount: 1, verifiedBy: ["z"] })
    );
  });
});
