import { EmailContent, escapeHtml } from '../../utils/emails.utils';
import { FosterStaff } from '../../staff/staff.entity';

/**
 * Builds the email telling a coordinator that a staff member is no longer assigned to them.
 *
 * @param staff - The staff member who was unassigned.
 * @returns The email's subject and HTML body.
 */
export function coordinatorLostStaffEmail(staff: FosterStaff): EmailContent {
  const name = escapeHtml(`${staff.firstName} ${staff.lastName}`);
  return {
    subject: 'Staff member no longer assigned to you',
    bodyHtml: `<p>${name} is no longer assigned to you.</p>`,
  };
}
