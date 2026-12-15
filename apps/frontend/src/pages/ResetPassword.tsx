import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Field, Stack, Text } from '@chakra-ui/react';
import { Mail } from 'lucide-react';
import { confirmResetPassword, resetPassword } from 'aws-amplify/auth';

import AuthLayout from '../components/auth/AuthLayout';
import CodeInput, { CODE_LENGTH } from '../components/auth/CodeInput';
import {
  AuthErrorText,
  AuthHeader,
  AuthInput,
  PasswordInput,
  PrimaryButton,
  SecondaryButton,
  TextButton,
} from '../components/auth/AuthElements';
import { ROUTES } from '../routes';
import {
  getConfirmResetPasswordError,
  getResetPasswordErrorMessage,
} from '../auth/resetPasswordErrors';
import PasswordChecklist from '../components/auth/PasswordChecklist';
import { getPasswordRequirements } from '../auth/passwordRequirements';

/** The three screens of the reset flow, in order. */
type Step = 'email' | 'code' | 'password';

/**
 * Password reset, built from the hi-fis: enter your email, enter the code
 * Cognito emails you, then choose a new password. Amplify checks the code and
 * sets the password in one call, so the code is only checked on the last step.
 */
const ResetPassword: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  // Sign-in passes the email along when Cognito requires a reset.
  const initialEmail =
    (location.state as { email?: string } | null)?.email ?? '';

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const goToSignIn = () => navigate(ROUTES.SIGN_IN);

  const goToStep = (next: Step) => {
    setError(null);
    setNotice(null);
    setStep(next);
  };

  const handleSendCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    const trimmedEmail = email.trim();
    try {
      const { nextStep } = await resetPassword({ username: trimmedEmail });
      if (nextStep.resetPasswordStep === 'CONFIRM_RESET_PASSWORD_WITH_CODE') {
        setEmail(trimmedEmail);
        setCode('');
        goToStep('code');
      } else {
        // DONE: nothing left to do. Cognito doesn't do this for email codes,
        // but if it ever does, there's no code to enter.
        goToSignIn();
      }
    } catch (err) {
      setError(getResetPasswordErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setNotice(null);
    setCode('');
    setResending(true);
    try {
      await resetPassword({ username: email });
      setNotice('A new code has been sent');
    } catch (err) {
      setError(getResetPasswordErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  const handleCodeContinue = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    goToStep('password');
  };

  const handleSetPassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      // Checks the code and sets the password in one call.
      await confirmResetPassword({
        username: email,
        confirmationCode: code,
        newPassword,
      });
      navigate(ROUTES.SIGN_IN, {
        replace: true,
        state: {
          email,
          notice: 'Your password has been reset. Please sign in.',
        },
      });
    } catch (err) {
      const { message, backToCode } = getConfirmResetPasswordError(err);
      if (backToCode) {
        setCode('');
        goToStep('code');
      }
      // Set after goToStep, which clears the error.
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 'email') {
    return (
      <AuthLayout backTo={ROUTES.SIGN_IN}>
        <form onSubmit={handleSendCode} noValidate>
          <Stack gap="12">
            <AuthHeader
              title="Password Reset"
              description="Enter the email address associated with your account"
            />
            <Stack gap="2">
              {error && <AuthErrorText>{error}</AuthErrorText>}
              <Field.Root invalid={error !== null}>
                <AuthInput
                  icon={<Mail size={16} strokeWidth={1.5} aria-hidden />}
                  type="email"
                  autoComplete="email"
                  placeholder="Email"
                  aria-label="Email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError(null);
                  }}
                />
              </Field.Root>
            </Stack>
            <Stack gap="4">
              <PrimaryButton type="submit" loading={submitting}>
                Send code
              </PrimaryButton>
              <SecondaryButton type="button" onClick={goToSignIn}>
                Back to sign in
              </SecondaryButton>
            </Stack>
          </Stack>
        </form>
      </AuthLayout>
    );
  }

  if (step === 'code') {
    return (
      <AuthLayout onBack={() => goToStep('email')}>
        <form onSubmit={handleCodeContinue} noValidate>
          <Stack gap="12">
            <AuthHeader
              title="Password Reset"
              description={`Enter the six-digit code sent to ${email}`}
            />
            <Stack gap="4" align="flex-end">
              <Stack gap="2" w="full">
                {error && <AuthErrorText>{error}</AuthErrorText>}
                <CodeInput
                  value={code}
                  onChange={(value) => {
                    setCode(value);
                    setError(null);
                  }}
                  invalid={error !== null}
                />
              </Stack>
              <TextButton onClick={handleResend} loading={resending}>
                Resend code
              </TextButton>
              {notice && (
                <Text textStyle="xs" color="neutrals.black85" role="status">
                  {notice}
                </Text>
              )}
            </Stack>
            <Stack gap="4">
              <PrimaryButton
                type="submit"
                disabled={code.length !== CODE_LENGTH}
              >
                Continue
              </PrimaryButton>
              <SecondaryButton type="button" onClick={goToSignIn}>
                Back to sign in
              </SecondaryButton>
            </Stack>
          </Stack>
        </form>
      </AuthLayout>
    );
  }

  const requirements = getPasswordRequirements(newPassword, confirmPassword);
  const allMet = requirements.every(({ met }) => met);

  return (
    <AuthLayout>
      <form onSubmit={handleSetPassword} noValidate>
        <Stack gap="12">
          <AuthHeader
            title="Password Reset"
            description="Create a new password based on the requirements listed below"
          />
          <Stack gap="4">
            <Stack gap="2">
              {error && <AuthErrorText>{error}</AuthErrorText>}
              <Stack gap="4">
                <Field.Root invalid={error !== null}>
                  <PasswordInput
                    placeholder="New password"
                    aria-label="New password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(event) => {
                      setNewPassword(event.target.value);
                      setError(null);
                    }}
                  />
                </Field.Root>
                <Field.Root invalid={error !== null}>
                  <PasswordInput
                    placeholder="Confirm new password"
                    aria-label="Confirm new password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value);
                      setError(null);
                    }}
                  />
                </Field.Root>
              </Stack>
            </Stack>
            <PasswordChecklist requirements={requirements} />
          </Stack>
          <Stack gap="4">
            <PrimaryButton
              type="submit"
              disabled={!allMet}
              loading={submitting}
            >
              Reset password
            </PrimaryButton>
            <SecondaryButton type="button" onClick={goToSignIn}>
              Back to sign in
            </SecondaryButton>
          </Stack>
        </Stack>
      </form>
    </AuthLayout>
  );
};

export default ResetPassword;
