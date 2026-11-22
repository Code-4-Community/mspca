import { getPasswordChecks } from './password';

// The checks come back in display order: length, special, number, match.
const metFlags = (password: string, confirmPassword: string): boolean[] =>
  getPasswordChecks(password, confirmPassword).map((check) => check.met);

describe('getPasswordChecks', () => {
  it('marks every requirement unmet for an empty password', () => {
    expect(metFlags('', '')).toEqual([false, false, false, false]);
  });

  it('marks every requirement met for a valid, matching password', () => {
    expect(metFlags('password1234!', 'password1234!')).toEqual([
      true,
      true,
      true,
      true,
    ]);
  });

  it('needs at least 10 characters', () => {
    expect(metFlags('pass1!', 'pass1!')[0]).toBe(false);
    expect(metFlags('password1!', 'password1!')[0]).toBe(true);
  });

  it('does not count a space as a special character', () => {
    expect(metFlags('password 12', 'password 12')[1]).toBe(false);
  });

  it('needs the confirmation to match', () => {
    expect(metFlags('password1234!', 'password1234?')[3]).toBe(false);
  });
});
