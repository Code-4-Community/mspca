import { AxiosError, AxiosHeaders } from 'axios';

import {
  getCreateAccountErrorMessage,
  isMspcaEmail,
  isValidEmail,
  isValidUsPhone,
} from './signUp';

// Builds an error like the one axios throws when the backend responds.
const responseError = (status: number, message: unknown): AxiosError =>
  new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    statusText: '',
    data: { message },
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

describe('isValidEmail', () => {
  it('accepts a normal email, ignoring surrounding spaces', () => {
    expect(isValidEmail('jane+test@gmail.com')).toBe(true);
    expect(isValidEmail('  jane@mspca.org ')).toBe(true);
  });

  it('rejects emails without an @, a domain dot, or with spaces inside', () => {
    expect(isValidEmail('jane')).toBe(false);
    expect(isValidEmail('jane@gmail')).toBe(false);
    expect(isValidEmail('ja ne@gmail.com')).toBe(false);
    expect(isValidEmail('')).toBe(false);
  });
});

describe('isValidUsPhone', () => {
  it('accepts 10-digit US numbers in common formats, with or without a leading 1', () => {
    expect(isValidUsPhone('6175551234')).toBe(true);
    expect(isValidUsPhone('(617) 555-1234')).toBe(true);
    expect(isValidUsPhone('617.555.1234')).toBe(true);
    expect(isValidUsPhone('+1 617-555-1234')).toBe(true);
    expect(isValidUsPhone('(617)555-1234')).toBe(true);
    expect(isValidUsPhone('+16175551234')).toBe(true);
    expect(isValidUsPhone('617-555-1234')).toBe(true);
  });

  it('rejects the wrong number of digits, letters, and area codes or exchanges starting with 0 or 1', () => {
    expect(isValidUsPhone('617555123')).toBe(false);
    expect(isValidUsPhone('61755512345')).toBe(false);
    expect(isValidUsPhone('617-555-12ab')).toBe(false);
    expect(isValidUsPhone('117-555-1234')).toBe(false);
    expect(isValidUsPhone('617-155-1234')).toBe(false);
    expect(isValidUsPhone('(+1)1234567890')).toBe(false);
    expect(isValidUsPhone('')).toBe(false);
  });
});

describe('isMspcaEmail', () => {
  it('accepts an @mspca.org email, ignoring case and spaces', () => {
    expect(isMspcaEmail('jane@mspca.org')).toBe(true);
    expect(isMspcaEmail('  Jane.Doe@MSPCA.org ')).toBe(true);
  });

  it('rejects other domains and look-alikes', () => {
    expect(isMspcaEmail('jane@gmail.com')).toBe(false);
    expect(isMspcaEmail('jane@mspca.org.evil.com')).toBe(false);
    expect(isMspcaEmail('jane@notmspca.org')).toBe(false);
    expect(isMspcaEmail('')).toBe(false);
  });
});

describe('getCreateAccountErrorMessage', () => {
  it('explains an email that already has an account', () => {
    expect(getCreateAccountErrorMessage(responseError(409, 'Conflict'))).toBe(
      'An account with this email already exists',
    );
  });

  it('lists every validation message', () => {
    expect(
      getCreateAccountErrorMessage(
        responseError(400, [
          'phone must be a valid phone number',
          'Email must end in @mspca.org',
        ]),
      ),
    ).toBe('phone must be a valid phone number. Email must end in @mspca.org');
  });

  it('shows a single backend message as is', () => {
    expect(
      getCreateAccountErrorMessage(
        responseError(400, 'Password does not meet the requirements'),
      ),
    ).toBe('Password does not meet the requirements');
  });

  it('returns a generic message for other errors', () => {
    expect(getCreateAccountErrorMessage(responseError(500, 'boom'))).toBe(
      'Something went wrong. Please try again',
    );
    expect(getCreateAccountErrorMessage(new Error('network'))).toBe(
      'Something went wrong. Please try again',
    );
  });
});
