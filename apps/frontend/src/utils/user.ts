import { UserRole, type AuthenticatedUser } from '../types';

/**
 * The signed-in user's ID from their role's table: their volunteerId,
 * staffId, coordinatorId, or ownerId.
 *
 * @param currentUser - The signed-in user, from useCurrentUser.
 * @returns The user's ID.
 */
export const getUserId = (currentUser: AuthenticatedUser): number => {
  switch (currentUser.role) {
    case UserRole.FOSTER_VOLUNTEER:
      return currentUser.user.volunteerId;
    case UserRole.STAFF:
      return currentUser.user.staffId;
    case UserRole.FOSTER_COORDINATOR:
      return currentUser.user.coordinatorId;
    case UserRole.OWNER:
      return currentUser.user.ownerId;
  }
};
