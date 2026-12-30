import { Stack } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';

import {
  AuthHeader,
  PrimaryButton,
  SecondaryButton,
} from '@components/auth/AuthElements';
import AuthLayout from '@components/auth/AuthLayout';
import { ROUTES } from '../../routes';

interface SignUpLayoutProps {
  title?: string;
  description: string;
  children?: React.ReactNode;
  /** Called when Continue is pressed. Without it there's no Continue button. */
  onSubmit?: () => void;
  /** Shows a back arrow above the title when given. */
  onBack?: () => void;
  submitLabel?: string;
  submitDisabled?: boolean;
  submitting?: boolean;
  /** Set false on screens whose main button already goes to sign in. */
  showLogIn?: boolean;
}

/**
 * The card every create-account step sits in, built on the sign-in pages'
 * AuthLayout: an optional back arrow, the title and description, the step's
 * fields, then Continue and a Log In button that goes to the sign-in page.
 */
const SignUpLayout: React.FC<SignUpLayoutProps> = ({
  title = 'Create Account',
  description,
  children,
  onSubmit,
  onBack,
  submitLabel = 'Continue',
  submitDisabled = false,
  submitting = false,
  showLogIn = true,
}) => {
  const navigate = useNavigate();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit?.();
  };

  return (
    <AuthLayout onBack={onBack}>
      <form onSubmit={handleSubmit} noValidate>
        <Stack gap="9">
          <AuthHeader title={title} description={description} />

          {children}

          <Stack gap="4">
            {onSubmit && (
              <PrimaryButton
                type="submit"
                disabled={submitDisabled}
                loading={submitting}
              >
                {submitLabel}
              </PrimaryButton>
            )}
            {showLogIn && (
              <SecondaryButton
                type="button"
                onClick={() => navigate(ROUTES.SIGN_IN)}
              >
                Log In
              </SecondaryButton>
            )}
          </Stack>
        </Stack>
      </form>
    </AuthLayout>
  );
};

export default SignUpLayout;
