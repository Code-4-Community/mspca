import { Field, Input, InputGroup } from '@chakra-ui/react';
import { Mail } from 'lucide-react';

interface AccountEmailFieldProps {
  value: string;
  onChange: (value: string) => void;
  error: string | null;
}

/** The email input on the "email to be associated with your account" step. */
const AccountEmailField: React.FC<AccountEmailFieldProps> = ({
  value,
  onChange,
  error,
}) => (
  <Field.Root invalid={error !== null}>
    <InputGroup startElement={<Mail size={16} strokeWidth={1.5} aria-hidden />}>
      <Input
        size="sm"
        type="email"
        autoComplete="email"
        placeholder="Email"
        aria-label="Email"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </InputGroup>
    <Field.ErrorText>{error}</Field.ErrorText>
  </Field.Root>
);

export default AccountEmailField;
