import {
  EMAIL_NOT_FOUND_MESSAGE,
  getResetPasswordErrorMessage,
  getConfirmResetPasswordError,
  INVALID_PASSWORD_MESSAGE,
} from './resetPasswordErrors';

// Builds an error with the given name, like the ones Amplify throws.
const errorNamed = (name: string): Error => {
  const error = new Error('Message from Cognito');
  error.name = name;
  return error;
};

describe('getResetPasswordErrorMessage', () => {
  it('returns the Figma message when no account has the email', () => {
    expect(
      getResetPasswordErrorMessage(errorNamed('UserNotFoundException')),
    ).toBe(EMAIL_NOT_FOUND_MESSAGE);
  });

  it('asks for an email when it is empty', () => {
    expect(
      getResetPasswordErrorMessage(errorNamed('EmptyResetPasswordUsername')),
    ).toBe('Please enter your email');
  });

  it('explains that unconfirmed emails cannot be reset', () => {
    expect(
      getResetPasswordErrorMessage(errorNamed('InvalidParameterException')),
    ).toBe("This email hasn't been confirmed yet. Sign in to confirm it first");
  });

  it('tells the user to wait after too many attempts', () => {
    expect(
      getResetPasswordErrorMessage(errorNamed('LimitExceededException')),
    ).toBe('Too many attempts. Please wait a moment and try again');
  });

  it('falls back to a generic message for unknown errors', () => {
    expect(getResetPasswordErrorMessage(errorNamed('SomethingElse'))).toBe(
      'Something went wrong. Please try again',
    );
    expect(getResetPasswordErrorMessage('oops')).toBe(
      'Something went wrong. Please try again',
    );
  });
});

describe('getConfirmResetPasswordError', () => {
  it('sends a wrong code back to the code screen', () => {
    expect(
      getConfirmResetPasswordError(errorNamed('CodeMismatchException')),
    ).toEqual({
      message: 'Incorrect code',
      backToCode: true,
    });
  });

  it('sends an expired code back to the code screen', () => {
    const result = getConfirmResetPasswordError(
      errorNamed('ExpiredCodeException'),
    );
    expect(result.backToCode).toBe(true);
    expect(result.message).toMatch(/expired/i);
  });

  it('keeps password problems on the password screen', () => {
    expect(
      getConfirmResetPasswordError(errorNamed('InvalidPasswordException')),
    ).toEqual({ message: INVALID_PASSWORD_MESSAGE, backToCode: false });
  });

  it('falls back to a generic message for unknown errors', () => {
    expect(getConfirmResetPasswordError(errorNamed('SomethingElse'))).toEqual({
      message: 'Something went wrong. Please try again',
      backToCode: false,
    });
  });
  it("shows Cognito's reason when the password breaks its policy", () => {
    const error = errorNamed('InvalidPasswordException');
    error.message =
      'Password did not conform with policy: Password must have uppercase characters';
    expect(getConfirmResetPasswordError(error)).toEqual({
      message: 'Password must have uppercase characters',
      backToCode: false,
    });
  });
});
