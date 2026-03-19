/**
 * Better Auth server configuration.
 *
 * Central auth config connecting Better Auth to the existing Drizzle/SQLite database.
 * Provides email/password authentication, Google OAuth, email verification via Resend,
 * and 30-day sessions with cookie caching.
 *
 * Imported by:
 * - src/app/api/auth/[...all]/route.ts (catch-all handler)
 * - src/lib/auth-helpers.ts (requireAuth)
 */
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { getDb } from './db';
import * as schema from './db/schema';
import { Resend } from 'resend';
import { buildVerificationEmailHTML } from './email/verification-template';

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(getDb(), {
    provider: 'sqlite',
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    autoSignIn: false, // Must verify email first
  },
  user: {
    changeEmail: {
      enabled: true,
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      const apiKey = process.env.RESEND_API_KEY;
      if (!apiKey) {
        console.warn(
          '[auth] RESEND_API_KEY not set — skipping verification email.',
          `Verification URL for ${user.email}: ${url}`
        );
        return;
      }

      const resend = new Resend(apiKey);
      const { error } = await resend.emails.send({
        from: 'ResumeForge <noreply@resumeforge.dev>',
        to: user.email,
        subject: 'Verify your email - ResumeForge',
        html: buildVerificationEmailHTML(url),
      });

      if (error) {
        console.error('[auth] Failed to send verification email:', error);
      }
    },
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      prompt: 'select_account',
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24 * 2, // Refresh every 2 days of activity
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // 5-minute cache to reduce DB hits
    },
  },
  plugins: [nextCookies()],
});
