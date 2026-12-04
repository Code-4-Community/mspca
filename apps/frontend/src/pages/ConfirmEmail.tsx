import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button, Stack, Text } from '@chakra-ui/react';
import { resendSignUpCode } from 'aws-amplify/auth';

import AuthLayout from '../components/auth/AuthLayout';
import CodeInput, { CODE_LENGTH } from '../components/auth/CodeInput';
import {
  AuthErrorText,
  AuthHeader,
  PrimaryButton,
  SecondaryButton,
} from '../components/auth/AuthElements';
import {
  getConfirmCodeErrorMessage,
  getResendCodeErrorMessage,
} from '../auth/confirmEmailErrors';
import { ROUTES } from '../routes';
import apiClient from '@api/apiClient';

/**
 * Where sign-in sends unconfirmed users. Emails them a new code on arrival,
 * then confirms their email with it.
 */
const ConfirmEmail: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as { email?: string; from?: string } | null;
  const email = state?.email;
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // React's StrictMode runs effects twice in development. This ref makes sure
  // only one code is sent, so the user doesn't get two emails or hit
  // Cognito's rate limit.
  const autoSent = useRef(false);

  // Sends a new code when the page opens, as the ticket asks. The code sent
  // at sign-up may have expired by now.
  useEffect(() => {
    if (!email || autoSent.current) return;
    autoSent.current = true;
    resendSignUpCode({ username: email }).catch((err) =>
      setError(getResendCodeErrorMessage(err)),
    );
  }, [email]);

  // Only reachable through sign-in, which passes the email along.
  if (!email) {
    return <Navigate to={ROUTES.SIGN_IN} replace />;
  }

  const handleResend = async () => {
    setError(null);
    setNotice(null);
    setCode('');
    setResending(true);
    try {
      await resendSignUpCode({ username: email });
      setNotice('A new code has been sent');
    } catch (err) {
      setError(getResendCodeErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      await apiClient.confirmVolunteer({ email, code });
      // Back to sign-in with the email filled in. Replacing this page in the
      // history means the browser's back button won't return to it.
      navigate(ROUTES.SIGN_IN, {
        replace: true,
        state: {
          email,
          from: state?.from,
          notice: 'Your email is confirmed. Please sign in.',
        },
      });
    } catch (err) {
      setError(getConfirmCodeErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout backTo={ROUTES.SIGN_IN}>
      <form onSubmit={handleSubmit} noValidate>
        <Stack gap="12">
          <AuthHeader
            title="Confirm Email"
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
            <Button
              type="button"
              variant="plain"
              h="auto"
              p="0"
              textStyle="xs"
              fontWeight="medium"
              color="neutrals.black"
              _hover={{ textDecoration: 'underline' }}
              onClick={handleResend}
              loading={resending}
            >
              Resend code
            </Button>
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
              loading={submitting}
            >
              Confirm
            </PrimaryButton>
            <SecondaryButton
              type="button"
              onClick={() => navigate(ROUTES.SIGN_IN)}
            >
              Back to sign in
            </SecondaryButton>
          </Stack>
        </Stack>
      </form>
    </AuthLayout>
  );
};

export default ConfirmEmail;
