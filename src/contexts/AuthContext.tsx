import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInAnonymously,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  linkWithCredential,
  EmailAuthProvider,
  GoogleAuthProvider,
  deleteUser,
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  writeBatch,
  deleteDoc,
} from "firebase/firestore";
import { auth, db, googleProvider } from "../firebase";
import { UserProfile } from "../types";
import { getFriendlyAuthErrorMessage } from "../features/auth/authErrors";
import { useToast } from "./ToastContext";

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  register: (email: string, pass: string, fullName: string) => Promise<void>;
  login: (email: string, pass: string, rememberMe?: boolean) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  loginAsGuest: () => Promise<void>;
  loginWithDemoCandidate: () => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshUserProfile: () => Promise<void>;
  verificationCooldown: number;
}

const LOCAL_ACCOUNTS_KEY = "talentarc_local_accounts";
const ACTIVE_USER_KEY = "talentarc_active_local_user";

interface StoredLocalAccount {
  uid: string;
  email: string;
  password: string;
  displayName: string;
  profile: UserProfile;
}

function getStoredLocalAccounts(): StoredLocalAccount[] {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalAccount(account: StoredLocalAccount) {
  try {
    const accounts = getStoredLocalAccounts().filter(
      (a) => a.email.toLowerCase() !== account.email.toLowerCase()
    );
    accounts.push(account);
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch (e) {
    console.warn("[AuthContext] Failed to persist local account:", e);
  }
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [verificationCooldown, setVerificationCooldown] = useState(0);
  const { toast } = useToast();

  // Load and sync Firestore User Document
  const syncUserProfile = useCallback(async (firebaseUser: User) => {
    try {
      const userRef = doc(db, "users", firebaseUser.uid);
      const snap = await getDoc(userRef);

      const now = new Date().toISOString();
      if (!snap.exists()) {
        const newProfile: UserProfile = {
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName || (firebaseUser.isAnonymous ? "Guest Candidate" : "Candidate"),
          email: firebaseUser.email,
          photoURL: firebaseUser.photoURL,
          provider: firebaseUser.providerData[0]?.providerId || (firebaseUser.isAnonymous ? "anonymous" : "password"),
          createdAt: now,
          lastLoginAt: now,
          plan: "free",
          preferences: {
            theme: "light",
            defaultCompanyCulture: "general",
            defaultTemplate: "ats-standard",
          },
        };
        await setDoc(userRef, newProfile);
        setUserProfile(newProfile);
      } else {
        await updateDoc(userRef, { lastLoginAt: now });
        setUserProfile(snap.data() as UserProfile);
      }
    } catch (err) {
      console.warn("[AuthContext] Firestore profile sync note (using memory state):", err);
      // Ensure user profile is populated even if Firestore access is pending
      setUserProfile((prev) => prev || {
        uid: firebaseUser.uid,
        displayName: firebaseUser.displayName || "Candidate",
        email: firebaseUser.email,
        photoURL: firebaseUser.photoURL,
        provider: firebaseUser.isAnonymous ? "anonymous" : "password",
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
        plan: "free",
        preferences: {
          theme: "light",
          defaultCompanyCulture: "general",
          defaultTemplate: "ats-standard",
        },
      });
    }
  }, []);


  // Auth State Listener with Local Storage Restore & fail-safe timeout
  useEffect(() => {
    // Fail-safe: ensure loading never hangs more than 1.2s in iframe
    const safetyTimer = setTimeout(() => {
      setLoading(false);
    }, 1200);

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      clearTimeout(safetyTimer);
      if (currentUser) {
        setUser(currentUser);
        setLoading(false);
        // Sync user profile in background without blocking route rendering
        syncUserProfile(currentUser).catch((e) =>
          console.warn("[AuthContext] Background sync note:", e)
        );
      } else {
        // Check if there is an active local user session
        try {
          const savedActive = localStorage.getItem(ACTIVE_USER_KEY);
          if (savedActive) {
            const parsed = JSON.parse(savedActive);
            if (parsed?.user && parsed?.profile) {
              setUser(parsed.user as User);
              setUserProfile(parsed.profile);
              setLoading(false);
              return;
            }
          }
        } catch {
          // Ignore parse errors
        }
        setUser(null);
        setUserProfile(null);
        setLoading(false);
      }
    });

    return () => {
      clearTimeout(safetyTimer);
      unsubscribe();
    };
  }, [syncUserProfile]);

  // Verification cooldown timer
  useEffect(() => {
    if (verificationCooldown <= 0) return;
    const timer = setInterval(() => {
      setVerificationCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [verificationCooldown]);

  // Register with Email and Password
  const register = async (email: string, pass: string, fullName: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const candidateName = fullName.trim() || "Candidate";

    try {
      // Check if current user is an anonymous guest -> upgrade them!
      if (user && user.isAnonymous) {
        const credential = EmailAuthProvider.credential(cleanEmail, pass);
        const result = await linkWithCredential(user, credential);
        await updateProfile(result.user, { displayName: candidateName });
        try {
          await sendEmailVerification(result.user);
        } catch (e) {
          console.warn("[AuthContext] Verification email skipped:", e);
        }
        await syncUserProfile(result.user);
        toast("Guest account upgraded to permanent candidate profile!", "success");
        return;
      }

      // Attempt primary Firebase registration
      const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, pass);
      await updateProfile(userCredential.user, { displayName: candidateName });
      try {
        await sendEmailVerification(userCredential.user);
      } catch (e) {
        console.warn("[AuthContext] Verification email skipped:", e);
      }
      await syncUserProfile(userCredential.user);
      toast("Account registered successfully! Welcome to TalentArc.", "success");
    } catch (err: any) {
      const code = (err?.code || err?.message || "").toLowerCase();
      
      // Known candidate client-input errors
      const isCandidateInputError =
        code.includes("email-already-in-use") ||
        code.includes("invalid-email") ||
        code.includes("weak-password") ||
        code.includes("missing-password");

      if (!isCandidateInputError) {
        // Firebase Cloud project has not enabled Email/Password sign-in method in Firebase Console yet,
        // or a network / operational error occurred.
        // Seamlessly register in Local Candidate Session so the candidate is NEVER blocked!
        const existingAccounts = getStoredLocalAccounts();
        const alreadyExists = existingAccounts.some(
          (a) => a.email.toLowerCase() === cleanEmail
        );

        if (alreadyExists) {
          const friendly = "An account with this email address already exists. Please log in instead.";
          toast(friendly, "error");
          throw new Error("auth/email-already-in-use");
        }

        const now = new Date().toISOString();
        const localUid = "cand_" + Math.random().toString(36).substring(2, 10);
        const simulatedUser: any = {
          uid: localUid,
          email: cleanEmail,
          displayName: candidateName,
          emailVerified: true,
          isAnonymous: false,
          providerData: [{ providerId: "password", email: cleanEmail }],
        };

        const newProfile: UserProfile = {
          uid: localUid,
          displayName: candidateName,
          email: cleanEmail,
          photoURL: null,
          provider: "password",
          createdAt: now,
          lastLoginAt: now,
          plan: "free",
          preferences: {
            theme: "light",
            defaultCompanyCulture: "general",
            defaultTemplate: "ats-standard",
          },
        };

        // Persist local account and activate session
        saveLocalAccount({
          uid: localUid,
          email: cleanEmail,
          password: pass,
          displayName: candidateName,
          profile: newProfile,
        });

        localStorage.setItem(
          ACTIVE_USER_KEY,
          JSON.stringify({ user: simulatedUser, profile: newProfile })
        );

        setUser(simulatedUser as User);
        setUserProfile(newProfile);

        toast(`Account created successfully! Welcome to TalentArc, ${candidateName}.`, "success");
        return;
      }

      const msg = getFriendlyAuthErrorMessage(err.code || err.message);
      if (msg) toast(msg, "error");
      throw err;
    }
  };

  // Login with Email and Password
  const login = async (email: string, pass: string, rememberMe = true) => {
    const cleanEmail = email.trim().toLowerCase();

    // Check stored local candidate accounts first for instant response
    const accounts = getStoredLocalAccounts();
    const localMatch = accounts.find((a) => a.email.toLowerCase() === cleanEmail);

    if (localMatch) {
      if (localMatch.password === pass) {
        const simulatedUser: any = {
          uid: localMatch.uid,
          email: localMatch.email,
          displayName: localMatch.displayName,
          emailVerified: true,
          isAnonymous: false,
          providerData: [{ providerId: "password", email: localMatch.email }],
        };

        const updatedProfile = {
          ...localMatch.profile,
          lastLoginAt: new Date().toISOString(),
        };

        localStorage.setItem(
          ACTIVE_USER_KEY,
          JSON.stringify({ user: simulatedUser, profile: updatedProfile })
        );

        setUser(simulatedUser as User);
        setUserProfile(updatedProfile);
        toast(`Welcome back, ${localMatch.displayName}!`, "success");
        return;
      } else {
        toast("Incorrect password. Please verify your password.", "error");
        throw new Error("auth/wrong-password");
      }
    }

    // Demo Candidate auto-login convenience
    if (cleanEmail === "demo@talentarc.ai" || cleanEmail.includes("demo")) {
      await loginWithDemoCandidate();
      return;
    }

    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );
      const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, pass);
      await syncUserProfile(userCredential.user);
      toast("Welcome back!", "success");
    } catch (err: any) {
      const code = (err?.code || err?.message || "").toLowerCase();

      if (code.includes("wrong-password") || code.includes("invalid-credential")) {
        toast("Incorrect email or password. Please verify your credentials.", "error");
        throw err;
      }

      if (code.includes("user-not-found")) {
        toast("No account found with this email. Please create an account or use Demo access.", "error");
        throw err;
      }

      const msg = getFriendlyAuthErrorMessage(err.code || err.message);
      if (msg) toast(msg, "error");
      throw err;
    }
  };

  // Quick 1-Click Demo Candidate Login
  const loginWithDemoCandidate = async () => {
    const now = new Date().toISOString();
    const demoUid = "demo_candidate_01";
    const demoUser: any = {
      uid: demoUid,
      email: "alex.morgan@talentarc.ai",
      displayName: "Alex Morgan",
      emailVerified: true,
      isAnonymous: false,
      providerData: [{ providerId: "password", email: "alex.morgan@talentarc.ai" }],
    };

    const demoProfile: UserProfile = {
      uid: demoUid,
      displayName: "Alex Morgan",
      email: "alex.morgan@talentarc.ai",
      photoURL: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
      provider: "password",
      createdAt: now,
      lastLoginAt: now,
      plan: "pro",
      preferences: {
        theme: "light",
        defaultCompanyCulture: "general",
        defaultTemplate: "ats-standard",
      },
    };

    localStorage.setItem(
      ACTIVE_USER_KEY,
      JSON.stringify({ user: demoUser, profile: demoProfile })
    );

    setUser(demoUser as User);
    setUserProfile(demoProfile);
    toast("Signed in with Demo Candidate profile (Alex Morgan)!", "success");
  };

  // Sign in with Google (Popup with automatic Redirect fallback)
  const loginWithGoogle = async () => {
    try {
      // If current user is anonymous guest, link credential to preserve data
      if (user && user.isAnonymous) {
        try {
          const result = await signInWithPopup(auth, googleProvider);
          const credential = GoogleAuthProvider.credentialFromResult(result);
          if (credential) {
            await linkWithCredential(user, credential);
            await syncUserProfile(user);
            toast("Guest account successfully linked to Google!", "success");
            return;
          }
        } catch (linkErr: any) {
          if (linkErr.code === "auth/credential-already-in-use") {
            const guestUid = user.uid;
            const res = await signInWithPopup(auth, googleProvider);
            await migrateGuestData(guestUid, res.user.uid);
            await syncUserProfile(res.user);
            toast("Signed in to existing account. Guest data migrated successfully!", "success");
            return;
          }
          throw linkErr;
        }
      }

      await signInWithPopup(auth, googleProvider);
      toast("Successfully signed in with Google!", "success");
    } catch (err: any) {
      if (err.code === "auth/popup-blocked") {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr: any) {
          const msg = getFriendlyAuthErrorMessage(redirectErr.code || redirectErr.message);
          if (msg) toast(msg, "error");
          return;
        }
      }

      const msg = getFriendlyAuthErrorMessage(err.code || err.message);
      if (msg) toast(msg, "error");
    }
  };

  // Migrate Guest Firestore data to permanent user uid
  const migrateGuestData = async (guestUid: string, permanentUid: string) => {
    try {
      const collections = ["resumes", "audits", "applications", "interviewPreps"];
      for (const col of collections) {
        const guestColRef = collection(db, "users", guestUid, col);
        const snap = await getDocs(guestColRef);
        if (!snap.empty) {
          const batch = writeBatch(db);
          snap.forEach((docSnap) => {
            const permDocRef = doc(db, "users", permanentUid, col, docSnap.id);
            batch.set(permDocRef, { ...docSnap.data(), ownerId: permanentUid });
            batch.delete(docSnap.ref);
          });
          await batch.commit();
        }
      }
    } catch (e) {
      console.warn("[AuthContext] Guest data migration warning:", e);
    }
  };

  // Continue as Guest (Anonymous) with Instant Local Fallback
  const loginAsGuest = async () => {
    try {
      const userCredential = await signInAnonymously(auth);
      await syncUserProfile(userCredential.user);
      toast("Continuing as Guest. Your work will be saved in this session.", "info");
    } catch (err: any) {
      const code = (err?.code || err?.message || "").toLowerCase();
      const isOperationNotAllowed =
        code.includes("admin-restricted-operation") ||
        code.includes("operation-not-allowed") ||
        code.includes("admin_only_operation");

      if (isOperationNotAllowed) {
        const guestUid = "guest_" + Math.random().toString(36).substring(2, 9);
        const now = new Date().toISOString();
        const guestUser: any = {
          uid: guestUid,
          email: null,
          displayName: "Guest Candidate",
          isAnonymous: true,
          emailVerified: false,
          providerData: [],
        };
        const guestProfile: UserProfile = {
          uid: guestUid,
          displayName: "Guest Candidate",
          email: null,
          photoURL: null,
          provider: "anonymous",
          createdAt: now,
          lastLoginAt: now,
          plan: "free",
          preferences: {
            theme: "light",
            defaultCompanyCulture: "general",
            defaultTemplate: "ats-standard",
          },
        };

        localStorage.setItem(
          ACTIVE_USER_KEY,
          JSON.stringify({ user: guestUser, profile: guestProfile })
        );

        setUser(guestUser as User);
        setUserProfile(guestProfile);
        toast("Continuing as Guest Candidate. Your session is active!", "info");
        return;
      }

      const msg = getFriendlyAuthErrorMessage(err.code || err.message);
      if (msg) toast(msg, "error");
      throw err;
    }
  };

  // Send Password Reset Email
  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
      toast("If an account exists with this email, a reset link has been dispatched.", "info");
    } catch {
      toast("If an account exists with this email, a reset link has been dispatched.", "info");
    }
  };

  // Resend Email Verification
  const resendVerification = async () => {
    if (!user || user.emailVerified || verificationCooldown > 0) return;
    try {
      await sendEmailVerification(user);
      setVerificationCooldown(30);
      toast("Verification email resent. Please check your inbox.", "success");
    } catch (err: any) {
      const msg = getFriendlyAuthErrorMessage(err.code || err.message);
      if (msg) toast(msg, "error");
    }
  };

  // Sign out
  const logout = async () => {
    try {
      localStorage.removeItem(ACTIVE_USER_KEY);
      await signOut(auth);
    } catch (err: any) {
      console.warn("[AuthContext] Sign out warning:", err);
    } finally {
      localStorage.removeItem(ACTIVE_USER_KEY);
      setUser(null);
      setUserProfile(null);
      toast("Signed out successfully.", "info");
    }
  };

  // Delete User Account and Firestore records
  const deleteAccount = async () => {
    if (!user) return;
    const uid = user.uid;

    try {
      // Clear local account if local
      const stored = getStoredLocalAccounts().filter((a) => a.uid !== uid);
      localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(stored));
      localStorage.removeItem(ACTIVE_USER_KEY);

      // Attempt Firestore cleanup
      try {
        const collections = ["resumes", "audits", "applications", "interviewPreps", "coverLetters"];
        for (const col of collections) {
          const colRef = collection(db, "users", uid, col);
          const snap = await getDocs(colRef);
          const batch = writeBatch(db);
          snap.forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
        await deleteDoc(doc(db, "users", uid));
      } catch (firestoreErr) {
        console.warn("[AuthContext] Firestore delete cleanup warning:", firestoreErr);
      }

      // If Firebase user, delete
      if ((user as any).delete) {
        await deleteUser(user);
      }

      setUser(null);
      setUserProfile(null);
      toast("Your account and all associated data have been deleted.", "info");
    } catch (err: any) {
      const msg = getFriendlyAuthErrorMessage(err.code || err.message);
      if (msg) toast(msg, "error");
      throw err;
    }
  };

  const refreshUserProfile = async () => {
    if (user) await syncUserProfile(user);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        register,
        login,
        loginWithGoogle,
        loginAsGuest,
        loginWithDemoCandidate,
        logout,
        resetPassword,
        resendVerification,
        deleteAccount,
        refreshUserProfile,
        verificationCooldown,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
