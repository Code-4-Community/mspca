import { FosterType, type PetBody } from '../types';

/**
 * A pet as it's being filled in. Select values are strings; '' means nothing
 * is picked yet.
 */
export interface PetDraft {
  species: FosterType | '';
  breed: string;
  ageYear: string;
  ageMonth: string;
}

/** The volunteer's answers about the children and pets living with them. */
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

export const EMPTY_PET: PetDraft = {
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

/**
 * Whether the inhabitants step can be submitted: both questions are answered,
 * and when an answer is Yes, at least one child or pet is listed and every one
 * listed is fully filled in.
 *
 * @param inhabitants - The answers so far.
 * @returns True if the step is complete.
 */
export const isInhabitantsComplete = (inhabitants: Inhabitants): boolean =>
  inhabitants.hasChildren !== null &&
  inhabitants.hasPets !== null &&
  (!inhabitants.hasChildren ||
    (inhabitants.childrenAges.length > 0 &&
      inhabitants.childrenAges.every((age) => age !== ''))) &&
  (!inhabitants.hasPets ||
    (inhabitants.pets.length > 0 && inhabitants.pets.every(isPetComplete)));

/**
 * Converts the answers into the fields POST /volunteers expects. Ages become
 * numbers and breeds are trimmed. Children or pets filled in before an answer
 * was changed to No are dropped.
 *
 * @param inhabitants - The completed answers.
 * @returns hasChildren, childrenAges and pets for the create-volunteer body.
 */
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
