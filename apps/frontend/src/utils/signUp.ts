import axios from 'axios';

const DEFAULT_CREATE_ACCOUNT_ERROR_MESSAGE =
  'Something went wrong. Please try again';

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
