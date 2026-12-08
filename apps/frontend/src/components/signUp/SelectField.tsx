import { Field, NativeSelect } from '@chakra-ui/react';

interface SelectFieldProps<T extends string> {
  label: string;
  value: T | '';
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  /** Shows the red asterisk after the label. */
  showRequiredIndicator?: boolean;
}

/**
 * A required dropdown with a label and a "Select" placeholder, used across the
 * create-account forms (Homebase, Staff Type, and the inhabitants' ages).
 */
const SelectField = <T extends string>({
  label,
  value,
  onChange,
  options,
  showRequiredIndicator = true,
}: SelectFieldProps<T>): React.ReactElement => (
  <Field.Root required>
    <Field.Label>
      {label}
      {showRequiredIndicator && <Field.RequiredIndicator />}
    </Field.Label>
    <NativeSelect.Root size="sm">
      <NativeSelect.Field
        placeholder="Select"
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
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

export default SelectField;
