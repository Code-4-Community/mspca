import { useState } from 'react';
import { Button, Field, Flex, PinInput, Text } from '@chakra-ui/react';

import {
  getResendCodeErrorMessage,
  getVerifyCodeErrorMessage,
  resendVerificationCode,
} from '../../auth/emailVerification';
import SignUpLayout from './SignUpLayout';

const CODE_LENGTH = 6;

interface VerifyEmailStepProps {
  email: string;
  /**
   * Sends the code to the confirm endpoint for this user type, e.g.
   * `(code) => apiClient.confirmVolunteer({ email, code })`.
   */
  confirm: (code: string) => Promise<void>;
  /** Called once the code is accepted. */
  onVerified: () => void;
  onBack?: () => void;
}

/**
 * The create-account step where the user types the six-digit code Cognito
 * emailed them. Shared by every user type: each flow passes in the confirm
 * call for its own endpoint. "Resend code" asks Cognito for a new code, and
 * wrong or expired codes show an error under the boxes.
 */
const VerifyEmailStep: React.FC<VerifyEmailStepProps> = ({
  email,
  confirm,
  onVerified,
  onBack,
}) => {
  const [code, setCode] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const codeComplete =
    code.length === CODE_LENGTH && code.every((digit) => digit !== '');

  const handleSubmit = async () => {
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      await confirm(code.join(''));
      onVerified();
    } catch (err) {
      setError(getVerifyCodeErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setNotice(null);
    setResending(true);
    try {
      await resendVerificationCode(email);
      setCode([]);
      setNotice(`We sent a new code to ${email}`);
    } catch (err) {
      setError(getResendCodeErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <SignUpLayout
      description={`Enter the six-digit code sent to ${email}`}
      onSubmit={handleSubmit}
      onBack={onBack}
      submitDisabled={!codeComplete}
      submitting={submitting}
    >
      <Field.Root invalid={error !== null}>
        <PinInput.Root
          otp
          type="numeric"
          value={code}
          onValueChange={(details) => setCode(details.value)}
          w="full"
        >
          <PinInput.HiddenInput />
          <PinInput.Control w="full" justifyContent="space-between">
            {Array.from({ length: CODE_LENGTH }, (_, index) => (
              <PinInput.Input
                key={index}
                index={index}
                aria-label={`Digit ${index + 1}`}
              />
            ))}
          </PinInput.Control>
        </PinInput.Root>

        <Flex w="full" justify="space-between" align="flex-start" gap="4">
          <Field.ErrorText>{error}</Field.ErrorText>
          <Button
            type="button"
            variant="plain"
            size="xs"
            ml="auto"
            px="0"
            onClick={handleResend}
            loading={resending}
          >
            Resend code
          </Button>
        </Flex>
        {notice && (
          <Text textStyle="xs" color="fg.success" role="status">
            {notice}
          </Text>
        )}
      </Field.Root>
    </SignUpLayout>
  );
};

export default VerifyEmailStep;
