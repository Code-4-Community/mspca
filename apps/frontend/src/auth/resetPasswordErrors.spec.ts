import {
  EMAIL_NOT_FOUND_MESSAGE,
  getResetPasswordErrorMessage,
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
