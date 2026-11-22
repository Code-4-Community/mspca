export interface PasswordCheck {
  label: string;
  met: boolean;
}

// TODO: the design asks for 10+ characters, a special character and a number,
// but the backend's coordinator DTO requires 8+ with upper and lower case too.
// Confirm the real rules with the team and keep both sides in sync.
const MIN_LENGTH = 10;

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
  {
    label: 'Special character(s) (!, #, $, %, etc.)',
    met: /[^A-Za-z0-9\s]/.test(password),
  },
  { label: 'Number(s)', met: /\d/.test(password) },
  {
    label: 'Passwords match',
    met: password.length > 0 && password === confirmPassword,
  },
];
