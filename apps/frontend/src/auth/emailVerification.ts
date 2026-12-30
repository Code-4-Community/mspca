import axios from 'axios';
import { resendSignUpCode } from 'aws-amplify/auth';

const DEFAULT_VERIFY_ERROR_MESSAGE = 'Something went wrong. Please try again';

/**
 * Asks Cognito to email a new verification code to an account that hasn't
 * been confirmed yet. Calls Amplify directly, so no backend endpoint is needed.
 *
 * @param email - The email the account was created with.
 * @throws The error from Amplify if the code couldn't be sent; pass it to
 *   getResendCodeErrorMessage for a message to show.
 */
export const resendVerificationCode = async (email: string): Promise<void> => {
  await resendSignUpCode({ username: email.trim() });
};

/**
 * Turns an error from resendVerificationCode into a message for the user.
 *
 * @param error - The error thrown by resendVerificationCode.
 * @returns The message to show under the code input.
 */
export const getResendCodeErrorMessage = (error: unknown): string => {
  const name = error instanceof Error ? error.name : '';
  if (
    name === 'LimitExceededException' ||
    name === 'TooManyRequestsException'
  ) {
    return 'Too many attempts. Please wait a moment and try again';
  }
  return "Couldn't send a new code. Please try again";
};

/**
 * Turns an error from a confirm endpoint (e.g. POST /volunteers/confirm) into
 * a message for the user. The backend sends a 400 for a wrong or expired code
 * and a 429 after too many attempts.
 *
 * @param error - The error thrown by the apiClient confirm call.
 * @returns The message to show under the code input.
 */
export const getVerifyCodeErrorMessage = (error: unknown): string => {
  if (!axios.isAxiosError(error) || !error.response) {
    return DEFAULT_VERIFY_ERROR_MESSAGE;
  }

  const { status, data } = error.response;
  const message: unknown = data?.message;

  if (status === 429) {
    return 'Too many attempts. Please wait a moment and try again';
  }
  if (status === 400 && message === 'Verification code has expired') {
    return 'This code has expired. Press Resend code to get a new one';
  }
  if (status === 400 && message === 'Invalid verification code') {
    return "That code isn't right. Please check your email and try again";
  }
  return DEFAULT_VERIFY_ERROR_MESSAGE;
};
