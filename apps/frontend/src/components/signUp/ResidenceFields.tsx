import { Field, Grid, Input } from '@chakra-ui/react';

import HomebaseSelect from '@components/signUp/HomebaseSelect';
import type { Homebase } from '../../types';

export interface Residence {
  address: string;
  city: string;
  zipcode: string;
  homebase: Homebase | '';
}

export const EMPTY_RESIDENCE: Residence = {
  address: '',
  city: '',
  zipcode: '',
  homebase: '',
};

export const isResidenceComplete = (residence: Residence): boolean =>
  [residence.address, residence.city, residence.zipcode].every(
    (value) => value.trim() !== '',
  ) && residence.homebase !== '';

interface ResidenceFieldsProps {
  value: Residence;
  onChange: (value: Residence) => void;
}

/** Address, city, zip code and homebase, for volunteers and staff. */
const ResidenceFields: React.FC<ResidenceFieldsProps> = ({
  value,
  onChange,
}) => {
  const update = (field: keyof Residence) => (fieldValue: string) =>
    onChange({ ...value, [field]: fieldValue });

  return (
    <Grid templateColumns="2fr 1fr" columnGap="4" rowGap="5">
      <Field.Root required>
        <Field.Label>
          Address
          <Field.RequiredIndicator />
        </Field.Label>
        <Input
          size="sm"
          autoComplete="street-address"
          value={value.address}
          onChange={(event) => update('address')(event.target.value)}
        />
      </Field.Root>
      <Field.Root required>
        <Field.Label>
          City
          <Field.RequiredIndicator />
        </Field.Label>
        <Input
          size="sm"
          autoComplete="address-level2"
          value={value.city}
          onChange={(event) => update('city')(event.target.value)}
        />
      </Field.Root>
      <Field.Root required>
        <Field.Label>
          Zip Code
          <Field.RequiredIndicator />
        </Field.Label>
        <Input
          size="sm"
          autoComplete="postal-code"
          maxLength={10}
          value={value.zipcode}
          onChange={(event) => update('zipcode')(event.target.value)}
        />
      </Field.Root>
      <HomebaseSelect value={value.homebase} onChange={update('homebase')} />
    </Grid>
  );
};

export default ResidenceFields;
