export interface PasswordCheck {
  label: string;
  met: boolean;
}

// Matches the backend's IsStrongPassword rules on the create-account DTOs.
const MIN_LENGTH = 8;

/**
 * The password requirements shown under the password fields while creating an
 * account, each marked as met or not.
 *
 * @param password - The new password.
 * @param confirmPassword - The password typed again to confirm it.
 * @returns One check per requirement, in the order they're shown.
 */
export const getPasswordChecks = (
  password: string,
  confirmPassword: string,
): PasswordCheck[] => [
  { label: `${MIN_LENGTH} characters`, met: password.length >= MIN_LENGTH },
  { label: 'Uppercase letter(s)', met: /[A-Z]/.test(password) },
  { label: 'Lowercase letter(s)', met: /[a-z]/.test(password) },
  { label: 'Number(s)', met: /\d/.test(password) },
  {
    label: 'Special character(s) (!, #, $, %, etc.)',
    met: /[^A-Za-z0-9\s]/.test(password),
  },
  {
    label: 'Passwords match',
    met: password.length > 0 && password === confirmPassword,
  },
];
