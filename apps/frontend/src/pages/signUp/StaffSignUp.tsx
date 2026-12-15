import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import apiClient from '@api/apiClient';
import AccountCreatedStep from '@components/signUp/AccountCreatedStep';
import AccountEmailField from '@components/signUp/AccountEmailField';
import AdditionalCommentsStep from '@components/signUp/AdditionalCommentsStep';
import PasswordStep from '@components/signUp/PasswordStep';
import PersonalInfoFields, {
  EMPTY_PERSONAL_INFO,
  isPersonalInfoComplete,
  type PersonalInfo,
} from '@components/signUp/PersonalInfoFields';
import ResidenceFields, {
  EMPTY_RESIDENCE,
  isResidenceComplete,
  type Residence,
} from '@components/signUp/ResidenceFields';
import SelectField from '@components/signUp/SelectField';
import SignUpLayout from '@components/signUp/SignUpLayout';
import VerifyEmailStep from '@components/signUp/VerifyEmailStep';
import { StaffType } from '../../types';
import { getCreateAccountErrorMessage, isMspcaEmail } from '@utils/signUp';
import { ROUTES } from '../../routes';

// In the order they're shown. 'email' is where the account is created. The
// design also has the volunteer household screens here, but the backend
// doesn't take those fields for staff, so they're left out.
const STEPS = [
  'info',
  'residence',
  'comments',
  'password',
  'email',
  'verify',
  'done',
] as const;
type Step = (typeof STEPS)[number];

const STAFF_TYPE_OPTIONS = Object.values(StaffType).map((type) => ({
  value: type,
  label: type,
}));

/**
 * Create-account flow for MSPCA staff. Like the volunteer flow, but with a
 * staff type, an @mspca.org email, and no household questions.
 */
const StaffSignUp: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('info');
  const [info, setInfo] = useState<PersonalInfo>(EMPTY_PERSONAL_INFO);
  const [staffType, setStaffType] = useState<StaffType | ''>('');
  const [residence, setResidence] = useState<Residence>(EMPTY_RESIDENCE);
  const [notes, setNotes] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const email = info.email.trim();

  const goTo = (offset: 1 | -1) => () => {
    setError(null);
    setStep(STEPS[STEPS.indexOf(step) + offset]);
  };
  const next = goTo(1);
  const back = goTo(-1);

  const createAccount = async () => {
    if (staffType === '' || residence.homebase === '') return;
    setError(null);
    setSubmitting(true);
    try {
      await apiClient.createStaff({
        firstName: info.firstName.trim(),
        lastName: info.lastName.trim(),
        phone: info.phone.trim(),
        secondaryPhone: info.secondaryPhone.trim() || null,
        email,
        password,
        address: residence.address.trim(),
        city: residence.city.trim(),
        zipcode: residence.zipcode.trim(),
        homebase: residence.homebase,
        notes: notes.trim() || null,
        staffType,
      });
      setStep('verify');
    } catch (err) {
      setError(getCreateAccountErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  switch (step) {
    case 'info':
      return (
        <SignUpLayout
          description="Enter your personal information below"
          onBack={() => navigate(ROUTES.CREATE_ACCOUNT)}
          onSubmit={next}
          submitDisabled={
            !isPersonalInfoComplete(info, true) || staffType === ''
          }
        >
          <PersonalInfoFields value={info} onChange={setInfo} requireMspcaEmail>
            <SelectField
              label="Staff Type"
              value={staffType}
              onChange={setStaffType}
              options={STAFF_TYPE_OPTIONS}
            />
          </PersonalInfoFields>
        </SignUpLayout>
      );

    case 'residence':
      return (
        <SignUpLayout
          description="Enter your information about your permanent residence below"
          onBack={back}
          onSubmit={next}
          submitDisabled={!isResidenceComplete(residence)}
        >
          <ResidenceFields value={residence} onChange={setResidence} />
        </SignUpLayout>
      );

    case 'comments':
      return (
        <AdditionalCommentsStep
          value={notes}
          onChange={setNotes}
          onBack={back}
          onSubmit={next}
        />
      );

    case 'password':
      return (
        <PasswordStep
          password={password}
          confirmPassword={confirmPassword}
          onPasswordChange={setPassword}
          onConfirmPasswordChange={setConfirmPassword}
          onBack={back}
          onSubmit={next}
        />
      );

    case 'email': {
      // Only flag the email once something is typed.
      const emailError =
        email !== '' && !isMspcaEmail(email)
          ? 'Email must end in @mspca.org'
          : error;
      return (
        <SignUpLayout
          description="Enter the email address to be associated with your account"
          onBack={back}
          onSubmit={createAccount}
          submitDisabled={!isMspcaEmail(email)}
          submitting={submitting}
        >
          <AccountEmailField
            value={info.email}
            onChange={(newEmail) => setInfo({ ...info, email: newEmail })}
            error={emailError}
          />
        </SignUpLayout>
      );
    }

    case 'verify':
      // No back arrow: the account already exists, so going back and
      // submitting again would fail as a duplicate.
      return (
        <VerifyEmailStep
          email={email}
          confirm={(code) => apiClient.confirmStaff({ email, code })}
          onVerified={() => setStep('done')}
        />
      );

    case 'done':
      return <AccountCreatedStep />;
  }
};

export default StaffSignUp;
