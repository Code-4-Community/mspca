import {
  ALREADY_CONFIRMED_MESSAGE,
  EXPIRED_CODE_MESSAGE,
  getConfirmCodeErrorMessage,
  getResendCodeErrorMessage,
  INCORRECT_CODE_MESSAGE,
} from './confirmEmailErrors';

// Builds an error like the ones axios throws for a backend error response.
const backendError = (status: number, message: string | string[] = '') => ({
  isAxiosError: true,
  response: { status, data: { message } },
});

// Builds an error with the given name, like the ones Amplify throws.
const errorNamed = (name: string): Error => {
  const error = new Error('Message from Cognito');
  error.name = name;
  return error;
};

describe('getConfirmCodeErrorMessage', () => {
  it('returns the Figma message for a wrong code', () => {
    expect(
      getConfirmCodeErrorMessage(
        backendError(400, 'Invalid verification code'),
      ),
    ).toBe(INCORRECT_CODE_MESSAGE);
  });

  it('tells the user when the code has expired', () => {
    expect(
      getConfirmCodeErrorMessage(
        backendError(400, 'Verification code has expired'),
      ),
    ).toBe(EXPIRED_CODE_MESSAGE);
  });

  it('treats a code that is not 6 digits as incorrect', () => {
    expect(
      getConfirmCodeErrorMessage(backendError(400, ['code must be 6 digits'])),
    ).toBe(INCORRECT_CODE_MESSAGE);
  });

  it('tells already-confirmed users to sign in', () => {
    expect(getConfirmCodeErrorMessage(backendError(409))).toBe(
      ALREADY_CONFIRMED_MESSAGE,
    );
    expect(
      getConfirmCodeErrorMessage(
        backendError(400, 'User is already confirmed'),
      ),
    ).toBe(ALREADY_CONFIRMED_MESSAGE);
  });

  it('handles a missing volunteer and rate limiting', () => {
    expect(getConfirmCodeErrorMessage(backendError(404))).toBe(
      'No account with this email exists',
    );
    expect(getConfirmCodeErrorMessage(backendError(429))).toBe(
      'Too many attempts. Please wait a moment and try again',
    );
  });

  it('falls back to a generic message for anything else', () => {
    expect(getConfirmCodeErrorMessage(backendError(500))).toBe(
      'Something went wrong. Please try again',
    );
    expect(getConfirmCodeErrorMessage(new Error('Network Error'))).toBe(
      'Something went wrong. Please try again',
    );
  });
});

describe('getResendCodeErrorMessage', () => {
  it('tells the user to wait after too many attempts', () => {
    expect(
      getResendCodeErrorMessage(errorNamed('LimitExceededException')),
    ).toBe('Too many attempts. Please wait a moment and try again');
  });

  it('tells already-confirmed users to sign in', () => {
    expect(
      getResendCodeErrorMessage(errorNamed('InvalidParameterException')),
    ).toBe(ALREADY_CONFIRMED_MESSAGE);
  });
});
