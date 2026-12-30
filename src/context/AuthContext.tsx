"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db, googleProvider } from "@/lib/firebase";
import { isAdminEmail } from "@/lib/siteSettings";

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  phone: string;
  district: string;
  address: string;
  notes: string;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  saveUserProfile: (updates: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const userRef = doc(db, "users", firebaseUser.uid);
          const snap = await getDoc(userRef);

          if (snap.exists()) {
            const data = snap.data();
            setProfile({
              uid: firebaseUser.uid,
              displayName: data.displayName || firebaseUser.displayName || "",
              email: data.email || firebaseUser.email || "",
              photoURL: data.photoURL || firebaseUser.photoURL || "",
              phone: data.phone || "",
              district: data.district || "Dhaka (Inside City - ৳60 Delivery)",
              address: data.address || "",
              notes: data.notes || "",
            });
          } else {
            const initialProfile: UserProfile = {
              uid: firebaseUser.uid,
              displayName: firebaseUser.displayName || "",
              email: firebaseUser.email || "",
              photoURL: firebaseUser.photoURL || "",
              phone: "",
              district: "Dhaka (Inside City - ৳60 Delivery)",
              address: "",
              notes: "",
            };
            await setDoc(userRef, {
              ...initialProfile,
              cartItems: [],
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            setProfile(initialProfile);
          }
        } catch (err) {
          console.error("Failed to load Firestore user profile:", err);
          setProfile({
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName || "",
            email: firebaseUser.email || "",
            photoURL: firebaseUser.photoURL || "",
            phone: "",
            district: "Dhaka (Inside City - ৳60 Delivery)",
            address: "",
            notes: "",
          });
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
        await signInWithRedirect(auth, googleProvider);
      } else {
        throw err;
      }
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const saveUserProfile = useCallback(
    async (updates: Partial<UserProfile>) => {
      if (!user) return;
      const merged: UserProfile = {
        uid: user.uid,
        displayName: updates.displayName ?? profile?.displayName ?? user.displayName ?? "",
        email: updates.email ?? profile?.email ?? user.email ?? "",
        photoURL: updates.photoURL ?? profile?.photoURL ?? user.photoURL ?? "",
        phone: updates.phone ?? profile?.phone ?? "",
        district: updates.district ?? profile?.district ?? "Dhaka (Inside City - ৳60 Delivery)",
        address: updates.address ?? profile?.address ?? "",
        notes: updates.notes ?? profile?.notes ?? "",
      };
      setProfile(merged);
      try {
        await setDoc(
          doc(db, "users", user.uid),
          {
            displayName: merged.displayName,
            email: merged.email,
            photoURL: merged.photoURL,
            phone: merged.phone,
            district: merged.district,
            address: merged.address,
            notes: merged.notes,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        console.error("Failed to save user profile to Firestore:", err);
      }
    },
    [user, profile]
  );

  const isAdmin = Boolean(user?.emailVerified && isAdminEmail(user.email));

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        signInWithGoogle,
        logout,
        saveUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
