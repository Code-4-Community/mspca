import { Field, Grid, GridItem, Input } from '@chakra-ui/react';

import { isMspcaEmail, isValidEmail, isValidUsPhone } from '../../auth/signUp';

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

/** The error under each phone and email field, or null when it's fine. */
interface PersonalInfoErrors {
  phone: string | null;
  secondaryPhone: string | null;
  email: string | null;
}

/**
 * The error to show under each phone and email field, or null when it's fine.
 * A field is only flagged once something is typed in it, so the form doesn't
 * start out red; empty required fields just keep Continue disabled. The email
 * is only on this step for coordinators, so it must be an @mspca.org address.
 */
const getPersonalInfoErrors = (info: PersonalInfo): PersonalInfoErrors => {
  const typed = (value: string) => value.trim() !== '';
  const phoneError = (value: string) =>
    typed(value) && !isValidUsPhone(value)
      ? 'Enter a valid US phone number'
      : null;

  let emailError: string | null = null;
  if (typed(info.email) && !isValidEmail(info.email)) {
    emailError = 'Enter a valid email address';
  } else if (typed(info.email) && !isMspcaEmail(info.email)) {
    emailError = 'Email must end in @mspca.org';
  }

  return {
    phone: phoneError(info.phone),
    secondaryPhone: phoneError(info.secondaryPhone),
    email: emailError,
  };
};

/**
 * Whether the required personal info is filled in and valid: the phone
 * numbers are valid US numbers (the secondary one only if given) and, when
 * the email is on this step, it's a valid @mspca.org address.
 *
 * @param info - The personal info so far.
 * @param includeEmail - Whether the email is asked for on this step
 * (coordinators only; the other flows ask for it on the email step).
 * @returns True if the step can continue.
 */
export const isPersonalInfoComplete = (
  info: PersonalInfo,
  includeEmail: boolean,
): boolean =>
  [
    info.firstName,
    info.lastName,
    info.phone,
    ...(includeEmail ? [info.email] : []),
  ].every((value) => value.trim() !== '') &&
  Object.values(getPersonalInfoErrors(info)).every((error) => error === null);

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

interface PersonalInfoFieldsProps {
  value: PersonalInfo;
  onChange: (value: PersonalInfo) => void;
  /**
   * Shows an @mspca.org email field. Only coordinators set this; the other
   * flows ask for the email on the email step instead.
   */
  includeEmail?: boolean;
  /** An extra field shown after the others, e.g. Homebase or Staff Type. */
  children?: React.ReactNode;
}

/**
 * The first create-account step's fields, shared by every user type: name and
 * phone numbers, the email for coordinators, plus one extra field at the end.
 */
const PersonalInfoFields: React.FC<PersonalInfoFieldsProps> = ({
  value,
  onChange,
  includeEmail = false,
  children,
}) => {
  const update = (field: keyof PersonalInfo) => (fieldValue: string) =>
    onChange({ ...value, [field]: fieldValue });

  const errors = getPersonalInfoErrors(value);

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
        error={errors.phone}
      />
      <TextField
        label="Secondary Phone #"
        type="tel"
        value={value.secondaryPhone}
        onChange={update('secondaryPhone')}
        error={errors.secondaryPhone}
      />
      {includeEmail && (
        <GridItem colSpan={children ? 1 : 2}>
          <TextField
            label="Email Address"
            required
            type="email"
            autoComplete="email"
            value={value.email}
            onChange={update('email')}
            error={errors.email}
          />
        </GridItem>
      )}
      {children}
    </Grid>
  );
};

export default PersonalInfoFields;
