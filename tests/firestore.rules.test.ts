/**
 * Runs firestore.rules in the Firestore emulator: `npm run test:rules`.
 *
 * Normal use goes through the same functions the app calls, so the app and the
 * rules cannot drift apart. Only the abuse cases write documents by hand.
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
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Firestore,
} from "firebase/firestore";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from "vitest";

import {
  createIncidentContentReport,
  createIncidentReply,
  createIncidentReport,
  createIncidentVerification,
  deleteAllMyReports,
  deleteIncidentReport,
  dismissIncidentContentReport,
  hideIncidentReport,
  reopenIncidentReport,
  resolveIncidentReport,
  restoreIncidentReport,
  submitIncidentAccuracyVote,
  subscribeToFlaggedIncidents,
  subscribeToIncident,
  subscribeToIncidentAccuracyVotes,
  subscribeToIncidentReplies,
  subscribeToIncidents,
  subscribeToIncidentVerifications,
  subscribeToMyIncidents,
  subscribeToOpenContentReports,
} from "../src/services/incident";
import type {
  CommunityUpdateType,
  CreateIncidentPayload,
  IncidentAccuracyVoteType,
  VerificationType,
} from "../src/types/incident";

/** The database the app functions see. `as()` switches the signed-in user. */
const current = vi.hoisted(() => ({ db: null as unknown }));

vi.mock("../src/services/firebase", () => ({
  get db() {
    return current.db;
  },
}));

const REPORT_ID = "r1";
const REPORT = `reports/${REPORT_ID}`;
const PHOTO = "https://example.com/a.jpg";

let env: RulesTestEnvironment;

const connect = (uid: string, claims: Record<string, unknown>) =>
  env.authenticatedContext(uid, claims).firestore() as unknown as Firestore;

/** Someone who has opened the link in the confirmation email. */
const as = (uid: string, claims: Record<string, unknown> = {}) => {
  const db = connect(uid, { email_verified: true, ...claims });
  current.db = db;
  return db;
};

const asUnverified = (uid: string) => as(uid, { email_verified: false });
const asModerator = () => as("mod", { role: "moderator" });

/** A report the way the first versions of the app stored it. */
const oldReport = {
  type: "flood",
  reporterUid: "owner",
  reporterEmail: null,
  title: "Flood on Main Street",
  description: "Water is knee deep near the bridge.",
  latitude: -6.2,
  longitude: 106.8,
  reportedFromLatitude: -6.201,
  reportedFromLongitude: 106.8,
  imageUri: PHOTO,
  status: "active",
  moderationStatus: "visible",
  verificationStatus: "pending",
  verificationCount: 0,
  createdAt: new Date("2026-01-01"),
};

const withoutRules = async <T>(run: (db: Firestore) => Promise<T>) => {
  let result: T | undefined;

  await env.withSecurityRulesDisabled(async (context) => {
    result = await run(context.firestore() as unknown as Firestore);
  });

  return result as T;
};

const seed = (data: DocumentData = {}, base: DocumentData = newReport()) =>
  withoutRules((db) => setDoc(doc(db, REPORT), { ...base, ...data }));

const stored = () =>
  withoutRules(async (db) => (await getDoc(doc(db, REPORT))).data() ?? null);

const payload = (uid: string): CreateIncidentPayload => ({
  category: "natural_disaster",
  subcategory: "flood",
  domain: "weather_disaster",
  kind: "flood_or_weather",
  impactAnswers: { still_happening: true },
  urgencyScore: 40,
  urgencyLevel: "medium",
  severity: "medium",
  title: "Flood on Main Street",
  description: "Water is knee deep near the bridge.",
  imageUris: [PHOTO],
  latitude: -6.2,
  longitude: 106.8,
  locationSource: "manual_pin",
  locationAccuracyMeters: null,
  reporterDistanceMeters: 120,
  reportedBy: "Ana",
  reporterUid: uid,
});

/** What createIncidentReport writes, for seeding and for the abuse cases. */
const newReport = (): DocumentData => {
  const { imageUris, ...rest } = payload("owner");

  return {
    ...rest,
    imageUri: PHOTO,
    imageUris,
    status: "active",
    verificationStatus: "pending",
    verificationCount: 0,
    disputeCount: 0,
    evidenceCount: 0,
    replyCount: 0,
    accurateCount: 0,
    inaccurateCount: 0,
    conditionUpdateCount: 0,
    verifiedBy: [],
    disputedBy: [],
    clearedBy: [],
    moderationStatus: "visible",
    moderationReason: null,
    moderatedAt: null,
    resolutionNote: null,
    resolvedBy: null,
    resolvedAt: null,
    createdAt: serverTimestamp(),
  };
};

const say = (
  uid: string,
  updateType: CommunityUpdateType,
  message = "Checked it just now."
) =>
  createIncidentReply({
    reportId: REPORT_ID,
    message,
    updateType,
    userName: uid,
    actorKey: uid,
  });

const vote = (uid: string, voteType: IncidentAccuracyVoteType) =>
  submitIncidentAccuracyVote({
    reportId: REPORT_ID,
    voteType,
    proximityStatus: "near_incident",
    distanceFromIncidentMeters: 20,
    locationAccuracyMeters: 10,
    actorKey: uid,
  });

const verify = (uid: string, verificationType: VerificationType) =>
  createIncidentVerification({
    reportId: REPORT_ID,
    verificationType,
    conditionStatus: "still_happening",
    note: "I am standing right here.",
    imageUri: PHOTO,
    distanceFromIncidentMeters: 15,
    userName: uid,
    actorKey: uid,
  });

/** The first answer a subscription gives. */
const first = <T>(
  subscribe: (
    onSuccess: (value: T) => void,
    onError: (error: Error) => void
  ) => () => void
) =>
  new Promise<T>((resolve, reject) => {
    const unsubscribe = subscribe((value) => {
      setTimeout(() => unsubscribe());
      resolve(value);
    }, reject);
  });

const listIds = async () =>
  (await first(subscribeToIncidents)).map((item) => item.id);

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
    await assertFails(hideIncidentReport({ reportId: REPORT_ID, reason: "", moderatedBy: "x" }));
    await assertFails(
      setDoc(doc(db, "user_roles/stranger"), { role: "admin", isModerator: true })
    );
  });

  test("nobody can read reports without an account", async () => {
    const db = env.unauthenticatedContext().firestore() as unknown as Firestore;
    await assertFails(getDoc(doc(db, REPORT)));
  });

  test("a moderator can hide, restore, close and reopen", async () => {
    asModerator();
    await assertSucceeds(
      hideIncidentReport({ reportId: REPORT_ID, reason: "Spam", moderatedBy: "mod" })
    );
    await assertSucceeds(
      restoreIncidentReport({ reportId: REPORT_ID, moderatedBy: "mod" })
    );
    await assertSucceeds(
      resolveIncidentReport({
        reportId: REPORT_ID,
        resolvedImageUri: PHOTO,
        resolutionNote: "The road is open again.",
        resolvedBy: "Mod",
        resolvedByActorKey: "mod",
      })
    );
    await assertSucceeds(reopenIncidentReport(REPORT_ID));
    expect(await stored()).toMatchObject({ status: "active", clearedBy: [] });
  });

  test("somebody else cannot close or reopen a report", async () => {
    as("bob");
    await assertFails(
      resolveIncidentReport({
        reportId: REPORT_ID,
        resolvedImageUri: PHOTO,
        resolutionNote: "Nothing happened here.",
        resolvedByActorKey: "bob",
      })
    );
    await seed({ status: "resolved" });
    await assertFails(reopenIncidentReport(REPORT_ID));
  });
});

describe("creating a report", () => {
  test("the app can create a report, also before the email is confirmed", async () => {
    asUnverified("ana");
    await assertSucceeds(createIncidentReport(payload("ana")));
    await assertSucceeds(
      createIncidentReport({ ...payload("ana"), reporterDistanceMeters: null })
    );
  });

  test("the reporter's own position is never stored", async () => {
    as("ana");
    const id = await createIncidentReport(payload("ana"));
    const data = await withoutRules(async (db) =>
      (await getDoc(doc(db, `reports/${id}`))).data()
    );
    expect(Object.keys(data ?? {}).join()).not.toMatch(/reportedFrom|email/i);
  });

  test.each([
    ["for somebody else", { reporterUid: "bob" }],
    ["with votes already on it", { accurateCount: 50 }],
    ["with people already on the list", { verifiedBy: ["x", "y"] }],
    ["with a public email", { reporterEmail: "ana@example.com" }],
    ["with the reporter's position", { reportedFromLatitude: -6.2, reportedFromLongitude: 106.8 }],
    ["with the old type field", { type: "flood" }],
    ["with an unknown field", { note: "x" }],
    ["at an impossible place", { latitude: 123 }],
    ["that is already disputed", { moderationStatus: "under_review" }],
  ])("a report %s is refused", async (_name, change) => {
    const db = as("ana");
    const report = { ...newReport(), reporterUid: "ana" };
    await assertSucceeds(addDoc(collection(db, "reports"), report));
    await assertFails(addDoc(collection(db, "reports"), { ...report, ...change }));
  });
});

describe("changing a report directly", () => {
  test.each([
    ["close it", { status: "resolved", resolvedBy: "System" }],
    ["mark it as disputed", { moderationStatus: "under_review", moderationReason: "x" }],
    ["add votes", { accurateCount: 100 }],
    ["add verifications", { verificationCount: 9, verificationStatus: "verified" }],
    ["rewrite the title", { title: "Nothing happened" }],
  ])("a user cannot %s", async (_name, change) => {
    await assertFails(updateDoc(doc(as("bob"), REPORT), change));
    await assertFails(updateDoc(doc(as("owner"), REPORT), change));
  });
});

describe("deleting", () => {
  test("only the owner can delete a report", async () => {
    as("bob");
    await assertFails(deleteIncidentReport(REPORT_ID));
    as("owner");
    await assertSucceeds(deleteIncidentReport(REPORT_ID));
    expect(await stored()).toBeNull();
  });

  test("an old report can be deleted too", async () => {
    await seed({}, oldReport);
    as("owner");
    await assertSucceeds(deleteIncidentReport(REPORT_ID));
  });

  test("what stays behind can no longer be read", async () => {
    as("ana");
    await say("ana", "additional_info");
    as("owner");
    await deleteIncidentReport(REPORT_ID);
    as("ana");
    await assertFails(
      first((ok, fail) => subscribeToIncidentReplies(REPORT_ID, ok, fail))
    );
  });

  test("deleting an account removes that person's reports only", async () => {
    as("ana");
    await createIncidentReport(payload("ana"));
    const hidden = await createIncidentReport(payload("ana"));
    await withoutRules((db) =>
      updateDoc(doc(db, `reports/${hidden}`), { moderationStatus: "hidden" })
    );
    await assertSucceeds(deleteAllMyReports("ana"));
    const left = await withoutRules((db) => getDocs(collection(db, "reports")));
    expect(left.docs.map((item) => item.id)).toEqual([REPORT_ID]);
  });
});

describe("reading", () => {
  test("the list shows visible and disputed reports, not hidden ones", async () => {
    as("ana");
    expect(await listIds()).toEqual([REPORT_ID]);
    await seed({ moderationStatus: "under_review" });
    as("bob");
    expect(await listIds()).toEqual([REPORT_ID]);
    await seed({ moderationStatus: "hidden" });
    as("cat");
    expect(await listIds()).toEqual([]);
    await assertFails(getDoc(doc(as("cat"), REPORT)));
  });

  test("a hidden report stays readable for its owner", async () => {
    await seed({ moderationStatus: "hidden" });
    as("owner");
    const mine = await first<unknown[]>((ok, fail) =>
      subscribeToMyIncidents("owner", ok, fail)
    );
    expect(mine).toHaveLength(1);
    as("ana");
    await assertFails(
      first((ok, fail) => subscribeToMyIncidents("owner", ok, fail))
    );
  });

  test("an old report is readable, but only as a distance to the reporter", async () => {
    await seed({}, oldReport);
    as("ana");
    const report = await first<unknown>((ok, fail) =>
      subscribeToIncident(REPORT_ID, ok, fail)
    );
    expect(report).toMatchObject({
      subcategory: "flood",
      category: "natural_disaster",
      reporterDistanceMeters: 111,
      clearedBy: [],
    });
    expect(JSON.stringify(report)).not.toContain("reportedFrom");
  });

  test("replies, checks and votes load for every signed-in user", async () => {
    as("ana");
    await say("ana", "additional_info");
    await verify("ana", "valid");
    await vote("ana", "accurate");
    asUnverified("bob");
    const load = [
      subscribeToIncidentReplies,
      subscribeToIncidentVerifications,
      subscribeToIncidentAccuracyVotes,
    ].map((subscribe) =>
      first<unknown[]>((ok, fail) => subscribe(REPORT_ID, ok, fail))
    );
    expect((await Promise.all(load)).map((items) => items.length)).toEqual([1, 1, 1]);
  });

  test("the moderation lists are for moderators", async () => {
    await seed({ moderationStatus: "under_review" });
    asModerator();
    expect(await first<unknown[]>(subscribeToFlaggedIncidents)).toHaveLength(1);
    expect(await first<unknown[]>(subscribeToOpenContentReports)).toHaveLength(0);
    as("ana");
    await assertFails(first<unknown[]>(subscribeToOpenContentReports));
  });
});

describe("comments and condition updates", () => {
  test("a comment needs no confirmed email, a condition update does", async () => {
    asUnverified("ana");
    await assertSucceeds(say("ana", "additional_info"));
    await assertFails(say("ana", "safe_now"));
    as("ana");
    await assertSucceeds(say("ana", "getting_worse"));
    expect(await stored()).toMatchObject({
      replyCount: 2,
      conditionUpdateCount: 1,
      latestCommunityUpdateType: "getting_worse",
    });
  });

  test("three different people close it", async () => {
    for (const uid of ["a", "b"]) {
      as(uid);
      await say(uid, "safe_now");
    }
    expect((await stored())?.status).toBe("active");
    as("c");
    await assertSucceeds(say("c", "not_found"));
    expect(await stored()).toMatchObject({ status: "resolved", resolvedBy: "System" });
  });

  test("the same person cannot close it alone", async () => {
    as("a");
    for (let i = 0; i < 4; i += 1) {
      await say("a", "safe_now");
    }
    expect(await stored()).toMatchObject({ status: "active", clearedBy: ["a"] });
  });

  test("changing your mind removes only you", async () => {
    await seed({ clearedBy: ["a", "b"] });
    as("a");
    await assertSucceeds(say("a", "still_happening"));
    expect((await stored())?.clearedBy).toEqual(["b"]);
  });

  test("an old or disputed report still takes updates", async () => {
    await seed({ moderationStatus: "under_review" }, oldReport);
    as("a");
    await assertSucceeds(say("a", "safe_now"));
    expect((await stored())?.clearedBy).toEqual(["a"]);
  });

  test("a hidden report takes no updates", async () => {
    await seed({ moderationStatus: "hidden" });
    as("owner");
    await assertFails(say("owner", "additional_info"));
  });

  test("nobody can add other people to the list or skip the report", async () => {
    const db = as("a");
    const replyRef = doc(collection(db, `${REPORT}/replies`));
    const reply = {
      message: "Checked it just now.",
      parentReplyId: null,
      updateType: "safe_now",
      moderationStatus: "visible",
      actorKey: "a",
      createdAt: serverTimestamp(),
    };
    const send = (clearedBy: string[], extra: DocumentData = {}) => {
      const batch = writeBatch(db);
      batch.set(replyRef, reply);
      batch.update(doc(db, REPORT), {
        replyCount: 1,
        conditionUpdateCount: 1,
        latestReplyId: replyRef.id,
        latestCommunityUpdateType: "safe_now",
        clearedBy,
        ...extra,
      });
      return batch.commit();
    };

    await assertFails(setDoc(replyRef, reply));
    await assertFails(
      send(["a", "x", "y"], {
        status: "resolved",
        resolvedBy: "System",
        resolvedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(send(["a"]));
  });
});

describe("accuracy votes", () => {
  test("a vote needs a confirmed email", async () => {
    asUnverified("a");
    await assertFails(vote("a", "accurate"));
    as("a");
    await assertSucceeds(vote("a", "accurate"));
    expect(await stored()).toMatchObject({ accurateCount: 1, inaccurateCount: 0 });
  });

  test("changing a vote moves it across", async () => {
    as("a");
    await vote("a", "accurate");
    await assertSucceeds(vote("a", "inaccurate"));
    await assertSucceeds(vote("a", "inaccurate"));
    expect(await stored()).toMatchObject({ accurateCount: 0, inaccurateCount: 1 });
  });

  test("a vote cannot be written without its count, or count twice", async () => {
    const db = as("a");
    const voteRef = doc(db, `${REPORT}/accuracy_votes/a`);
    const data = {
      voteType: "accurate",
      proximityStatus: "near_incident",
      actorKey: "a",
    };
    await assertFails(setDoc(voteRef, data));

    const batch = writeBatch(db);
    batch.set(voteRef, data);
    batch.update(doc(db, REPORT), {
      accurateCount: 2,
      latestAccuracyVoteAt: serverTimestamp(),
    });
    await assertFails(batch.commit());
  });

  test("nobody votes on their own report", async () => {
    const db = as("owner");
    await expect(vote("owner", "accurate")).rejects.toThrow();

    const batch = writeBatch(db);
    batch.set(doc(db, `${REPORT}/accuracy_votes/owner`), {
      voteType: "accurate",
      proximityStatus: "near_incident",
      actorKey: "owner",
    });
    batch.update(doc(db, REPORT), {
      accurateCount: 1,
      latestAccuracyVoteAt: serverTimestamp(),
    });
    await assertFails(batch.commit());
  });

  test("a majority of five marks it as disputed, and can undo that", async () => {
    await seed({ accurateCount: 2, inaccurateCount: 2 });
    as("e");
    await assertSucceeds(vote("e", "inaccurate"));
    expect((await stored())?.moderationStatus).toBe("under_review");
    as("f");
    expect(await listIds()).toEqual([REPORT_ID]);
    await assertSucceeds(vote("f", "accurate"));
    expect(await stored()).toMatchObject({
      moderationStatus: "visible",
      moderationReason: null,
    });
  });

  test("nobody can cast the deciding vote and hide what it does", async () => {
    await seed({ accurateCount: 2, inaccurateCount: 2 });
    const db = as("e");
    const batch = writeBatch(db);
    batch.set(doc(db, `${REPORT}/accuracy_votes/e`), {
      voteType: "inaccurate",
      proximityStatus: "near_incident",
      actorKey: "e",
    });
    batch.update(doc(db, REPORT), {
      inaccurateCount: 3,
      latestAccuracyVoteAt: serverTimestamp(),
    });
    await assertFails(batch.commit());
  });

  test("the crowd cannot overrule a moderator", async () => {
    await seed({ accurateCount: 2, inaccurateCount: 2, moderatedAt: new Date() });
    as("e");
    await assertSucceeds(vote("e", "inaccurate"));
    expect(await stored()).toMatchObject({
      inaccurateCount: 3,
      moderationStatus: "visible",
    });
  });

  test("an old report without counters takes votes", async () => {
    await seed({}, oldReport);
    as("a");
    await assertSucceeds(vote("a", "inaccurate"));
    expect((await stored())?.inaccurateCount).toBe(1);
  });
});

describe("photo verifications", () => {
  test.each(["valid", "invalid", "condition_update"] as const)(
    "a '%s' check is accepted, with a confirmed email only",
    async (type) => {
      asUnverified("a");
      await assertFails(verify("a", type));
      as("a");
      await assertSucceeds(verify("a", type));
    }
  );

  test("two people confirm it, one person counts once", async () => {
    as("a");
    await verify("a", "valid");
    await expect(verify("a", "valid")).rejects.toThrow();
    expect((await stored())?.verificationStatus).toBe("pending");
    as("b");
    await assertSucceeds(verify("b", "valid"));
    expect(await stored()).toMatchObject({
      verificationStatus: "verified",
      verificationCount: 2,
    });
  });

  test("an old report can be checked", async () => {
    await seed({}, oldReport);
    as("a");
    await assertSucceeds(verify("a", "invalid"));
  });

  test("a check cannot hold a position or use another name", async () => {
    const db = as("a");
    const send = (check: DocumentData, report: DocumentData = {}) => {
      const batch = writeBatch(db);
      batch.set(doc(db, `${REPORT}/verifications/a`), {
        verificationType: "valid",
        note: "I am standing right here.",
        imageUri: PHOTO,
        actorKey: "a",
        ...check,
      });
      batch.update(doc(db, REPORT), {
        evidenceCount: 1,
        verificationCount: 1,
        verifiedBy: ["a"],
        latestVerificationId: "a",
        ...report,
      });
      return batch.commit();
    };

    await assertFails(send({ latitude: -6.2, longitude: 106.8 }));
    await assertFails(send({ actorKey: "z" }));
    await assertFails(send({}, { verifiedBy: ["z"] }));
    await assertFails(send({}, { verificationStatus: "verified" }));
    await assertSucceeds(send({}));
  });
});

describe("reporting content", () => {
  test("anyone can report, a moderator can answer", async () => {
    asUnverified("ana");
    await assertSucceeds(
      createIncidentContentReport({
        targetType: "incident_report",
        targetId: REPORT_ID,
        reportId: REPORT_ID,
        reason: "spam",
        note: "",
        actorKey: "ana",
        userName: "Ana",
      })
    );
    const [ticket] = (
      await withoutRules((db) =>
        getDocs(query(collection(db, "incident_content_reports"), where("status", "==", "open")))
      )
    ).docs;
    await assertFails(
      dismissIncidentContentReport({ contentReportId: ticket.id, reviewedBy: "ana" })
    );
    await assertFails(deleteDoc(doc(as("ana"), ticket.ref.path)));
    asModerator();
    await assertSucceeds(
      dismissIncidentContentReport({ contentReportId: ticket.id, reviewedBy: "mod" })
    );
  });
});
