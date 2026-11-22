import { useState } from 'react';
import { Field, GridItem, NativeSelect, Text } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';

import apiClient from '@api/apiClient';
import PasswordFields from '@components/signUp/PasswordFields';
import PersonalInfoFields, {
  EMPTY_PERSONAL_INFO,
  isPersonalInfoComplete,
  type PersonalInfo,
} from '@components/signUp/PersonalInfoFields';
import SignUpLayout from '@components/signUp/SignUpLayout';
import VerifyEmailStep from '@components/signUp/VerifyEmailStep';
import { Homebase } from '../../types';
import { getPasswordChecks } from '@utils/password';
import { getCreateAccountErrorMessage } from '@utils/signUp';
import { ROUTES } from '../../routes';

type Step = 'info' | 'password' | 'verify' | 'done';

/**
 * Create-account flow for foster coordinators: personal info and homebase,
 * then a password (which creates the account and emails a code), then the
 * code, then a confirmation. Coordinators must use an @mspca.org email.
 */
const CoordinatorSignUp: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('info');
  const [info, setInfo] = useState<PersonalInfo>(EMPTY_PERSONAL_INFO);
  const [homebase, setHomebase] = useState<Homebase | ''>('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const email = info.email.trim();

  const createAccount = async () => {
    if (homebase === '') return;
    setError(null);
    setSubmitting(true);
    try {
      await apiClient.createCoordinator({
        firstName: info.firstName.trim(),
        lastName: info.lastName.trim(),
        phone: info.phone.trim(),
        secondaryPhone: info.secondaryPhone.trim() || null,
        email,
        password,
        homebase,
      });
      setStep('verify');
    } catch (err) {
      setError(getCreateAccountErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 'info') {
    return (
      <SignUpLayout
        description="Enter your personal information below"
        onBack={() => navigate(ROUTES.CREATE_ACCOUNT)}
        onSubmit={() => setStep('password')}
        submitDisabled={!isPersonalInfoComplete(info, true) || homebase === ''}
      >
        <PersonalInfoFields value={info} onChange={setInfo} requireMspcaEmail>
          <GridItem>
            <Field.Root required>
              <Field.Label>
                Homebase
                <Field.RequiredIndicator />
              </Field.Label>
              <NativeSelect.Root size="sm">
                <NativeSelect.Field
                  placeholder="Select"
                  value={homebase}
                  onChange={(event) =>
                    setHomebase(event.target.value as Homebase)
                  }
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
          </GridItem>
        </PersonalInfoFields>
      </SignUpLayout>
    );
  }

  if (step === 'password') {
    return (
      // TODO: the coordinator hi-fi has no password or code screens; these
      // reuse the volunteer ones until the design confirms.
      <SignUpLayout
        description="Create a new password based on the requirements listed below"
        onBack={() => {
          setError(null);
          setStep('info');
        }}
        onSubmit={createAccount}
        submitDisabled={
          !getPasswordChecks(password, confirmPassword).every(
            (check) => check.met,
          )
        }
        submitting={submitting}
      >
        <PasswordFields
          password={password}
          confirmPassword={confirmPassword}
          onPasswordChange={setPassword}
          onConfirmPasswordChange={setConfirmPassword}
        />
        {error && (
          <Text textStyle="sm" color="fg.error" role="alert">
            {error}
          </Text>
        )}
      </SignUpLayout>
    );
  }

  if (step === 'verify') {
    // No back arrow: the account already exists, so going back and submitting
    // again would fail as a duplicate.
    return (
      <VerifyEmailStep
        email={email}
        confirm={(code) => apiClient.confirmCoordinator({ email, code })}
        onVerified={() => setStep('done')}
      />
    );
  }

  return (
    // TODO: coordinators are active right away in the backend; confirm with
    // the design whether they should see the approval message.
    <SignUpLayout
      title="Account Created!"
      description="Please allow 3-5 days for an MSPCA staff member to approve your account"
      submitLabel="Log In"
      onSubmit={() => navigate(ROUTES.SIGN_IN)}
      showLogIn={false}
    />
  );
};

export default CoordinatorSignUp;
