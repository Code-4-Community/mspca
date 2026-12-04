import axios from 'axios';
const TOO_MANY_ATTEMPTS =
  'Too many attempts. Please wait a moment and try again';

const RESEND_ERROR_MESSAGES: Record<string, string> = {
  LimitExceededException: TOO_MANY_ATTEMPTS,
  TooManyRequestsException: TOO_MANY_ATTEMPTS,
  CodeDeliveryFailureException:
    "We couldn't send a code to this email. Please try again later",
  // Cognito uses this when the user is already confirmed.
  InvalidParameterException: 'This email is already confirmed. Please sign in',
};

const DEFAULT_ERROR_MESSAGE = 'Something went wrong. Please try again';

/**
 * Turns an error thrown by Amplify's resendSignUpCode into a message for the user.
 *
 * @param error - The error thrown by resendSignUpCode.
 * @returns The message to show on the confirm email screen.
 */
export const getResendCodeErrorMessage = (error: unknown): string => {
  const name = error instanceof Error ? error.name : '';
  return RESEND_ERROR_MESSAGES[name] ?? DEFAULT_ERROR_MESSAGE;
};

export const INCORRECT_CODE_MESSAGE = 'Incorrect code';
export const EXPIRED_CODE_MESSAGE =
  'This code has expired. Select Resend code to get a new one';
export const ALREADY_CONFIRMED_MESSAGE =
  'This email is already confirmed. Please sign in';

/** The message in a NestJS error body, which can be a string or a list. */
const backendMessage = (data: unknown): string => {
  if (typeof data !== 'object' || data === null) return '';
  const { message } = data as { message?: unknown };
  if (Array.isArray(message)) return message.join(' ');
  return typeof message === 'string' ? message : '';
};

/**
 * Turns an error from POST /api/volunteers/confirm into a message for the user.
 *
 * @param error - The error thrown by apiClient.confirmVolunteer.
 * @returns The message to show on the confirm email screen.
 */
export const getConfirmCodeErrorMessage = (error: unknown): string => {
  if (!axios.isAxiosError(error) || !error.response) {
    return DEFAULT_ERROR_MESSAGE;
  }

  const { status, data } = error.response;
  const message = backendMessage(data);

  switch (status) {
    case 400:
      if (/expired/i.test(message)) return EXPIRED_CODE_MESSAGE;
      if (/already confirmed/i.test(message)) return ALREADY_CONFIRMED_MESSAGE;
      return INCORRECT_CODE_MESSAGE;
    case 404:
      return 'No account with this email exists';
    case 409:
      return ALREADY_CONFIRMED_MESSAGE;
    case 429:
      return TOO_MANY_ATTEMPTS;
    default:
      return DEFAULT_ERROR_MESSAGE;
  }
};
