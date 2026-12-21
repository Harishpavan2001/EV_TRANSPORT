import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';

import { auth, db } from '../../config/firebase';
import { fetchUserProfile } from '@/services/firestoreService';
import type { UserProfile, UserRole } from '@/types/models';
import { generateCustomerId, getFirebaseErrorMessage } from '@/utils/idGenerator';

interface RegisterCustomerInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  deferRedirect?: boolean;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  initializing: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  registerCustomer: (input: RegisterCustomerInput) => Promise<UserProfile>;
  activatePendingSession: (firebaseUser: User | null, userProfile: UserProfile) => void;
  sendPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const VALID_ROLES = new Set<UserRole>(['customer', 'dealer', 'company']);

function isValidRole(role: unknown): role is UserRole {
  return typeof role === 'string' && VALID_ROLES.has(role as UserRole);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [initializing, setInitializing] = useState(true);
  const verifyingRef = useRef(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (verifyingRef.current) {
        return;
      }

      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setInitializing(false);
        return;
      }

      try {
        const fetchedProfile = await fetchUserProfile(firebaseUser.uid);
        if (!fetchedProfile || !isValidRole(fetchedProfile.role)) {
          // Account exists in Auth but missing or has invalid role in Firestore
          await signOut(auth);
          setUser(null);
          setProfile(null);
        } else {
          setUser(firebaseUser);
          setProfile(fetchedProfile);
        }
      } catch {
        setUser(null);
        setProfile(null);
      } finally {
        setInitializing(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<UserProfile> => {
    verifyingRef.current = true;
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      await credential.user.getIdToken(true);
      const fetchedProfile = await fetchUserProfile(credential.user.uid);

      if (!fetchedProfile) {
        await signOut(auth);
        throw new Error(
          'Your account profile was not found in Firestore. Please contact the EV CARE administrator.'
        );
      }

      if (!isValidRole(fetchedProfile.role)) {
        await signOut(auth);
        throw new Error(
          `Your account has an invalid role ("${String(fetchedProfile.role)}"). Dashboard access is denied. Please contact the EV CARE administrator.`
        );
      }

      setUser(credential.user);
      setProfile(fetchedProfile);
      return fetchedProfile;
    } catch (error) {
      throw new Error(getFirebaseErrorMessage(error));
    } finally {
      verifyingRef.current = false;
      setInitializing(false);
    }
  }, []);

  const registerCustomer = useCallback(
    async ({
      fullName,
      email,
      phone,
      password,
      deferRedirect = false,
    }: RegisterCustomerInput): Promise<UserProfile> => {
      verifyingRef.current = true;
      let createdAuthUser: User | null = null;
      try {
        const trimmedName = fullName.trim();
        const trimmedEmail = email.trim().toLowerCase();
        const trimmedPhone = phone.trim();

        const credential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        createdAuthUser = credential.user;

        await updateProfile(credential.user, { displayName: trimmedName });
        // Ensure the fresh ID token is attached before Firestore validates request.auth
        await credential.user.getIdToken(true);

        const customerId = generateCustomerId();
        const userDocData = {
          uid: credential.user.uid,
          fullName: trimmedName,
          email: trimmedEmail,
          phone: trimmedPhone,
          role: 'customer' as const,
          customerId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        await setDoc(doc(db, 'users', credential.user.uid), userDocData);

        const createdProfile: UserProfile = {
          uid: credential.user.uid,
          role: 'customer',
          fullName: trimmedName,
          email: trimmedEmail,
          phone: trimmedPhone,
          customerId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        if (!deferRedirect) {
          setUser(credential.user);
          setProfile(createdProfile);
        }
        return createdProfile;
      } catch (error) {
        // Roll back the orphaned Firebase Auth user if Firestore profile save fails
        // (e.g. permission-denied), so the user can retry with the same email cleanly.
        if (createdAuthUser) {
          try {
            await deleteUser(createdAuthUser);
          } catch {
            await signOut(auth).catch(() => {});
          }
        }
        throw new Error(getFirebaseErrorMessage(error));
      } finally {
        verifyingRef.current = false;
        setInitializing(false);
      }
    },
    []
  );

  const activatePendingSession = useCallback(
    (firebaseUser: User | null, userProfile: UserProfile) => {
      setUser(firebaseUser ?? auth.currentUser);
      setProfile(userProfile);
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<void> => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      throw new Error(getFirebaseErrorMessage(error));
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    verifyingRef.current = true;
    try {
      await signOut(auth);
      setUser(null);
      setProfile(null);
    } finally {
      verifyingRef.current = false;
    }
  }, []);

  const refreshProfile = useCallback(async (): Promise<void> => {
    if (!auth.currentUser) return;
    const fetched = await fetchUserProfile(auth.currentUser.uid);
    if (fetched) setProfile(fetched);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      initializing,
      login,
      registerCustomer,
      activatePendingSession,
      sendPasswordReset,
      logout,
      refreshProfile,
    }),
    [
      user,
      profile,
      initializing,
      login,
      registerCustomer,
      activatePendingSession,
      sendPasswordReset,
      logout,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
