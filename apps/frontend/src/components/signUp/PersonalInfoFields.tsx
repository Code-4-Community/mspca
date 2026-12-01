import { Field, Grid, GridItem, Input } from '@chakra-ui/react';

import { isMspcaEmail } from '@utils/signUp';

export interface PersonalInfo {
  firstName: string;
  lastName: string;
  phone: string;
  secondaryPhone: string;
  email: string;
}

export const EMPTY_PERSONAL_INFO: PersonalInfo = {
  firstName: '',
  lastName: '',
  phone: '',
  secondaryPhone: '',
  email: '',
};

/**
 * Whether the required personal info is filled in, and the email is an
 * MSPCA address when one is required.
 */
export const isPersonalInfoComplete = (
  info: PersonalInfo,
  requireMspcaEmail: boolean,
): boolean =>
  [info.firstName, info.lastName, info.phone, info.email].every(
    (value) => value.trim() !== '',
  ) &&
  (!requireMspcaEmail || isMspcaEmail(info.email));

interface PersonalInfoFieldsProps {
  value: PersonalInfo;
  onChange: (value: PersonalInfo) => void;
  /** Coordinators and staff must use an @mspca.org email. */
  requireMspcaEmail?: boolean;
  /** An extra field shown next to the email, e.g. Homebase or Staff Type. */
  children?: React.ReactNode;
}

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
  autoComplete?: string;
  error?: string | null;
}

const TextField: React.FC<TextFieldProps> = ({
  label,
  value,
  onChange,
  required = false,
  type = 'text',
  autoComplete,
  error = null,
}) => (
  <Field.Root required={required} invalid={error !== null}>
    <Field.Label>
      {label}
      <Field.RequiredIndicator />
    </Field.Label>
    <Input
      size="sm"
      type={type}
      autoComplete={autoComplete}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
    <Field.ErrorText>{error}</Field.ErrorText>
  </Field.Root>
);

/**
 * The first create-account step's fields, shared by every user type: name,
 * phone numbers and email, plus one extra field next to the email.
 */
const PersonalInfoFields: React.FC<PersonalInfoFieldsProps> = ({
  value,
  onChange,
  requireMspcaEmail = false,
  children,
}) => {
  const update = (field: keyof PersonalInfo) => (fieldValue: string) =>
    onChange({ ...value, [field]: fieldValue });

  // Only flag the email once something is typed, so the form doesn't start red.
  const emailError =
    requireMspcaEmail && value.email.trim() !== '' && !isMspcaEmail(value.email)
      ? 'Email must end in @mspca.org'
      : null;

  return (
    <Grid templateColumns="repeat(2, 1fr)" columnGap="4" rowGap="5">
      <TextField
        label="First Name"
        required
        autoComplete="given-name"
        value={value.firstName}
        onChange={update('firstName')}
      />
      <TextField
        label="Last Name"
        required
        autoComplete="family-name"
        value={value.lastName}
        onChange={update('lastName')}
      />
      <TextField
        label="Phone #"
        required
        type="tel"
        autoComplete="tel"
        value={value.phone}
        onChange={update('phone')}
      />
      <TextField
        label="Secondary Phone #"
        type="tel"
        value={value.secondaryPhone}
        onChange={update('secondaryPhone')}
      />
      <GridItem colSpan={children ? 1 : 2}>
        <TextField
          label="Email Address"
          required
          type="email"
          autoComplete="email"
          value={value.email}
          onChange={update('email')}
          error={emailError}
        />
      </GridItem>
      {children}
    </Grid>
  );
};

export default PersonalInfoFields;
