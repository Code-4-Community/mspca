import { getPasswordChecks } from './password';

// The checks come back in display order:
// length, uppercase, lowercase, number, special, match.
const metFlags = (password: string, confirmPassword: string): boolean[] =>
  getPasswordChecks(password, confirmPassword).map((check) => check.met);

describe('getPasswordChecks', () => {
  it('marks every requirement unmet for an empty password', () => {
    expect(metFlags('', '')).toEqual([
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it('marks every requirement met for a valid, matching password', () => {
    expect(metFlags('Password1!', 'Password1!')).toEqual([
      true,
      true,
      true,
      true,
      true,
      true,
    ]);
  });

  it('needs at least 8 characters', () => {
    expect(metFlags('Pass1!', 'Pass1!')[0]).toBe(false);
    expect(metFlags('Passw1!x', 'Passw1!x')[0]).toBe(true);
  });

  it('needs both an uppercase and a lowercase letter', () => {
    expect(metFlags('password1!', 'password1!').slice(1, 3)).toEqual([
      false,
      true,
    ]);
    expect(metFlags('PASSWORD1!', 'PASSWORD1!').slice(1, 3)).toEqual([
      true,
      false,
    ]);
  });

  it('needs a number', () => {
    expect(metFlags('Password!', 'Password!')[3]).toBe(false);
    expect(metFlags('Password1!', 'Password1!')[3]).toBe(true);
  });

  it('needs a special character', () => {
    expect(metFlags('Password1', 'Password1')[4]).toBe(false);
    expect(metFlags('Password1!', 'Password1!')[4]).toBe(true);
  });

  it('does not count a space as a special character', () => {
    expect(metFlags('Password 12', 'Password 12')[4]).toBe(false);
  });

  it('needs the confirmation to match', () => {
    expect(metFlags('Password1!', 'Password1?')[5]).toBe(false);
  });
});
