import { connectAuthEmulator, type Auth } from "firebase/auth";
import { connectFirestoreEmulator, type Firestore } from "firebase/firestore";

import { firebaseEmulatorHost } from "../config/env";

/** For development only. The ports are the ones in firebase.json. */
export const connectEmulators = (auth: Auth, db: Firestore) => {
  if (!firebaseEmulatorHost) {
    return;
  }

  connectAuthEmulator(auth, `http://${firebaseEmulatorHost}:9099`, {
    disableWarnings: true,
  });
  connectFirestoreEmulator(db, firebaseEmulatorHost, 8080);
};
