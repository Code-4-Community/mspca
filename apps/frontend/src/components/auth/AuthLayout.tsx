import { Box, Flex, Link, Stack } from '@chakra-ui/react';
import { ArrowLeft } from 'lucide-react';
import { Link as RouterLink } from 'react-router-dom';

interface AuthLayoutProps {
  children: React.ReactNode;
  /** Shows a back arrow at the top of the card that links here. */
  backTo?: string;
}

/**
 * The frame shared by every auth screen in the hi-fis: a card on the left and
 * a placeholder panel on the right (desktop only).
 */
const AuthLayout: React.FC<AuthLayoutProps> = ({ children, backTo }) => (
  <Flex
    minH="100vh"
    bg={{ base: 'gray.200', lg: 'gray.0' }}
    p="8" // 32px
    gap="8" // 32px
    justify="center"
    align={{ base: 'center', lg: 'stretch' }}
  >
    <Box
      alignSelf="center"
      w="full"
      maxW="531px"
      flexShrink={0}
      bg="gray.50"
      borderRadius="3xl" // 24px
      boxShadow="card"
      px={{ base: '8', lg: '12' }} // 32px mobile, 48px desktop
      pt={{ base: '8', lg: backTo ? '16' : '24' }} // 64px with a back arrow, else 96px
      pb={{ base: '8', lg: '24' }} // 96px
    >
      <Stack gap="8">
        {backTo && (
          <Link asChild color="black" aria-label="Back" w="fit-content">
            <RouterLink to={backTo}>
              <ArrowLeft size={24} strokeWidth={2} aria-hidden />
            </RouterLink>
          </Link>
        )}
        <Box>{children}</Box>
      </Stack>
    </Box>

    {/* Image placeholder from the hi-fi; desktop only. */}
    <Box
      display={{ base: 'none', lg: 'block' }}
      flex="1"
      bg="placeholder.image"
      borderRadius="3xl"
    />
  </Flex>
);

export default AuthLayout;
