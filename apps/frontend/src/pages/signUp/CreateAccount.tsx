import { Stack } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';

import { PrimaryButton } from '@components/auth/AuthElements';
import SignUpLayout from '@components/signUp/SignUpLayout';
import { ROUTES } from '../../routes';

/**
 * The first create-account screen: pick whether the account is for a foster
 * volunteer, a foster coordinator, or MSPCA staff. Each opens its own flow.
 */
const CreateAccount: React.FC = () => {
  const navigate = useNavigate();

  return (
    <SignUpLayout
      description="Select the role for your account"
      onBack={() => navigate(ROUTES.SIGN_IN)}
      showLogIn={false}
    >
      <Stack gap="4">
        <PrimaryButton
          onClick={() => navigate(ROUTES.CREATE_VOLUNTEER_ACCOUNT)}
        >
          Foster Volunteer
        </PrimaryButton>
        <PrimaryButton
          onClick={() => navigate(ROUTES.CREATE_COORDINATOR_ACCOUNT)}
        >
          Foster Coordinator
        </PrimaryButton>
        <PrimaryButton onClick={() => navigate(ROUTES.CREATE_STAFF_ACCOUNT)}>
          MSPCA Staff
        </PrimaryButton>
      </Stack>
    </SignUpLayout>
  );
};

export default CreateAccount;
