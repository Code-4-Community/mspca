import { Box, Flex } from '@chakra-ui/react';

interface AuthLayoutProps {
  children: React.ReactNode;
}

const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => (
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
      py={{ base: '8', lg: '24' }} // 32px mobile, 96px desktop
    >
      {children}
    </Box>

    {/* Image placeholder from the hi-fi; desktop only.
        TODO (Step 4): swap to the #D9D9D9 theme token. */}
    <Box
      display={{ base: 'none', lg: 'block' }}
      flex="1"
      bg="placeholder.image"
      borderRadius="3xl"
    />
  </Flex>
);

export default AuthLayout;
