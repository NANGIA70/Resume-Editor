/**
 * Auth page component tests.
 *
 * Tests:
 * 1. Auth page renders Login and Sign Up tabs
 * 2. Google OAuth button is present
 * 3. Switching between Login and Sign Up tabs changes form content
 * 4. Verify page renders "check your email" message
 * 5. Login form shows vague error on bad credentials
 * 6. Signup form shows password validation error
 *
 * Mocks auth-client module since auth requires a running server.
 * Uses @testing-library/react for rendering and user-event for interactions.
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

/* -------------------------------------------------------------------------- */
/*  Mocks                                                                     */
/* -------------------------------------------------------------------------- */

// Mock next/navigation
const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockSearchParamsGet = vi.fn().mockReturnValue(null);

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  useSearchParams: () => ({
    get: mockSearchParamsGet,
  }),
}));

// Mock auth-client
const mockUseSession = vi.fn().mockReturnValue({ data: null, isPending: false });
const mockSignInEmail = vi.fn();
const mockSignInSocial = vi.fn();
const mockSignUpEmail = vi.fn();

vi.mock('@/lib/auth-client', () => ({
  useSession: () => mockUseSession(),
  signIn: {
    email: (...args: unknown[]) => mockSignInEmail(...args),
    social: (...args: unknown[]) => mockSignInSocial(...args),
  },
  signUp: {
    email: (...args: unknown[]) => mockSignUpEmail(...args),
  },
  signOut: vi.fn(),
  sendVerificationEmail: vi.fn(),
}));

// Mock lucide-react to avoid SVG rendering issues in test
vi.mock('lucide-react', () => ({
  Mail: ({ className }: { className?: string }) => (
    <svg data-testid="mail-icon" className={className} />
  ),
}));

/* -------------------------------------------------------------------------- */
/*  Setup                                                                     */
/* -------------------------------------------------------------------------- */

beforeEach(() => {
  vi.clearAllMocks();
  mockUseSession.mockReturnValue({ data: null, isPending: false });
});

/* -------------------------------------------------------------------------- */
/*  Auth Page Tests                                                           */
/* -------------------------------------------------------------------------- */

describe('Auth Page', () => {
  async function renderAuthPage() {
    const { AuthPageClient: AuthPage } = await import('@/app/(auth)/auth/auth-page-client');
    return render(<AuthPage />);
  }

  it('renders Login and Sign Up tabs', async () => {
    await renderAuthPage();

    expect(screen.getByRole('tab', { name: /login/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /sign up/i })).toBeInTheDocument();
  });

  it('renders Google OAuth button', async () => {
    await renderAuthPage();

    expect(
      screen.getByRole('button', { name: /continue with google/i })
    ).toBeInTheDocument();
  });

  it('shows email and password fields on Login tab by default', async () => {
    await renderAuthPage();

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /sign in/i })
    ).toBeInTheDocument();
  });

  it('switches to Sign Up form when Sign Up tab is clicked', async () => {
    const user = userEvent.setup();
    await renderAuthPage();

    // Click Sign Up tab
    await user.click(screen.getByRole('tab', { name: /sign up/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    });
    expect(
      screen.getByRole('button', { name: /create account/i })
    ).toBeInTheDocument();
  });

  it('calls signIn.social when Google button is clicked', async () => {
    const user = userEvent.setup();
    mockSignInSocial.mockResolvedValue({});
    await renderAuthPage();

    await user.click(
      screen.getByRole('button', { name: /continue with google/i })
    );

    expect(mockSignInSocial).toHaveBeenCalledWith({
      provider: 'google',
      callbackURL: '/dashboard',
    });
  });

  it('shows "Invalid email or password" on login failure', async () => {
    const user = userEvent.setup();
    mockSignInEmail.mockResolvedValue({
      error: { message: 'Wrong credentials' },
    });
    await renderAuthPage();

    // Fill in form
    await user.type(screen.getByLabelText(/email/i), 'test@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrongpassword');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/invalid email or password/i)
      ).toBeInTheDocument();
    });
  });

  it('shows password validation error for short password on signup', async () => {
    const user = userEvent.setup();
    await renderAuthPage();

    // Switch to Sign Up tab
    await user.click(screen.getByRole('tab', { name: /sign up/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    });

    // Fill in form with short password
    await user.type(screen.getByLabelText(/name/i), 'John Doe');
    // Find the email input in signup tab specifically
    const emailInputs = screen.getAllByLabelText(/email/i);
    const signupEmail = emailInputs[emailInputs.length - 1];
    await user.type(signupEmail, 'john@example.com');

    const passwordInputs = screen.getAllByLabelText(/password/i);
    const signupPassword = passwordInputs[passwordInputs.length - 1];
    await user.type(signupPassword, '1234567');

    await user.click(
      screen.getByRole('button', { name: /create account/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/password must be at least 8 characters/i)
      ).toBeInTheDocument();
    });

    // signUp should NOT have been called
    expect(mockSignUpEmail).not.toHaveBeenCalled();
  });

  it('redirects to /auth/verify after successful signup', async () => {
    const user = userEvent.setup();
    mockSignUpEmail.mockResolvedValue({ data: { user: { id: '1' } } });
    await renderAuthPage();

    // Switch to Sign Up tab
    await user.click(screen.getByRole('tab', { name: /sign up/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    });

    // Fill in valid form
    await user.type(screen.getByLabelText(/name/i), 'John Doe');
    const emailInputs = screen.getAllByLabelText(/email/i);
    await user.type(emailInputs[emailInputs.length - 1], 'john@example.com');
    const passwordInputs = screen.getAllByLabelText(/password/i);
    await user.type(passwordInputs[passwordInputs.length - 1], 'securepassword123');
    await user.click(
      screen.getByRole('button', { name: /create account/i })
    );

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/auth/verify');
    });
  });

  it('redirects authenticated users away from auth page', async () => {
    mockUseSession.mockReturnValue({
      data: { user: { id: '1', name: 'Test' } },
      isPending: false,
    });

    await renderAuthPage();

    expect(mockReplace).toHaveBeenCalledWith('/dashboard');
  });
});

/* -------------------------------------------------------------------------- */
/*  Verify Page Tests                                                         */
/* -------------------------------------------------------------------------- */

describe('Verify Page', () => {
  async function renderVerifyPage() {
    const { default: VerifyPage } = await import('@/app/(auth)/auth/verify/page');
    return render(<VerifyPage />);
  }

  it('renders "Check your email" heading', async () => {
    await renderVerifyPage();

    expect(screen.getByText(/check your email/i)).toBeInTheDocument();
  });

  it('renders verification instructions', async () => {
    await renderVerifyPage();

    expect(
      screen.getByText(/we sent a verification link/i)
    ).toBeInTheDocument();
  });

  it('renders "Back to login" link pointing to /auth', async () => {
    await renderVerifyPage();

    const link = screen.getByRole('link', { name: /back to login/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/auth');
  });

  it('renders resend verification button', async () => {
    await renderVerifyPage();

    expect(
      screen.getByRole('button', { name: /resend verification email/i })
    ).toBeInTheDocument();
  });

  it('shows confirmation message after clicking resend', async () => {
    const user = userEvent.setup();
    await renderVerifyPage();

    await user.click(
      screen.getByRole('button', { name: /resend verification email/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/you will receive a new verification link/i)
      ).toBeInTheDocument();
    });
  });
});
