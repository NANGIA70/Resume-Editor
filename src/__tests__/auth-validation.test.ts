/**
 * Auth form validation tests.
 *
 * Tests client-side validation logic used in the auth page:
 * 1. Password < 8 chars produces validation error
 * 2. Email field requires valid email format
 * 3. Name field is required on signup
 *
 * These are pure logic tests (no component rendering) that validate
 * the same rules enforced by the auth page form handlers.
 */
import { describe, it, expect } from 'vitest';

/* -------------------------------------------------------------------------- */
/*  Validation helpers (mirroring auth page form logic)                       */
/* -------------------------------------------------------------------------- */

/**
 * Validates the signup form fields. Returns an error message or null.
 * This mirrors the client-side validation in src/app/auth/page.tsx.
 */
function validateSignupForm(fields: {
  name: string;
  email: string;
  password: string;
}): string | null {
  if (!fields.name.trim()) {
    return 'Name is required';
  }
  if (!fields.email.trim()) {
    return 'Email is required';
  }
  // Basic email format check (same as browser type="email" validation)
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(fields.email)) {
    return 'Please enter a valid email address';
  }
  if (fields.password.length < 8) {
    return 'Password must be at least 8 characters';
  }
  return null;
}

/* -------------------------------------------------------------------------- */
/*  Tests                                                                     */
/* -------------------------------------------------------------------------- */

describe('Auth form validation', () => {
  describe('Password validation', () => {
    it('rejects password shorter than 8 characters', () => {
      const error = validateSignupForm({
        name: 'John Doe',
        email: 'john@example.com',
        password: '1234567',
      });
      expect(error).toBe('Password must be at least 8 characters');
    });

    it('accepts password with exactly 8 characters', () => {
      const error = validateSignupForm({
        name: 'John Doe',
        email: 'john@example.com',
        password: '12345678',
      });
      expect(error).toBeNull();
    });

    it('accepts password longer than 8 characters', () => {
      const error = validateSignupForm({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'a-very-long-password-123',
      });
      expect(error).toBeNull();
    });

    it('rejects empty password', () => {
      const error = validateSignupForm({
        name: 'John Doe',
        email: 'john@example.com',
        password: '',
      });
      expect(error).toBe('Password must be at least 8 characters');
    });
  });

  describe('Email validation', () => {
    it('rejects empty email', () => {
      const error = validateSignupForm({
        name: 'John Doe',
        email: '',
        password: '12345678',
      });
      expect(error).toBe('Email is required');
    });

    it('rejects email without @ symbol', () => {
      const error = validateSignupForm({
        name: 'John Doe',
        email: 'notanemail',
        password: '12345678',
      });
      expect(error).toBe('Please enter a valid email address');
    });

    it('rejects email without domain', () => {
      const error = validateSignupForm({
        name: 'John Doe',
        email: 'user@',
        password: '12345678',
      });
      expect(error).toBe('Please enter a valid email address');
    });

    it('rejects email without TLD', () => {
      const error = validateSignupForm({
        name: 'John Doe',
        email: 'user@domain',
        password: '12345678',
      });
      expect(error).toBe('Please enter a valid email address');
    });

    it('accepts valid email', () => {
      const error = validateSignupForm({
        name: 'John Doe',
        email: 'john@example.com',
        password: '12345678',
      });
      expect(error).toBeNull();
    });
  });

  describe('Name validation', () => {
    it('rejects empty name', () => {
      const error = validateSignupForm({
        name: '',
        email: 'john@example.com',
        password: '12345678',
      });
      expect(error).toBe('Name is required');
    });

    it('rejects whitespace-only name', () => {
      const error = validateSignupForm({
        name: '   ',
        email: 'john@example.com',
        password: '12345678',
      });
      expect(error).toBe('Name is required');
    });

    it('accepts valid name', () => {
      const error = validateSignupForm({
        name: 'Jane',
        email: 'jane@example.com',
        password: '12345678',
      });
      expect(error).toBeNull();
    });
  });

  describe('Validation priority', () => {
    it('checks name before email before password', () => {
      // All invalid -- name error should come first
      const error = validateSignupForm({
        name: '',
        email: 'bad',
        password: '123',
      });
      expect(error).toBe('Name is required');
    });

    it('checks email after name passes', () => {
      const error = validateSignupForm({
        name: 'Valid Name',
        email: 'bad',
        password: '123',
      });
      expect(error).toBe('Please enter a valid email address');
    });
  });
});
