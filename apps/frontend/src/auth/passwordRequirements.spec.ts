import {
  getPasswordRequirements,
  type PasswordRequirementId,
} from './passwordRequirements';

// Whether each requirement is met, by id.
const metFor = (
  password: string,
  confirmation = password,
): Record<PasswordRequirementId, boolean> =>
  Object.fromEntries(
    getPasswordRequirements(password, confirmation).map(({ id, met }) => [
      id,
      met,
    ]),
  ) as Record<PasswordRequirementId, boolean>;

describe('getPasswordRequirements', () => {
  it('meets nothing for an empty password', () => {
    expect(Object.values(metFor(''))).toEqual([
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it('needs at least 8 characters, like the Cognito policy', () => {
    expect(metFor('abcdefg').length).toBe(false);
    expect(metFor('abcdefgh').length).toBe(true);
  });

  it('needs an uppercase letter', () => {
    expect(metFor('abc').uppercase).toBe(false);
    expect(metFor('aBc').uppercase).toBe(true);
  });

  it('needs a lowercase letter', () => {
    expect(metFor('ABC').lowercase).toBe(false);
    expect(metFor('AbC').lowercase).toBe(true);
  });

  it('needs a special character Cognito accepts', () => {
    expect(metFor('abc!').special).toBe(true);
    expect(metFor('abc#').special).toBe(true);
    expect(metFor('abcé').special).toBe(false);
    expect(metFor('abc 1').special).toBe(false);
  });

  it('needs a number', () => {
    expect(metFor('abc').number).toBe(false);
    expect(metFor('abc1').number).toBe(true);
  });

  it('needs the passwords to match', () => {
    expect(metFor('abc', 'abd').match).toBe(false);
    expect(metFor('abc', 'abc').match).toBe(true);
  });

  it('rejects the password Cognito rejected for having no uppercase letter', () => {
    expect(metFor('asdfghjkl;1').uppercase).toBe(false);
  });

  it('meets everything for a password that fits the Cognito policy', () => {
    expect(Object.values(metFor('Passw0rd!')).every(Boolean)).toBe(true);
    expect(Object.values(metFor('Asdfghjkl;1')).every(Boolean)).toBe(true);
  });
});
