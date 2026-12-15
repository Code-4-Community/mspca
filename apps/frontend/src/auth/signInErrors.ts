import type { AccountBlockReason } from './accountStatus';
/** The names of errors from Amplify's signIn that get their own message. */
enum SignInErrorName {
  NOT_AUTHORIZED = 'NotAuthorizedException',
  USER_NOT_FOUND = 'UserNotFoundException',
  USER_NOT_CONFIRMED = 'UserNotConfirmedException',
  EMPTY_USERNAME = 'EmptySignInUsername',
  EMPTY_PASSWORD = 'EmptySignInPassword',
  LIMIT_EXCEEDED = 'LimitExceededException',
  TOO_MANY_REQUESTS = 'TooManyRequestsException',
}

// A wrong password and an unknown email get the same message, so the sign-in
// form doesn't reveal which emails have accounts.
const SIGN_IN_ERROR_MESSAGES: Record<SignInErrorName, string> = {
  [SignInErrorName.NOT_AUTHORIZED]: 'Incorrect email or password',
  [SignInErrorName.USER_NOT_FOUND]: 'Incorrect email or password',
  [SignInErrorName.USER_NOT_CONFIRMED]:
    'Please verify your email before signing in',
  [SignInErrorName.EMPTY_USERNAME]: 'Please enter your email',
  [SignInErrorName.EMPTY_PASSWORD]: 'Please enter your password',
  [SignInErrorName.LIMIT_EXCEEDED]:
    'Too many attempts. Please wait a moment and try again',
  [SignInErrorName.TOO_MANY_REQUESTS]:
    'Too many attempts. Please wait a moment and try again',
};

export const INACTIVE_ACCOUNT_MESSAGE =
  'Your account is inactive. Please contact an MSPCA staff member.';
export const PENDING_APPROVAL_MESSAGE =
  'Please allow 3-5 days for an MSPCA staff member to approve your account';
export const BLOCKED_ACCOUNT_MESSAGES: Record<AccountBlockReason, string> = {
  inactive: INACTIVE_ACCOUNT_MESSAGE,
  pending: PENDING_APPROVAL_MESSAGE,
};
export const DEFAULT_SIGN_IN_ERROR_MESSAGE =
  'Something went wrong. Please try again';

/**
 * Whether signIn failed because the user is disabled in Cognito, which is how
 * inactive accounts are blocked. Cognito uses NotAuthorizedException for both
 * this and a wrong password, so only the message tells them apart.
 */
export const isUserDisabledError = (error: unknown): boolean =>
  error instanceof Error &&
  error.name === SignInErrorName.NOT_AUTHORIZED &&
  /user is disabled/i.test(error.message);

/** Whether signIn failed because the user hasn't confirmed their email. */
export const isUserNotConfirmedError = (error: unknown): boolean =>
  error instanceof Error && error.name === SignInErrorName.USER_NOT_CONFIRMED;

const isSignInErrorName = (name: string): name is SignInErrorName =>
  (Object.values(SignInErrorName) as string[]).includes(name);

/**
 * Turns an error thrown by Amplify's signIn into a message for the user.
 *
 * @param error - The error thrown by signIn.
 * @returns The message to show on the sign-in form.
 */
export const getSignInErrorMessage = (error: unknown): string => {
  if (isUserDisabledError(error)) {
    return INACTIVE_ACCOUNT_MESSAGE;
  }
  const name = error instanceof Error ? error.name : '';
  return isSignInErrorName(name)
    ? SIGN_IN_ERROR_MESSAGES[name]
    : DEFAULT_SIGN_IN_ERROR_MESSAGE;
};
