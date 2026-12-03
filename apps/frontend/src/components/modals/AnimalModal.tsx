import { useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  Flex,
  Icon,
  Image,
  Portal,
  Text,
  Textarea,
} from '@chakra-ui/react';
import { ExternalLink, House } from 'lucide-react';

import apiClient from '@api/apiClient';
import { UserRole, type Animal } from '../../types';
import { HOMEBASE_ADDRESSES, formatAge } from '@utils/animals';
import { PLACEHOLDER_IMAGE } from '../AnimalCard';
import HomebaseMap from '../HomebaseMap';
import RestrictionTag from '../RestrictionTag';
import { useCurrentUser } from '../../auth/userContext';

interface AnimalModalProps {
  animal: Animal | null;
  onClose: () => void;
}

/**
 * Detail modal for one animal, opened from the "See More" button on an
 * `AnimalCard`.
 *
 * Shows the animal's photo, the address of its homebase, name, breed, age,
 * restriction tags and foster bio. At the bottom the volunteer can type
 * optional comments and press Apply to submit a match request for the animal
 * (`apiClient.createMatch`); the modal closes once the request succeeds, and
 * Back closes it too. Pass `animal={null}` to keep it closed. Comments are kept
 * per animal, so closing and reopening the same animal keeps what was typed,
 * while another animal starts blank. They're cleared once the request succeeds.
 */
const AnimalModal: React.FC<AnimalModalProps> = ({ animal, onClose }) => {
  const [commentsByAnimal, setCommentsByAnimal] = useState<
    Record<number, string>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { currentUser } = useCurrentUser();
  const volunteerId =
    currentUser?.role === UserRole.FOSTER_VOLUNTEER
      ? currentUser.user.volunteerId
      : null;

  const comments = animal ? commentsByAnimal[animal.animalId] ?? '' : '';

  const setComments = (animalId: number, value: string) =>
    setCommentsByAnimal((current) => ({ ...current, [animalId]: value }));

  const handleClose = () => {
    setError(null);
    onClose();
  };

  const handleApply = async (selectedAnimal: Animal) => {
    if (volunteerId === null) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiClient.createMatch({
        volunteerId,
        chameleonAnimalId: selectedAnimal.chameleonAnimalId,
        additionalComments: comments.trim() || undefined,
      });
      setComments(selectedAnimal.animalId, '');
      handleClose();
    } catch {
      setError('Could not submit your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog.Root
      open={animal !== null}
      onOpenChange={(e) => {
        if (!e.open) handleClose();
      }}
      placement="center"
      scrollBehavior="inside"
      lazyMount
      unmountOnExit
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          {animal && (
            <Dialog.Content
              w={{ base: 'calc(100vw - 32px)', md: '704px' }}
              maxW="704px"
              h="auto"
              maxH="calc(100vh - 32px)"
              p={{ base: '4', md: '8' }}
              m="0"
              bg="bg"
              borderRadius="3xl"
              boxShadow="card"
              display="flex"
              flexDirection="column"
              gap={{ base: '4', md: '8' }}
              overflow="hidden"
            >
              <Flex
                alignSelf="stretch"
                flex="1"
                minH="0"
                direction="column"
                gap="2"
              >
                <Flex gap={{ base: '2', md: '4' }}>
                  <Image
                    flex={{ base: 'none', md: '1' }}
                    src={PLACEHOLDER_IMAGE}
                    alt={animal.name}
                    w={{ base: '200px', md: 'auto' }}
                    h={{ base: '200px', md: '286px' }}
                    minW="0"
                    borderRadius="2xl"
                    objectFit="cover"
                  />
                  <Flex
                    position="relative"
                    flex={{ base: '1', md: 'none' }}
                    alignSelf="stretch"
                    minW="0"
                    boxSize={{ md: '286px' }}
                    direction="column"
                    justify="flex-end"
                    gap="2.5"
                    borderRadius="2xl"
                    overflow="hidden"
                  >
                    <Box position="absolute" inset="0" zIndex="0">
                      <HomebaseMap homebases={[animal.location]} />
                    </Box>
                    <Flex
                      position="relative"
                      zIndex="1"
                      px="3"
                      py="2"
                      bg="rgba(41, 37, 36, 0.75)"
                      justify="space-between"
                      align="center"
                    >
                      <Text
                        color="gray.0"
                        textStyle="body-small"
                        fontWeight="semibold"
                      >
                        {HOMEBASE_ADDRESSES[animal.location]}
                      </Text>
                      <Icon asChild boxSize="5" color="gray.0">
                        <ExternalLink strokeWidth={1} aria-hidden />
                      </Icon>
                    </Flex>
                  </Flex>
                </Flex>

                <Flex
                  flex="1"
                  minH="0"
                  direction="column"
                  gap="4"
                  overflowY="auto"
                >
                  <Flex direction="column" gap="2">
                    <Flex direction="column" gap="1">
                      <Flex direction="column">
                        <Dialog.Title
                          color="neutrals.black"
                          textStyle="h4"
                          fontWeight="bold"
                          lineHeight="46px"
                          mb="-2.5"
                        >
                          {animal.name}
                        </Dialog.Title>
                        <Text
                          color="neutrals.black85"
                          textStyle="body-small"
                          fontWeight="medium"
                        >
                          {animal.breed.join(', ')}
                        </Text>
                      </Flex>
                      <Flex justify="flex-start" align="center" gap="1">
                        <Icon asChild boxSize="5" color="neutrals.black">
                          <House strokeWidth={1} aria-hidden />
                        </Icon>
                        {/* TODO: Figma shows "5 Month Foster" (foster length), which
                    the schema doesn't have. Showing the animal's age. */}
                        <Text
                          color="neutrals.black"
                          textStyle="body"
                          fontWeight="semibold"
                        >
                          {formatAge(animal.ageYear, animal.ageMonth)}
                        </Text>
                      </Flex>
                    </Flex>
                    {animal.restrictions && animal.restrictions.length > 0 && (
                      <Flex wrap="wrap" gap="1 2">
                        {animal.restrictions.map((label) => (
                          <RestrictionTag key={label} label={label} />
                        ))}
                      </Flex>
                    )}
                  </Flex>
                  <Text
                    color="neutrals.black"
                    textStyle="body"
                    whiteSpace="pre-wrap"
                  >
                    {animal.fosterBioMemo}
                  </Text>
                </Flex>
              </Flex>

              <Flex alignSelf="stretch" direction="column" gap="4">
                <Textarea
                  h="11"
                  minH="11"
                  px="2.5"
                  py="2"
                  placeholder="Additional Comments"
                  value={comments}
                  onChange={(e) => setComments(animal.animalId, e.target.value)}
                  disabled={submitting}
                  borderRadius="sm"
                  borderWidth="0"
                  outline="1px solid"
                  outlineColor="border.emphasized"
                  outlineOffset="-1px"
                  textStyle="body-small"
                  resize="vertical"
                  _placeholder={{ color: 'fg.muted' }}
                />
                {error && <Text color="fg.error">{error}</Text>}
                {volunteerId === null && (
                  <Text color="fg.muted" textStyle="body-small">
                    Only foster volunteers can apply.
                  </Text>
                )}
                <Flex gap="4">
                  <Button
                    variant="outline"
                    flex="1"
                    h="11"
                    px="5"
                    border="none"
                    borderRadius="12px"
                    outline="1px solid"
                    outlineColor="neutral.muted"
                    outlineOffset="-1px"
                    color="neutral.fg"
                    textStyle="body"
                    fontWeight="semibold"
                    onClick={handleClose}
                  >
                    Back
                  </Button>
                  <Button
                    flex="1"
                    h="11"
                    px="5"
                    bg="neutral.solid"
                    color="neutral.contrast"
                    borderRadius="12px"
                    textStyle="body"
                    fontWeight="semibold"
                    onClick={() => handleApply(animal)}
                    loading={submitting}
                    disabled={volunteerId === null}
                  >
                    Apply
                  </Button>
                </Flex>
              </Flex>
            </Dialog.Content>
          )}
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
};

export default AnimalModal;
