import axios from 'axios';

const DEFAULT_CREATE_ACCOUNT_ERROR_MESSAGE =
  'Something went wrong. Please try again';

/**
 * Whether an email looks valid: something@something.tld with no spaces. A
 * quick check so Continue stays disabled; the backend still validates it.
 *
 * @param email - The email as typed.
 * @returns True if it has the shape of an email (surrounding spaces ignored).
 */
export const isValidEmail = (email: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

/**
 * Whether a phone number is a valid US number, matching the backend's
 * `@IsPhoneNumber('US')` closely enough to catch typos before the account is
 * created. Formatting characters (spaces, dashes, dots, brackets, +) are
 * ignored. It needs 10 digits, optionally after a leading 1, and the area code
 * and exchange can't start with 0 or 1.
 *
 * @param phone - The phone number as typed.
 * @returns True if it's a valid US number.
 */
export const isValidUsPhone = (phone: string): boolean => {
  if (/[^\d\s\-().+]/.test(phone)) return false;
  return /^1?[2-9]\d{2}[2-9]\d{6}$/.test(phone.replace(/\D/g, ''));
};

/**
 * Whether an email is an MSPCA address. Coordinators and staff must sign up
 * with one; the backend checks this too.
 *
 * @param email - The email as typed.
 * @returns True if it ends in @mspca.org (ignoring case and spaces).
 */
export const isMspcaEmail = (email: string): boolean =>
  /^[^\s@]+@mspca\.org$/.test(email.trim().toLowerCase());

/**
 * Turns an error from a create-account endpoint (e.g. POST /coordinators)
 * into a message for the user.
 *
 * @param error - The error thrown by the apiClient create call.
 * @returns The message to show on the form.
 */
export const getCreateAccountErrorMessage = (error: unknown): string => {
  if (!axios.isAxiosError(error) || !error.response) {
    return DEFAULT_CREATE_ACCOUNT_ERROR_MESSAGE;
  }

  const { status, data } = error.response;
  const message: unknown = data?.message;

  if (status === 409) {
    return 'An account with this email already exists';
  }
  // Validation errors come back as a list of messages, one per bad field.
  if (status === 400 && Array.isArray(message) && message.length > 0) {
    return message.join('. ');
  }
  if (status === 400 && typeof message === 'string') {
    return message;
  }
  return DEFAULT_CREATE_ACCOUNT_ERROR_MESSAGE;
};
