import { isAccountInactive, isPendingApprovalError } from './accountStatus';
import {
  type AuthenticatedUser,
  type Coordinator,
  type Owner,
  type Volunteer,
  type Staff,
  UserRole,
  VolunteerStatus,
} from '../types';

const volunteerWithStatus = (status: VolunteerStatus): AuthenticatedUser => ({
  role: UserRole.FOSTER_VOLUNTEER,
  user: { status } as Volunteer,
});

describe('isAccountInactive', () => {
  it('is true for an inactive volunteer', () => {
    expect(
      isAccountInactive(volunteerWithStatus(VolunteerStatus.INACTIVE)),
    ).toBe(true);
  });

  it('is false for active and pending volunteers', () => {
    expect(isAccountInactive(volunteerWithStatus(VolunteerStatus.ACTIVE))).toBe(
      false,
    );
    expect(
      isAccountInactive(volunteerWithStatus(VolunteerStatus.PENDING)),
    ).toBe(false);
  });

  it('uses the active flag for coordinators', () => {
    expect(
      isAccountInactive({
        role: UserRole.FOSTER_COORDINATOR,
        user: { active: false } as Coordinator,
      }),
    ).toBe(true);
    expect(
      isAccountInactive({
        role: UserRole.FOSTER_COORDINATOR,
        user: { active: true } as Coordinator,
      }),
    ).toBe(false);
  });

  it('uses the active flag for owners', () => {
    expect(
      isAccountInactive({
        role: UserRole.OWNER,
        user: { active: false } as Owner,
      }),
    ).toBe(true);
  });
  it('uses the active flag for staff', () => {
    expect(
      isAccountInactive({
        role: UserRole.STAFF,
        user: { active: false } as Staff,
      }),
    ).toBe(true);
    expect(
      isAccountInactive({
        role: UserRole.STAFF,
        user: { active: true } as Staff,
      }),
    ).toBe(false);
  });
});

describe('isPendingApprovalError', () => {
  const backendError = (status: number, data: unknown) => ({
    isAxiosError: true,
    response: { status, data },
  });

  it('is true for a 403 with the pending code', () => {
    expect(
      isPendingApprovalError(backendError(403, { code: 'ACCOUNT_PENDING' })),
    ).toBe(true);
  });

  it('is false for other 403s, e.g. a user with no app role', () => {
    expect(
      isPendingApprovalError(
        backendError(403, {
          message: 'User does not have an application role',
        }),
      ),
    ).toBe(false);
  });

  it('is false for other statuses and non-axios errors', () => {
    expect(
      isPendingApprovalError(backendError(404, { code: 'ACCOUNT_PENDING' })),
    ).toBe(false);
    expect(isPendingApprovalError(new Error('Network Error'))).toBe(false);
  });
});
