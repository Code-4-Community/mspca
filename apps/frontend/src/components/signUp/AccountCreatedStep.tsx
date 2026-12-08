import { useNavigate } from 'react-router-dom';

import SignUpLayout from '@components/signUp/SignUpLayout';
import { ROUTES } from '../../routes';

/**
 * The last create-account screen, shared by every flow: "Account Created!"
 * with the approval message from the Figma and a Log In button.
 *
 * Every role sees the approval message, as in the design, even though the
 * backend currently makes coordinators and staff active right away.
 */
const AccountCreatedStep: React.FC = () => {
  const navigate = useNavigate();

  return (
    <SignUpLayout
      title="Account Created!"
      description="Please allow 3-5 days for an MSPCA staff member to approve your account"
      submitLabel="Log In"
      onSubmit={() => navigate(ROUTES.SIGN_IN)}
      showLogIn={false}
    />
  );
};

export default AccountCreatedStep;
