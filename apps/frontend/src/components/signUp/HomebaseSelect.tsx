import { Field, NativeSelect } from '@chakra-ui/react';

import { Homebase } from '../../types';

interface HomebaseSelectProps {
  value: Homebase | '';
  onChange: (value: Homebase) => void;
}

/** A required Homebase dropdown for the create-account forms. */
const HomebaseSelect: React.FC<HomebaseSelectProps> = ({ value, onChange }) => (
  <Field.Root required>
    <Field.Label>
      Homebase
      <Field.RequiredIndicator />
    </Field.Label>
    <NativeSelect.Root size="sm">
      <NativeSelect.Field
        placeholder="Select"
        value={value}
        onChange={(event) => onChange(event.target.value as Homebase)}
      >
        {Object.values(Homebase).map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </NativeSelect.Field>
      <NativeSelect.Indicator />
    </NativeSelect.Root>
  </Field.Root>
);

export default HomebaseSelect;
