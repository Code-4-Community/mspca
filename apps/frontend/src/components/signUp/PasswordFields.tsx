import { useState } from 'react';
import {
  Flex,
  IconButton,
  Input,
  InputGroup,
  Stack,
  Text,
  VisuallyHidden,
} from '@chakra-ui/react';
import { CircleCheck, CircleX, Eye, EyeOff, Lock } from 'lucide-react';

import { getPasswordChecks } from '@utils/password';

interface PasswordFieldsProps {
  password: string;
  confirmPassword: string;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
}

interface PasswordInputProps {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

/** One password input with a lock icon and a show/hide toggle. */
const PasswordInput: React.FC<PasswordInputProps> = ({
  placeholder,
  value,
  onChange,
}) => {
  const [visible, setVisible] = useState(false);

  return (
    <InputGroup
      startElement={<Lock size={16} strokeWidth={1.5} aria-hidden />}
      endElement={
        <IconButton
          aria-label={visible ? 'Hide password' : 'Show password'}
          variant="ghost"
          size="xs"
          onClick={() => setVisible((shown) => !shown)}
        >
          {visible ? (
            <EyeOff size={16} strokeWidth={1.5} />
          ) : (
            <Eye size={16} strokeWidth={1.5} />
          )}
        </IconButton>
      }
    >
      <Input
        size="sm"
        type={visible ? 'text' : 'password'}
        autoComplete="new-password"
        placeholder={placeholder}
        aria-label={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </InputGroup>
  );
};

/**
 * The New Password and Confirm Password inputs, with a checklist under them
 * that turns each requirement green as it's met. Use getPasswordChecks to tell
 * whether the step can continue.
 */
const PasswordFields: React.FC<PasswordFieldsProps> = ({
  password,
  confirmPassword,
  onPasswordChange,
  onConfirmPasswordChange,
}) => (
  <Stack gap="4">
    <PasswordInput
      placeholder="New Password"
      value={password}
      onChange={onPasswordChange}
    />
    <PasswordInput
      placeholder="Confirm Password"
      value={confirmPassword}
      onChange={onConfirmPasswordChange}
    />
    <Stack as="ul" gap="1" listStyleType="none">
      {getPasswordChecks(password, confirmPassword).map((check) => (
        <Flex
          as="li"
          key={check.label}
          align="center"
          gap="1.5"
          color={check.met ? 'fg.success' : 'fg.error'}
        >
          {check.met ? (
            <CircleCheck size={14} aria-hidden />
          ) : (
            <CircleX size={14} aria-hidden />
          )}
          <Text textStyle="xs">
            {check.label}
            <VisuallyHidden>
              {check.met ? ' (met)' : ' (not met)'}
            </VisuallyHidden>
          </Text>
        </Flex>
      ))}
    </Stack>
  </Stack>
);

export default PasswordFields;
