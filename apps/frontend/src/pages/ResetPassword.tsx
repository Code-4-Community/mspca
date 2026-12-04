import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Field, Stack, Text } from '@chakra-ui/react';
import { Mail } from 'lucide-react';
import { resetPassword } from 'aws-amplify/auth';

import AuthLayout from '../components/auth/AuthLayout';
import CodeInput, { CODE_LENGTH } from '../components/auth/CodeInput';
import {
  AuthErrorText,
  AuthHeader,
  AuthInput,
  PrimaryButton,
  SecondaryButton,
  TextButton,
} from '../components/auth/AuthElements';
import { getResetPasswordErrorMessage } from '../auth/resetPasswordErrors';
import { ROUTES } from '../routes';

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

  // TODO (Step 8): new password, requirements checklist, confirmResetPassword.
  return (
    <AuthLayout>
      <Stack gap="12">
        <AuthHeader
          title="Password Reset"
          description="Create a new password based on the requirements listed below"
        />
        <Text>New password step (placeholder). Code entered: {code}</Text>
      </Stack>
    </AuthLayout>
  );
};

export default ResetPassword;
