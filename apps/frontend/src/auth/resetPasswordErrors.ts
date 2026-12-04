import {
  EXPIRED_CODE_MESSAGE,
  INCORRECT_CODE_MESSAGE,
} from './confirmEmailErrors';

const TOO_MANY_ATTEMPTS =
  'Too many attempts. Please wait a moment and try again';
const DEFAULT_ERROR_MESSAGE = 'Something went wrong. Please try again';

/** The error shown in the hi-fi when no account has the email. */
export const EMAIL_NOT_FOUND_MESSAGE = 'Email not associated with an account';

const RESET_PASSWORD_ERROR_MESSAGES: Record<string, string> = {
  UserNotFoundException: EMAIL_NOT_FOUND_MESSAGE,
  EmptyResetPasswordUsername: 'Please enter your email',
  // Cognito can't send a reset code until the email is verified.
  InvalidParameterException:
    "This email hasn't been confirmed yet. Sign in to confirm it first",
  CodeDeliveryFailureException:
    "We couldn't send a code to this email. Please try again later",
  LimitExceededException: TOO_MANY_ATTEMPTS,
  TooManyRequestsException: TOO_MANY_ATTEMPTS,
};

/**
 * Turns an error thrown by Amplify's resetPassword into a message for the user.
 *
 * @param error - The error thrown by resetPassword.
 * @returns The message to show on the password reset screens.
 */
export const getResetPasswordErrorMessage = (error: unknown): string => {
  const name = error instanceof Error ? error.name : '';
  return RESET_PASSWORD_ERROR_MESSAGES[name] ?? DEFAULT_ERROR_MESSAGE;
};

export const INVALID_PASSWORD_MESSAGE =
  "This password doesn't meet the requirements";

/**
 * Turns an error thrown by Amplify's confirmResetPassword into a message, and
 * says whether the user should go back to the code screen to fix it.
 *
 * @param error - The error thrown by confirmResetPassword.
 */
/**
 * Cognito explains what's wrong after "policy:", e.g. "Password did not
 * conform with policy: Password must have uppercase characters". Shows that
 * part, since the checklist can't show rules it doesn't know about.
 */
const invalidPasswordMessage = (error: unknown): string => {
  const message = error instanceof Error ? error.message : '';
  const reason = message.split('policy:')[1]?.trim();
  return reason || INVALID_PASSWORD_MESSAGE;
};
export const getConfirmResetPasswordError = (
  error: unknown,
): { message: string; backToCode: boolean } => {
  const name = error instanceof Error ? error.name : '';
  switch (name) {
    case 'CodeMismatchException':
      return { message: INCORRECT_CODE_MESSAGE, backToCode: true };
    case 'ExpiredCodeException':
      return { message: EXPIRED_CODE_MESSAGE, backToCode: true };
    case 'InvalidPasswordException':
      return { message: invalidPasswordMessage(error), backToCode: false };
    case 'LimitExceededException':
    case 'TooManyRequestsException':
      return { message: TOO_MANY_ATTEMPTS, backToCode: false };
    default:
      return { message: DEFAULT_ERROR_MESSAGE, backToCode: false };
  }
};
