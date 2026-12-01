import { isAccountInactive } from './accountStatus';
import {
  type AuthenticatedUser,
  type Coordinator,
  type Owner,
  type Volunteer,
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
});
