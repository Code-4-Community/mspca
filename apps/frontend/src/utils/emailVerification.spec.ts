import { AxiosError, AxiosHeaders } from 'axios';
import { resendSignUpCode } from 'aws-amplify/auth';

import {
  getResendCodeErrorMessage,
  getVerifyCodeErrorMessage,
  resendVerificationCode,
} from './emailVerification';

vi.mock('aws-amplify/auth', () => ({ resendSignUpCode: vi.fn() }));

// Builds an error like the one axios throws when the backend responds.
const responseError = (status: number, message: string): AxiosError =>
  new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    statusText: '',
    data: { message },
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

// Builds an error with the given name, like the ones Amplify throws.
const errorNamed = (name: string): Error => {
  const error = new Error('Message from Cognito');
  error.name = name;
  return error;
};

describe('resendVerificationCode', () => {
  it('asks Amplify to resend the code to the trimmed email', async () => {
    await resendVerificationCode('  jane@mspca.org ');

    expect(resendSignUpCode).toHaveBeenCalledWith({
      username: 'jane@mspca.org',
    });
  });
});

describe('getResendCodeErrorMessage', () => {
  it('asks the user to wait after too many attempts', () => {
    expect(
      getResendCodeErrorMessage(errorNamed('LimitExceededException')),
    ).toBe('Too many attempts. Please wait a moment and try again');
  });

  it('returns a generic message for anything else', () => {
    expect(getResendCodeErrorMessage(new Error('boom'))).toBe(
      "Couldn't send a new code. Please try again",
    );
  });
});

describe('getVerifyCodeErrorMessage', () => {
  it('explains a wrong code', () => {
    expect(
      getVerifyCodeErrorMessage(
        responseError(400, 'Invalid verification code'),
      ),
    ).toBe("That code isn't right. Please check your email and try again");
  });

  it('points to Resend code for an expired code', () => {
    expect(
      getVerifyCodeErrorMessage(
        responseError(400, 'Verification code has expired'),
      ),
    ).toBe('This code has expired. Press Resend code to get a new one');
  });

  it('asks the user to wait after too many attempts', () => {
    expect(getVerifyCodeErrorMessage(responseError(429, 'Too many'))).toBe(
      'Too many attempts. Please wait a moment and try again',
    );
  });

  it('returns a generic message for other errors', () => {
    expect(getVerifyCodeErrorMessage(responseError(500, 'Server error'))).toBe(
      'Something went wrong. Please try again',
    );
    expect(getVerifyCodeErrorMessage(new Error('network'))).toBe(
      'Something went wrong. Please try again',
    );
  });
});
