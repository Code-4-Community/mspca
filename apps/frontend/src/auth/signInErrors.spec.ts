import {
  getSignInErrorMessage,
  INACTIVE_ACCOUNT_MESSAGE,
  isUserDisabledError,
  isUserNotConfirmedError,
} from './signInErrors';

// Builds an error with the given name, like the ones Amplify's signIn throws.
const errorNamed = (name: string, message = 'Message from Cognito'): Error => {
  const error = new Error(message);
  error.name = name;
  return error;
};

describe('getSignInErrorMessage', () => {
  it('returns a generic message for a wrong password', () => {
    expect(getSignInErrorMessage(errorNamed('NotAuthorizedException'))).toBe(
      'Incorrect email or password',
    );
  });

  it('tells inactive users their account is inactive', () => {
    expect(
      getSignInErrorMessage(
        errorNamed('NotAuthorizedException', 'User is disabled.'),
      ),
    ).toBe(INACTIVE_ACCOUNT_MESSAGE);
  });

  it('returns the same message for an unknown email', () => {
    expect(getSignInErrorMessage(errorNamed('UserNotFoundException'))).toBe(
      'Incorrect email or password',
    );
  });

  it('asks unconfirmed users to verify their email', () => {
    expect(getSignInErrorMessage(errorNamed('UserNotConfirmedException'))).toBe(
      'Please verify your email before signing in',
    );
  });

  it('asks for an email when it is empty', () => {
    expect(getSignInErrorMessage(errorNamed('EmptySignInUsername'))).toBe(
      'Please enter your email',
    );
  });

  it('asks for a password when it is empty', () => {
    expect(getSignInErrorMessage(errorNamed('EmptySignInPassword'))).toBe(
      'Please enter your password',
    );
  });

  it('tells the user to wait after too many attempts', () => {
    expect(getSignInErrorMessage(errorNamed('LimitExceededException'))).toBe(
      'Too many attempts. Please wait a moment and try again',
    );
  });

  it('falls back to a generic message for unknown errors', () => {
    expect(getSignInErrorMessage(errorNamed('SomethingElse'))).toBe(
      'Something went wrong. Please try again',
    );
  });

  it('falls back to a generic message for values that are not errors', () => {
    expect(getSignInErrorMessage('oops')).toBe(
      'Something went wrong. Please try again',
    );
  });
});

describe('isUserDisabledError', () => {
  it('is true for a disabled user', () => {
    expect(
      isUserDisabledError(
        errorNamed('NotAuthorizedException', 'User is disabled.'),
      ),
    ).toBe(true);
  });

  it('is false for a wrong password', () => {
    expect(
      isUserDisabledError(
        errorNamed('NotAuthorizedException', 'Incorrect username or password.'),
      ),
    ).toBe(false);
  });

  it('is false for other errors with a similar message', () => {
    expect(
      isUserDisabledError(errorNamed('SomethingElse', 'User is disabled.')),
    ).toBe(false);
  });

  it('is false for values that are not errors', () => {
    expect(isUserDisabledError('User is disabled.')).toBe(false);
  });
});

describe('isUserNotConfirmedError', () => {
  it('is true for an unconfirmed user', () => {
    expect(
      isUserNotConfirmedError(errorNamed('UserNotConfirmedException')),
    ).toBe(true);
  });

  it('is false for other errors', () => {
    expect(isUserNotConfirmedError(errorNamed('NotAuthorizedException'))).toBe(
      false,
    );
  });
});
