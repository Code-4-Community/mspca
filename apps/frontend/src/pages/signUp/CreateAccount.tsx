import { Button, Stack } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';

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
        <Button onClick={() => navigate(ROUTES.CREATE_VOLUNTEER_ACCOUNT)}>
          Foster Volunteer
        </Button>
        <Button onClick={() => navigate(ROUTES.CREATE_COORDINATOR_ACCOUNT)}>
          Foster Coordinator
        </Button>
        {/* TODO: open the staff flow once the staff endpoints are merged. */}
        <Button disabled>MSPCA Staff</Button>
      </Stack>
    </SignUpLayout>
  );
};

export default CreateAccount;
