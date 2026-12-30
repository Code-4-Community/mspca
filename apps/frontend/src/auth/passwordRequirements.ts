// Matches the Cognito user pool's password policy, which is the one actually
// enforced. (The Figma lists 10 characters and no letter-case rules; we follow
// Cognito instead.)
export const PASSWORD_MIN_LENGTH = 8;

const SPECIAL_CHARACTER = /[\^$*.[\]{}()?"!@#%&/\\,><':;|_~`=+-]/;

export type PasswordRequirementId =
  | 'length'
  | 'uppercase'
  | 'lowercase'
  | 'number'
  | 'special'
  | 'match';

export interface PasswordRequirement {
  id: PasswordRequirementId;
  label: string;
  met: boolean;
}

/**
 * The password requirements, and whether each one is met. These match the
 * Cognito user pool's policy, plus the two passwords matching.
 *
 * @param password - The new password.
 * @param confirmation - The password typed again to confirm it.
 */
export const getPasswordRequirements = (
  password: string,
  confirmation: string,
): PasswordRequirement[] => [
  {
    id: 'length',
    label: `${PASSWORD_MIN_LENGTH} characters`,
    met: password.length >= PASSWORD_MIN_LENGTH,
  },
  {
    id: 'uppercase',
    label: 'Uppercase letter(s)',
    met: /[A-Z]/.test(password),
  },
  {
    id: 'lowercase',
    label: 'Lowercase letter(s)',
    met: /[a-z]/.test(password),
  },
  {
    id: 'special',
    label: 'Special character(s) (!, #, $, %, etc.)',
    met: SPECIAL_CHARACTER.test(password),
  },
  { id: 'number', label: 'Number(s)', met: /\d/.test(password) },
  {
    id: 'match',
    label: 'Passwords match',
    met: password.length > 0 && password === confirmation,
  },
];
