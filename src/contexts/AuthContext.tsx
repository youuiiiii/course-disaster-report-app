import {
  type AuthCredential,
  EmailAuthProvider,
  GoogleAuthProvider,
  type User,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import type { AuthSessionResult } from "expo-auth-session";
import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Platform } from "react-native";
import { googleAuthClientIds } from "../config/env";
import { auth } from "../services/firebase";
import { deleteAllMyReports } from "../services/incidentService";
import { isUserModerator } from "../services/userRoleService";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  roleLoading: boolean;
  isModerator: boolean;
  profileRevision: number;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  updateUserProfile: (payload: {
    displayName?: string;
    photoURL?: string | null;
  }) => Promise<void>;
  logout: () => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  googleSignInAvailable: boolean;
  /** True once the person has opened the link in the confirmation email. */
  checkEmailVerified: () => Promise<boolean>;
  resendVerificationEmail: () => Promise<void>;
  /** Deletes this person's reports, then the login itself. */
  deleteAccount: (password: string | null) => Promise<void>;
};

/** Signs in with a password, or only with Google. */
export const hasPassword = (user: User | null) => {
  return Boolean(
    user?.providerData.some((provider) => provider.providerId === "password")
  );
};

WebBrowser.maybeCompleteAuthSession();

const AuthContext = createContext<AuthContextValue | null>(null);
const missingGoogleClientId = "missing-google-client-id.apps.googleusercontent.com";

export class GoogleSignInCancelled extends Error {}

const toGoogleCredential = (
  response: AuthSessionResult | null
): AuthCredential | null => {
  if (response?.type !== "success") {
    return null;
  }

  const idToken =
    response.params.id_token ?? response.authentication?.idToken ?? null;
  const accessToken =
    response.params.access_token ?? response.authentication?.accessToken;

  return idToken || accessToken
    ? GoogleAuthProvider.credential(idToken, accessToken)
    : null;
};

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [roleLoading, setRoleLoading] = useState(false);
  const [isModerator, setIsModerator] = useState(false);
  const [profileRevision, setProfileRevision] = useState(0);
  const pendingGoogleLoginRef = useRef<{
    resolve: (credential: AuthCredential) => void;
    reject: (error: Error) => void;
  } | null>(null);

  const activeGoogleClientId = Platform.select({
    android: googleAuthClientIds.android,
    ios: googleAuthClientIds.ios,
    default: googleAuthClientIds.web,
  });

  const [, googleAuthResponse, promptGoogleAuth] = Google.useIdTokenAuthRequest({
    androidClientId: googleAuthClientIds.android ?? missingGoogleClientId,
    iosClientId: googleAuthClientIds.ios ?? missingGoogleClientId,
    webClientId: googleAuthClientIds.web ?? missingGoogleClientId,
    selectAccount: true,
  });

  useEffect(() => {
    let cancelled = false;

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);

      setIsModerator(false);

      if (!currentUser) {
        setRoleLoading(false);
        return;
      }

      setRoleLoading(true);

      isUserModerator(currentUser)
        .then((moderator) => {
          if (!cancelled) {
            setIsModerator(moderator);
          }
        })
        .catch((error) => console.warn("Role lookup skipped:", error))
        .finally(() => {
          if (!cancelled) {
            setRoleLoading(false);
          }
        });
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const pendingGoogleLogin = pendingGoogleLoginRef.current;

    if (!pendingGoogleLogin || !googleAuthResponse) {
      return;
    }

    if (googleAuthResponse.type !== "success") {
      pendingGoogleLoginRef.current = null;
      pendingGoogleLogin.reject(new GoogleSignInCancelled());
      return;
    }

    pendingGoogleLoginRef.current = null;

    const credential = toGoogleCredential(googleAuthResponse);

    if (credential) {
      pendingGoogleLogin.resolve(credential);
    } else {
      pendingGoogleLogin.reject(new Error("Google did not return a token."));
    }
  }, [googleAuthResponse]);

  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const register = async (name: string, email: string, password: string) => {
    const credential = await createUserWithEmailAndPassword(
      auth,
      email.trim(),
      password
    );

    await updateProfile(credential.user, {
      displayName: name.trim(),
    });

    // The account works right away, so a failed email must not block sign-up.
    sendEmailVerification(credential.user).catch((error) => {
      console.warn("Could not send the confirmation email:", error);
    });

    setUser(credential.user);
    setProfileRevision((current) => current + 1);
  };

  const updateUserProfile: AuthContextValue["updateUserProfile"] = async (
    payload
  ) => {
    if (!auth.currentUser) {
      throw new Error("You are not logged in.");
    }

    await updateProfile(auth.currentUser, payload);
    await auth.currentUser.reload();
    setUser(auth.currentUser);
    setProfileRevision((current) => current + 1);
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setProfileRevision((current) => current + 1);
  };

  const requestGoogleCredential = useCallback(async () => {
    if (!activeGoogleClientId) {
      throw new Error("Google sign-in is not set up for this build.");
    }

    const completion = new Promise<AuthCredential>((resolve, reject) => {
      pendingGoogleLoginRef.current = { resolve, reject };
    });
    // Cancelling is reported below, so this copy of the error can be ignored.
    completion.catch(() => {});

    const promptResult = await promptGoogleAuth();

    if (promptResult.type !== "success") {
      pendingGoogleLoginRef.current = null;
      throw new GoogleSignInCancelled();
    }

    const credential = toGoogleCredential(promptResult);

    if (credential) {
      pendingGoogleLoginRef.current = null;
      return credential;
    }

    // On phones the token arrives a moment later, in googleAuthResponse.
    return completion;
  }, [activeGoogleClientId, promptGoogleAuth]);

  const loginWithGoogle = useCallback(async () => {
    await signInWithCredential(auth, await requestGoogleCredential());
  }, [requestGoogleCredential]);

  const checkEmailVerified = useCallback(async () => {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      return false;
    }

    // The rules look at the token, so check that and not only the profile.
    const token = await currentUser.getIdTokenResult();

    if (token.claims.email_verified === true) {
      return true;
    }

    await currentUser.reload();

    if (!currentUser.emailVerified) {
      return false;
    }

    await currentUser.getIdToken(true);
    return true;
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const deleteAccount = useCallback(
    async (password: string | null) => {
      const currentUser = auth.currentUser;

      if (!currentUser) {
        return;
      }

      const credential =
        password !== null && currentUser.email
          ? EmailAuthProvider.credential(currentUser.email, password)
          : await requestGoogleCredential();

      await reauthenticateWithCredential(currentUser, credential);
      await deleteAllMyReports(currentUser.uid);
      await deleteUser(currentUser);
    },
    [requestGoogleCredential]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      roleLoading,
      isModerator,
      profileRevision,
      login,
      register,
      updateUserProfile,
      logout,
      loginWithGoogle,
      googleSignInAvailable: Boolean(activeGoogleClientId),
      checkEmailVerified,
      resendVerificationEmail,
      deleteAccount,
    }),
    [
      user,
      loading,
      roleLoading,
      isModerator,
      profileRevision,
      loginWithGoogle,
      activeGoogleClientId,
      checkEmailVerified,
      resendVerificationEmail,
      deleteAccount,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
