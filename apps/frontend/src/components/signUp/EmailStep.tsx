import AccountEmailField from '@components/signUp/AccountEmailField';
import SignUpLayout from '@components/signUp/SignUpLayout';

interface EmailStepProps {
  value: string;
  onChange: (value: string) => void;
  /** Whether the trimmed email is allowed for this user type. */
  isValid: (email: string) => boolean;
  /** Shown under the field when a typed email fails `isValid`. */
  invalidMessage: string;
  /** The error from creating the account, if it failed. */
  error: string | null;
  submitting: boolean;
  onBack: () => void;
  onSubmit: () => void;
}

/**
 * The "email to be associated with your account" create-account step, used
 * by the volunteer and staff flows. This is the only place those flows ask for
 * the email, and submitting it creates the account, so an email that's already
 * taken can be fixed right here. The email is only flagged as invalid once
 * something is typed.
 */
const EmailStep: React.FC<EmailStepProps> = ({
  value,
  onChange,
  isValid,
  invalidMessage,
  error,
  submitting,
  onBack,
  onSubmit,
}) => {
  const email = value.trim();
  const valid = isValid(email);

  return (
    <SignUpLayout
      description="Enter the email address to be associated with your account"
      onBack={onBack}
      onSubmit={onSubmit}
      submitDisabled={!valid}
      submitting={submitting}
    >
      <AccountEmailField
        value={value}
        onChange={onChange}
        error={email !== '' && !valid ? invalidMessage : error}
      />
    </SignUpLayout>
  );
};

export default EmailStep;
