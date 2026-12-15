import axios from 'axios';

import { type AuthenticatedUser, UserRole, VolunteerStatus } from '../types';

/** Why a user Cognito signed in still can't use the app. */
export type AccountBlockReason = 'inactive' | 'pending';

/**
 * Whether the signed-in user's account is inactive. Volunteers have a status;
 * staff, coordinators and owners have an active flag.
 */
export const isAccountInactive = (authUser: AuthenticatedUser): boolean => {
  switch (authUser.role) {
    case UserRole.FOSTER_VOLUNTEER:
      return authUser.user.status === VolunteerStatus.INACTIVE;
    case UserRole.STAFF:
    case UserRole.FOSTER_COORDINATOR:
    case UserRole.OWNER:
      return !authUser.user.active;
  }
};

/**
 * Whether GET /api/auth/me refused the user because they're a volunteer still
 * awaiting approval. Must match the backend's AuthErrorCode.ACCOUNT_PENDING.
 */
export const isPendingApprovalError = (error: unknown): boolean =>
  axios.isAxiosError(error) &&
  error.response?.status === 403 &&
  (error.response.data as { code?: unknown } | undefined)?.code ===
    'ACCOUNT_PENDING';
