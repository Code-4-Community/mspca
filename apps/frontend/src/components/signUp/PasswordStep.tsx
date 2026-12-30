import { Text } from '@chakra-ui/react';

import PasswordFields from '@components/signUp/PasswordFields';
import SignUpLayout from '@components/signUp/SignUpLayout';
import { getPasswordRequirements } from '../../auth/passwordRequirements';

interface PasswordStepProps {
  password: string;
  confirmPassword: string;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onBack: () => void;
  onSubmit: () => void;
  /** Shows a loading Continue, for flows that create the account here. */
  submitting?: boolean;
  /** An error to show under the fields, e.g. from creating the account. */
  error?: string | null;
}

/**
 * The create-account password step, shared by every flow: New Password and
 * Confirm Password with the requirements checklist. Continue stays disabled
 * until every requirement is met.
 */
const PasswordStep: React.FC<PasswordStepProps> = ({
  password,
  confirmPassword,
  onPasswordChange,
  onConfirmPasswordChange,
  onBack,
  onSubmit,
  submitting = false,
  error = null,
}) => (
  <SignUpLayout
    description="Create a new password based on the requirements listed below"
    onBack={onBack}
    onSubmit={onSubmit}
    submitDisabled={
      !getPasswordRequirements(password, confirmPassword).every(
        (requirement) => requirement.met,
      )
    }
    submitting={submitting}
  >
    <PasswordFields
      password={password}
      confirmPassword={confirmPassword}
      onPasswordChange={onPasswordChange}
      onConfirmPasswordChange={onConfirmPasswordChange}
    />
    {error && (
      <Text textStyle="body-small" color="fg.error" role="alert">
        {error}
      </Text>
    )}
  </SignUpLayout>
);

export default PasswordStep;
