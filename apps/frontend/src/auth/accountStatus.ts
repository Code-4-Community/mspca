import { type AuthenticatedUser, UserRole, VolunteerStatus } from '../types';

/**
 * Whether the signed-in user's account is inactive. Volunteers have a status;
 * coordinators and owners have an active flag.
 */
export const isAccountInactive = (authUser: AuthenticatedUser): boolean => {
  switch (authUser.role) {
    case UserRole.FOSTER_VOLUNTEER:
      return authUser.user.status === VolunteerStatus.INACTIVE;
    case UserRole.FOSTER_COORDINATOR:
    case UserRole.OWNER:
      return !authUser.user.active;
  }
};
