import {
  Box,
  Button,
  type ButtonProps,
  Flex,
  Heading,
  IconButton,
  Stack,
  Text,
} from '@chakra-ui/react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { ROUTES } from '../../routes';

interface SignUpLayoutProps {
  title?: string;
  description: React.ReactNode;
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

/** The navy filled button style from the Figma, used for each step's main action. */
export const PRIMARY_BUTTON_STYLES: ButtonProps = {
  h: '11',
  px: '5',
  bg: 'blue.blue3',
  color: 'neutral.contrast',
  borderRadius: '12px',
  textStyle: 'body',
  fontWeight: 'semibold',
};

/** The outlined button style from the Figma, used for Log In. */
const OUTLINE_BUTTON_STYLES: ButtonProps = {
  h: '11',
  px: '5',
  variant: 'outline',
  borderColor: 'neutral.muted',
  color: 'neutral.fg',
  borderRadius: '12px',
  textStyle: 'body',
  fontWeight: 'semibold',
};

/**
 * The card every create-account step sits in, matching the sign-in page: an
 * optional back arrow, the title and description, the step's fields, then
 * Continue and a Log In button that goes to the sign-in page.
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
    // Stops the browser from reloading the page, its default for forms.
    event.preventDefault();
    onSubmit?.();
  };

  return (
    <Flex
      minH="100vh"
      bg={{ base: 'gray.200', lg: 'gray.0' }}
      p={{ base: '8', lg: '16' }}
      gap="87px"
      justify={{ base: 'center', lg: 'flex-start' }}
      align={{ base: 'center', lg: 'stretch' }}
    >
      <Box
        alignSelf="center"
        w={{ base: 'full', lg: '517px' }}
        flexShrink={0}
        bg="gray.50"
        borderRadius="3xl"
        boxShadow="card"
        px={{ base: '9', lg: '14' }}
        py={{ base: '12', lg: '20' }}
      >
        <form onSubmit={handleSubmit}>
          <Stack gap="9">
            <Stack gap="2">
              {onBack && (
                <IconButton
                  aria-label="Back"
                  variant="ghost"
                  size="sm"
                  alignSelf="flex-start"
                  ml="-2"
                  mb="4"
                  onClick={onBack}
                >
                  <ArrowLeft size={20} strokeWidth={1.5} />
                </IconButton>
              )}
              <Heading as="h1" textStyle="h3" fontWeight="bold">
                {title}
              </Heading>
              <Text textStyle="body" color="neutrals.black85">
                {description}
              </Text>
            </Stack>

            {children}

            <Stack gap="4">
              {onSubmit && (
                <Button
                  {...PRIMARY_BUTTON_STYLES}
                  type="submit"
                  disabled={submitDisabled}
                  loading={submitting}
                >
                  {submitLabel}
                </Button>
              )}
              {showLogIn && (
                <Button
                  {...OUTLINE_BUTTON_STYLES}
                  type="button"
                  onClick={() => navigate(ROUTES.SIGN_IN)}
                >
                  Log In
                </Button>
              )}
            </Stack>
          </Stack>
        </form>
      </Box>

      {/* Placeholder image panel, like the sign-in page; desktop only. */}
      <Box
        display={{ base: 'none', lg: 'block' }}
        flex="1"
        bg="gray.200"
        borderRadius="3xl"
      />
    </Flex>
  );
};

export default SignUpLayout;
