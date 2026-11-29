import {
  Box,
  Button,
  Field,
  Flex,
  Grid,
  IconButton,
  Input,
  NativeSelect,
  Stack,
  Text,
} from '@chakra-ui/react';
import { CircleX, Plus } from 'lucide-react';

import YesNoField from '@components/signUp/YesNoField';
import { FosterType, type PetBody } from '../../types';

// Select values are strings; '' means nothing is picked yet.
export interface PetDraft {
  species: FosterType | '';
  breed: string;
  ageYear: string;
  ageMonth: string;
}

export interface Inhabitants {
  hasChildren: boolean | null;
  childrenAges: string[];
  hasPets: boolean | null;
  pets: PetDraft[];
}

export const EMPTY_INHABITANTS: Inhabitants = {
  hasChildren: null,
  childrenAges: [],
  hasPets: null,
  pets: [],
};

const EMPTY_PET: PetDraft = {
  species: '',
  breed: '',
  ageYear: '',
  ageMonth: '',
};

const isPetComplete = (pet: PetDraft): boolean =>
  pet.species !== '' &&
  pet.breed.trim() !== '' &&
  pet.ageYear !== '' &&
  pet.ageMonth !== '';

/** Both questions are answered, and every child and pet listed is filled in. */
export const isInhabitantsComplete = (inhabitants: Inhabitants): boolean =>
  inhabitants.hasChildren !== null &&
  inhabitants.hasPets !== null &&
  (!inhabitants.hasChildren ||
    (inhabitants.childrenAges.length > 0 &&
      inhabitants.childrenAges.every((age) => age !== ''))) &&
  (!inhabitants.hasPets ||
    (inhabitants.pets.length > 0 && inhabitants.pets.every(isPetComplete)));

/** The children's ages and pets to send, empty when the answer was No. */
export const toInhabitantsBody = (
  inhabitants: Inhabitants,
): { hasChildren: boolean; childrenAges: number[]; pets: PetBody[] } => ({
  hasChildren: inhabitants.hasChildren === true,
  childrenAges: inhabitants.hasChildren
    ? inhabitants.childrenAges.map(Number)
    : [],
  pets: inhabitants.hasPets
    ? inhabitants.pets.map((pet) => ({
        species: pet.species as FosterType,
        breed: pet.breed.trim(),
        ageYear: Number(pet.ageYear),
        ageMonth: Number(pet.ageMonth),
      }))
    : [],
});

const range = (count: number): number[] =>
  Array.from({ length: count }, (_, index) => index);

const yearsLabel = (years: number): string =>
  `${years} ${years === 1 ? 'year' : 'years'}`;

interface SelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}

const Select: React.FC<SelectProps> = ({ label, value, onChange, options }) => (
  <Field.Root required>
    <Field.Label>{label}</Field.Label>
    <NativeSelect.Root size="sm">
      <NativeSelect.Field
        placeholder="Select"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </NativeSelect.Field>
      <NativeSelect.Indicator />
    </NativeSelect.Root>
  </Field.Root>
);

interface EntryCardProps {
  title: string;
  onRemove: () => void;
  children: React.ReactNode;
}

const EntryCard: React.FC<EntryCardProps> = ({ title, onRemove, children }) => (
  <Box borderWidth="1px" borderRadius="md" p="3">
    <Flex justify="space-between" align="center" mb="2">
      <Text textStyle="sm" fontWeight="semibold">
        {title}
      </Text>
      <IconButton
        aria-label={`Remove ${title}`}
        variant="ghost"
        size="2xs"
        onClick={onRemove}
      >
        <CircleX />
      </IconButton>
    </Flex>
    {children}
  </Box>
);

const AddButton: React.FC<{ label: string; onClick: () => void }> = ({
  label,
  onClick,
}) => (
  <Button variant="subtle" size="sm" alignSelf="flex-start" onClick={onClick}>
    {label}
    <Plus />
  </Button>
);

interface InhabitantsFieldsProps {
  value: Inhabitants;
  onChange: (value: Inhabitants) => void;
}

/** Whether the volunteer has children and pets, and their details. */
const InhabitantsFields: React.FC<InhabitantsFieldsProps> = ({
  value,
  onChange,
}) => {
  const update = (changes: Partial<Inhabitants>) =>
    onChange({ ...value, ...changes });

  const setChildAge = (index: number, age: string) =>
    update({
      childrenAges: value.childrenAges.map((current, i) =>
        i === index ? age : current,
      ),
    });

  const setPet = (index: number, changes: Partial<PetDraft>) =>
    update({
      pets: value.pets.map((pet, i) =>
        i === index ? { ...pet, ...changes } : pet,
      ),
    });

  return (
    <Stack gap="5">
      <YesNoField
        label="Children"
        value={value.hasChildren}
        onChange={(hasChildren) =>
          // Start with one child to fill in, rather than an empty list.
          update({
            hasChildren,
            childrenAges:
              hasChildren && value.childrenAges.length === 0
                ? ['']
                : value.childrenAges,
          })
        }
      />
      {value.hasChildren && (
        <Stack gap="3">
          {value.childrenAges.map((age, index) => (
            <EntryCard
              // Index keys are fine: every field is controlled, so removing an
              // earlier entry can't leave stale input values behind.
              key={index}
              title={`Child ${index + 1}`}
              onRemove={() =>
                update({
                  childrenAges: value.childrenAges.filter(
                    (_, i) => i !== index,
                  ),
                })
              }
            >
              <Select
                label="Age"
                value={age}
                onChange={(newAge) => setChildAge(index, newAge)}
                options={range(18).map((years) => ({
                  value: String(years),
                  label: years === 0 ? 'Under 1 year' : yearsLabel(years),
                }))}
              />
            </EntryCard>
          ))}
          <AddButton
            label="Add Child"
            onClick={() =>
              update({ childrenAges: [...value.childrenAges, ''] })
            }
          />
        </Stack>
      )}

      <YesNoField
        label="Pets"
        value={value.hasPets}
        onChange={(hasPets) =>
          update({
            hasPets,
            pets: hasPets && value.pets.length === 0 ? [EMPTY_PET] : value.pets,
          })
        }
      />
      {value.hasPets && (
        <Stack gap="3">
          {value.pets.map((pet, index) => (
            <EntryCard
              key={index}
              title={`Pet ${index + 1}`}
              onRemove={() =>
                update({ pets: value.pets.filter((_, i) => i !== index) })
              }
            >
              <Grid templateColumns="repeat(2, 1fr)" columnGap="3" rowGap="3">
                <Select
                  label="Species"
                  value={pet.species}
                  onChange={(species) =>
                    setPet(index, { species: species as FosterType })
                  }
                  options={Object.values(FosterType).map((type) => ({
                    value: type,
                    label: type,
                  }))}
                />
                <Field.Root required>
                  <Field.Label>Breed</Field.Label>
                  <Input
                    size="sm"
                    value={pet.breed}
                    onChange={(event) =>
                      setPet(index, { breed: event.target.value })
                    }
                  />
                </Field.Root>
                <Select
                  label="Age (years)"
                  value={pet.ageYear}
                  onChange={(ageYear) => setPet(index, { ageYear })}
                  options={range(31).map((years) => ({
                    value: String(years),
                    label: yearsLabel(years),
                  }))}
                />
                <Select
                  label="Age (months)"
                  value={pet.ageMonth}
                  onChange={(ageMonth) => setPet(index, { ageMonth })}
                  options={range(12).map((months) => ({
                    value: String(months),
                    label: `${months} ${months === 1 ? 'month' : 'months'}`,
                  }))}
                />
              </Grid>
            </EntryCard>
          ))}
          <AddButton
            label="Add Pet"
            onClick={() => update({ pets: [...value.pets, EMPTY_PET] })}
          />
        </Stack>
      )}
    </Stack>
  );
};

export default InhabitantsFields;
