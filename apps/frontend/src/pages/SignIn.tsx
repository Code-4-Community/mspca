import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Checkbox, Field, Flex, Stack, Text } from '@chakra-ui/react';
import { LockKeyhole, Mail } from 'lucide-react';
import { useAuthenticator } from '@aws-amplify/ui-react';
import { signIn, signOut } from 'aws-amplify/auth';

import { useCurrentUser } from '../auth/userContext';
import {
  BLOCKED_ACCOUNT_MESSAGES,
  DEFAULT_SIGN_IN_ERROR_MESSAGE,
  getSignInErrorMessage,
  isUserNotConfirmedError,
} from '../auth/signInErrors';
import AuthLayout from '../components/auth/AuthLayout';
import {
  AuthErrorText,
  AuthHeader,
  AuthInput,
  AuthLink,
  PrimaryButton,
  SecondaryButton,
} from '../components/auth/AuthElements';
import { ROUTES } from '../routes';

/**
 * Email and password sign-in, built from the Lo-Fi. Remember me, forgot
 * password, and create account are shown but not implemented yet.
 */
const SignIn: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { authStatus } = useAuthenticator((context) => [context.authStatus]);
  const { currentUser, loading, blockedReason } = useCurrentUser();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const locationState = location.state as {
    from?: string;
    email?: string;
    notice?: string;
  } | null;

  const [email, setEmail] = useState(locationState?.email ?? '');
  // A blocked user (inactive, or awaiting approval) got past Cognito but not
  // /api/auth/me, so sign them out. While they're still signed in, the message
  // comes straight from blockedReason (see shownError below). Signing out
  // resets it, so the message is copied into error state once sign-out
  // settles, keeping it on screen afterwards.
  useEffect(() => {
    if (!blockedReason) return;
    const message = BLOCKED_ACCOUNT_MESSAGES[blockedReason];
    signOut()
      .catch((err) => console.error('Failed to sign out', err))
      .finally(() => setError(message));
  }, [blockedReason]);

  // Once the user is loaded, go back to the page they were trying to reach.
  if (currentUser) {
    const from = (location.state as { from?: string } | null)?.from ?? '/';
    return <Navigate to={from} replace />;
  }

  // Cognito accepted the sign-in, but /api/auth/me couldn't load the user
  // (e.g. they have no role, or no matching record).
  const accountMissing =
    authStatus === 'authenticated' &&
    !loading &&
    currentUser === null &&
    blockedReason === null;
  const checkingAccount = authStatus === 'authenticated' && loading;
  const shownError = blockedReason
    ? BLOCKED_ACCOUNT_MESSAGES[blockedReason]
    : error;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    // Stops the browser from reloading the page, its default for forms.
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    const trimmedEmail = email.trim();
    const from = (location.state as { from?: string } | null)?.from;

    // Unconfirmed users verify their email first, then come back to sign in.
    const goToConfirmEmail = () =>
      navigate(ROUTES.CONFIRM_EMAIL, { state: { email: trimmedEmail, from } });

    try {
      const { nextStep } = await signIn({ username: trimmedEmail, password });

      switch (nextStep.signInStep) {
        case 'DONE':
          // authStatus changes, the user context loads /api/auth/me, and the
          // redirect at the top of this component takes over.
          break;
        case 'CONFIRM_SIGN_UP':
          goToConfirmEmail();
          break;
        case 'RESET_PASSWORD':
          navigate(ROUTES.RESET_PASSWORD, { state: { email: trimmedEmail } });
          break;
        default:
          // Other steps (e.g. MFA, or a new password required for
          // admin-created users) aren't supported yet.
          setError(DEFAULT_SIGN_IN_ERROR_MESSAGE);
      }
    } catch (err) {
      if (isUserNotConfirmedError(err)) {
        goToConfirmEmail();
        return;
      }
      setError(getSignInErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (err) {
      // TODO: replace with an error toast once we have one.
      console.error('Failed to sign out', err);
    }
  };

  return (
    <AuthLayout>
      <Stack gap="12">
        <AuthHeader
          title="Sign in"
          description="Enter your email and password to bring home an animal in need"
        />

        {accountMissing ? (
          <Stack gap="4">
            <AuthErrorText>
              An error signing you in has occurred, please contact an MSPCA
              staff member.
            </AuthErrorText>
            <SecondaryButton onClick={handleSignOut}>Sign out</SecondaryButton>
          </Stack>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <Stack gap="12">
              <Stack gap="4">
                <Stack gap="2">
                  {shownError ? (
                    <AuthErrorText>{shownError}</AuthErrorText>
                  ) : (
                    locationState?.notice && (
                      <Text
                        role="status"
                        textStyle="xs"
                        fontWeight="medium"
                        color="fg.success"
                      >
                        {locationState.notice}
                      </Text>
                    )
                  )}
                  <Stack gap="4">
                    <Field.Root invalid={shownError !== null}>
                      <AuthInput
                        icon={<Mail size={16} strokeWidth={1.5} aria-hidden />}
                        type="email"
                        autoComplete="email"
                        placeholder="Email"
                        aria-label="Email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                      />
                    </Field.Root>
                    <Field.Root invalid={shownError !== null}>
                      <AuthInput
                        icon={
                          <LockKeyhole
                            size={16}
                            strokeWidth={1.5}
                            aria-hidden
                          />
                        }
                        type="password"
                        autoComplete="current-password"
                        placeholder="Password"
                        aria-label="Password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                      />
                    </Field.Root>
                  </Stack>
                </Stack>

                <Flex justify="space-between" align="center">
                  {/* TODO: remember me isn't wired up yet; Amplify needs device tracking for it. */}
                  <Checkbox.Root size="sm">
                    <Checkbox.HiddenInput />
                    <Checkbox.Control
                      bg="gray.0"
                      borderColor="gray.200"
                      borderRadius="2px"
                      _checked={{ bg: 'blue.blue3', borderColor: 'blue.blue3' }}
                    />
                    <Checkbox.Label
                      textStyle="xs"
                      fontWeight="medium"
                      color="neutrals.black"
                    >
                      Remember me
                    </Checkbox.Label>
                  </Checkbox.Root>
                  <AuthLink to={ROUTES.RESET_PASSWORD}>
                    Forgot password
                  </AuthLink>
                </Flex>
              </Stack>

              <Stack gap="4">
                <PrimaryButton
                  type="submit"
                  loading={submitting || checkingAccount}
                >
                  Log in
                </PrimaryButton>
                {/* TODO: link to the create account flow. */}
                <SecondaryButton type="button">Create Account</SecondaryButton>
              </Stack>
            </Stack>
          </form>
        )}
      </Stack>
    </AuthLayout>
  );
};

export default SignIn;
