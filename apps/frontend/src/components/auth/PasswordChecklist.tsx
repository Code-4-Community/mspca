import { Box, HStack, Stack, Text, VisuallyHidden } from '@chakra-ui/react';
import { Check, X } from 'lucide-react';

import type { PasswordRequirement } from '../../auth/passwordRequirements';

/**
 * The live password requirements from the hi-fi: a red ✕ until each is met,
 * then a green ✓.
 */
const PasswordChecklist: React.FC<{ requirements: PasswordRequirement[] }> = ({
  requirements,
}) => (
  <Stack
    as="ul"
    gap="1"
    listStyleType="none"
    aria-label="Password requirements"
  >
    {requirements.map(({ id, label, met }) => {
      const color = met ? 'success.100' : 'error.100';
      return (
        <HStack as="li" key={id} gap="1">
          <Box
            display="flex"
            alignItems="center"
            justifyContent="center"
            boxSize="16px"
            flexShrink={0}
            borderRadius="full"
            bg={color}
            color="gray.0"
          >
            {met ? (
              <Check size={12} strokeWidth={2.5} aria-hidden />
            ) : (
              <X size={12} strokeWidth={2.5} aria-hidden />
            )}
          </Box>
          <Text textStyle="xs" fontWeight="medium" color={color}>
            {label}
            <VisuallyHidden>{met ? ' (met)' : ' (not met)'}</VisuallyHidden>
          </Text>
        </HStack>
      );
    })}
  </Stack>
);

export default PasswordChecklist;
