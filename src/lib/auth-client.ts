'use client';

/**
 * Client-side auth hooks for React components.
 *
 * Provides typed hooks and functions for session state,
 * login, signup, logout, and email verification.
 *
 * Usage:
 *   import { useSession, signIn, signUp, signOut } from '@/lib/auth-client';
 */
import { createAuthClient } from 'better-auth/react';

const getBaseURL = () => {
  if (typeof window !== 'undefined') {
    return process.env.NEXT_PUBLIC_APP_URL ?? window.location.origin;
  }
  return process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
};

export const {
  useSession,
  signIn,
  signUp,
  signOut,
  sendVerificationEmail,
} = createAuthClient({
  baseURL: getBaseURL(),
});
