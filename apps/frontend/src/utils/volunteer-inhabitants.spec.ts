import { FosterType } from '../types';
import {
  EMPTY_INHABITANTS,
  isInhabitantsComplete,
  toInhabitantsBody,
  type Inhabitants,
} from './volunteer-inhabitants';

const dog = {
  species: FosterType.DOG,
  breed: ' Beagle ',
  ageYear: '2',
  ageMonth: '6',
};

describe('isInhabitantsComplete', () => {
  it('needs both questions answered', () => {
    expect(isInhabitantsComplete(EMPTY_INHABITANTS)).toBe(false);
    expect(
      isInhabitantsComplete({
        ...EMPTY_INHABITANTS,
        hasChildren: false,
        hasPets: false,
      }),
    ).toBe(true);
  });

  it('needs every listed child and pet filled in when the answer is Yes', () => {
    const base: Inhabitants = {
      hasChildren: true,
      childrenAges: ['8'],
      hasPets: true,
      pets: [dog],
    };
    expect(isInhabitantsComplete(base)).toBe(true);
    expect(isInhabitantsComplete({ ...base, childrenAges: [] })).toBe(false);
    expect(isInhabitantsComplete({ ...base, childrenAges: ['8', ''] })).toBe(
      false,
    );
    expect(
      isInhabitantsComplete({ ...base, pets: [{ ...dog, breed: ' ' }] }),
    ).toBe(false);
  });
});

describe('toInhabitantsBody', () => {
  it('converts the answers to numbers and trims the breed', () => {
    expect(
      toInhabitantsBody({
        hasChildren: true,
        childrenAges: ['0', '8'],
        hasPets: true,
        pets: [dog],
      }),
    ).toEqual({
      hasChildren: true,
      childrenAges: [0, 8],
      pets: [
        { species: FosterType.DOG, breed: 'Beagle', ageYear: 2, ageMonth: 6 },
      ],
    });
  });

  it('drops anything filled in before the answer changed to No', () => {
    expect(
      toInhabitantsBody({
        hasChildren: false,
        childrenAges: ['8'],
        hasPets: false,
        pets: [dog],
      }),
    ).toEqual({ hasChildren: false, childrenAges: [], pets: [] });
  });
});
