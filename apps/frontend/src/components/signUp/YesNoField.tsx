import { Field, HStack, RadioGroup } from '@chakra-ui/react';

interface YesNoFieldProps {
  label: string;
  /** null until the user picks one. */
  value: boolean | null;
  onChange: (value: boolean) => void;
  yesLabel?: string;
  noLabel?: string;
}

/**
 * A required two-option question, e.g. "Do you have children?". The design
 * draws these as checkboxes, but only one can be picked, so they're radios.
 */
const YesNoField: React.FC<YesNoFieldProps> = ({
  label,
  value,
  onChange,
  yesLabel = 'Yes',
  noLabel = 'No',
}) => (
  <Field.Root required>
    <RadioGroup.Root
      size="sm"
      value={value === null ? null : String(value)}
      onValueChange={(details) => onChange(details.value === 'true')}
    >
      <RadioGroup.Label textStyle="sm" fontWeight="medium" mb="2">
        {label}
        <Field.RequiredIndicator />
      </RadioGroup.Label>
      <HStack gap="6">
        {[
          { option: 'true', text: yesLabel },
          { option: 'false', text: noLabel },
        ].map(({ option, text }) => (
          <RadioGroup.Item key={option} value={option}>
            <RadioGroup.ItemHiddenInput />
            <RadioGroup.ItemIndicator />
            <RadioGroup.ItemText>{text}</RadioGroup.ItemText>
          </RadioGroup.Item>
        ))}
      </HStack>
    </RadioGroup.Root>
  </Field.Root>
);

export default YesNoField;
