import { Heading, Text } from '@chakra-ui/react';
import { useLocation } from 'react-router-dom';
import AuthLayout from '../components/auth/AuthLayout';

// Placeholder for Step 6.
const ConfirmEmail: React.FC = () => {
  const location = useLocation();
  const email = (location.state as { email?: string } | null)?.email;

  return (
    <AuthLayout>
      <Heading as="h1">Confirm email (placeholder)</Heading>
      <Text>Email: {email ?? '(none)'}</Text>
    </AuthLayout>
  );
};

export default ConfirmEmail;
