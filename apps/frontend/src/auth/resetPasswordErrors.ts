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
