import { Stack } from '@chakra-ui/react';

import { PasswordInput } from '@components/auth/AuthElements';
import PasswordChecklist from '@components/auth/PasswordChecklist';
import { getPasswordRequirements } from '../../auth/passwordRequirements';

interface PasswordFieldsProps {
  password: string;
  confirmPassword: string;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
}

/**
 * The New Password and Confirm Password inputs, with a checklist under them
 * that turns each requirement green as it's met. Use getPasswordRequirements
 * to tell whether the step can continue.
 */
const PasswordFields: React.FC<PasswordFieldsProps> = ({
  password,
  confirmPassword,
  onPasswordChange,
  onConfirmPasswordChange,
}) => (
  <Stack gap="4">
    <PasswordInput
      autoComplete="new-password"
      placeholder="New Password"
      aria-label="New Password"
      value={password}
      onChange={(event) => onPasswordChange(event.target.value)}
    />
    <PasswordInput
      autoComplete="new-password"
      placeholder="Confirm Password"
      aria-label="Confirm Password"
      value={confirmPassword}
      onChange={(event) => onConfirmPasswordChange(event.target.value)}
    />
    <PasswordChecklist
      requirements={getPasswordRequirements(password, confirmPassword)}
    />
  </Stack>
);

export default PasswordFields;
