"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  isSignInWithEmailLink,
  sendSignInLinkToEmail,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPopup,
} from "firebase/auth";
import { apiFetch } from "./api";

export interface FirebasePublicConfig {
  firebase_enabled: boolean;
  firebase_api_key: string;
  firebase_auth_domain: string;
  firebase_project_id: string;
  firebase_storage_bucket?: string;
  firebase_messaging_sender_id?: string;
  firebase_app_id?: string;
}

const DEFAULT_FIREBASE_CONFIG: FirebasePublicConfig = {
  firebase_enabled: true,
  firebase_api_key: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyCKRyx46EBZHOBUDJwzCvxUUBQFbOUU2fs",
  firebase_auth_domain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "test-754aa.firebaseapp.com",
  firebase_project_id: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "test-754aa",
  firebase_storage_bucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "test-754aa.firebasestorage.app",
  firebase_messaging_sender_id: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "779465646220",
  firebase_app_id: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:779465646220:web:5c07c0dbb3a8cf1fcd5ba9",
};

const MAGIC_EMAIL_STORAGE_KEY = "netcoder_firebase_magic_email";

export async function fetchFirebasePublicConfig(): Promise<FirebasePublicConfig> {
  try {
    const res = await apiFetch<{ data: Record<string, string> }>("/settings/public", { noCache: true });
    const d = res.data || {};
    const apiKey = d.firebase_api_key || DEFAULT_FIREBASE_CONFIG.firebase_api_key;
    const projectId = d.firebase_project_id || DEFAULT_FIREBASE_CONFIG.firebase_project_id;
    const authDomain = d.firebase_auth_domain || DEFAULT_FIREBASE_CONFIG.firebase_auth_domain;
    const appId = d.firebase_app_id || DEFAULT_FIREBASE_CONFIG.firebase_app_id;
    const enabled =
      d.firebase_enabled !== undefined
        ? d.firebase_enabled === "true" && Boolean(apiKey && projectId)
        : Boolean(apiKey && projectId);

    return {
      firebase_enabled: enabled,
      firebase_api_key: apiKey,
      firebase_auth_domain: authDomain,
      firebase_project_id: projectId,
      firebase_storage_bucket: DEFAULT_FIREBASE_CONFIG.firebase_storage_bucket,
      firebase_messaging_sender_id: DEFAULT_FIREBASE_CONFIG.firebase_messaging_sender_id,
      firebase_app_id: appId,
    };
  } catch {
    return DEFAULT_FIREBASE_CONFIG;
  }
}

function getFirebaseApp(cfg: FirebasePublicConfig): FirebaseApp {
  if (!cfg.firebase_api_key || !cfg.firebase_project_id) {
    throw new Error("Firebase is not configured. Add Firebase config in Admin Dashboard.");
  }

  if (getApps().length > 0) {
    return getApp();
  }

  return initializeApp({
    apiKey: cfg.firebase_api_key,
    authDomain: cfg.firebase_auth_domain || `${cfg.firebase_project_id}.firebaseapp.com`,
    projectId: cfg.firebase_project_id,
    storageBucket: cfg.firebase_storage_bucket || `${cfg.firebase_project_id}.firebasestorage.app`,
    messagingSenderId: cfg.firebase_messaging_sender_id,
    appId: cfg.firebase_app_id,
  });
}

export async function signInWithFirebaseGoogle(cfg: FirebasePublicConfig, loginHint?: string): Promise<string> {
  const app = getFirebaseApp(cfg);
  const auth = getAuth(app);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({
    prompt: "select_account",
    ...(loginHint ? { login_hint: loginHint.trim() } : {}),
  });
  const cred = await signInWithPopup(auth, provider);
  return cred.user.getIdToken();
}

export async function signInWithFirebaseEmail(
  cfg: FirebasePublicConfig,
  email: string,
  password: string
): Promise<string> {
  const app = getFirebaseApp(cfg);
  const auth = getAuth(app);
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user.getIdToken();
}

export async function sendFirebaseMagicLink(cfg: FirebasePublicConfig, email: string): Promise<void> {
  const app = getFirebaseApp(cfg);
  const auth = getAuth(app);
  const cleanEmail = email.trim().toLowerCase();
  await sendSignInLinkToEmail(auth, cleanEmail, {
    url: window.location.origin + "/",
    handleCodeInApp: true,
  });
  window.localStorage.setItem(MAGIC_EMAIL_STORAGE_KEY, cleanEmail);
}

export async function completeFirebaseMagicLink(
  cfg: FirebasePublicConfig,
  fallbackEmail?: string
): Promise<{ idToken: string; email: string } | null> {
  const app = getFirebaseApp(cfg);
  const auth = getAuth(app);
  if (!isSignInWithEmailLink(auth, window.location.href)) {
    return null;
  }
  const email = window.localStorage.getItem(MAGIC_EMAIL_STORAGE_KEY) || fallbackEmail || "";
  if (!email) {
    throw new Error("Please enter your email address again to complete the Firebase email sign-in link.");
  }
  const cred = await signInWithEmailLink(auth, email, window.location.href);
  window.localStorage.removeItem(MAGIC_EMAIL_STORAGE_KEY);
  const idToken = await cred.user.getIdToken();
  return { idToken, email: cred.user.email || email };
}
