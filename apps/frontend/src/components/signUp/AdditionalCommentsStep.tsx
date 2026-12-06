import { Field, Textarea } from '@chakra-ui/react';

import SignUpLayout from '@components/signUp/SignUpLayout';

interface AdditionalCommentsStepProps {
  value: string;
  onChange: (value: string) => void;
  onBack: () => void;
  onSubmit: () => void;
}

/**
 * The optional "Additional Comments" create-account step, used by the
 * volunteer and staff flows. Continue is always enabled.
 */
const AdditionalCommentsStep: React.FC<AdditionalCommentsStepProps> = ({
  value,
  onChange,
  onBack,
  onSubmit,
}) => (
  <SignUpLayout
    description="Feel free to share any additional information"
    onBack={onBack}
    onSubmit={onSubmit}
  >
    <Field.Root>
      <Field.Label>Additional Comments</Field.Label>
      <Textarea
        size="sm"
        rows={4}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field.Root>
  </SignUpLayout>
);

export default AdditionalCommentsStep;
