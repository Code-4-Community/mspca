import { useState } from 'react';
import { GridItem } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';

import apiClient from '@api/apiClient';
import AccountCreatedStep from '@components/signUp/AccountCreatedStep';
import HomebaseSelect from '@components/signUp/HomebaseSelect';
import PasswordStep from '@components/signUp/PasswordStep';
import PersonalInfoFields, {
  EMPTY_PERSONAL_INFO,
  isPersonalInfoComplete,
  type PersonalInfo,
} from '@components/signUp/PersonalInfoFields';
import SignUpLayout from '@components/signUp/SignUpLayout';
import VerifyEmailStep from '@components/signUp/VerifyEmailStep';
import { Homebase } from '../../types';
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
            <HomebaseSelect value={homebase} onChange={setHomebase} />
          </GridItem>
        </PersonalInfoFields>
      </SignUpLayout>
    );
  }

  if (step === 'password') {
    return (
      // TODO: the coordinator hi-fi has no password or code screens; these
      // reuse the volunteer ones until the design confirms.
      <PasswordStep
        password={password}
        confirmPassword={confirmPassword}
        onPasswordChange={setPassword}
        onConfirmPasswordChange={setConfirmPassword}
        onBack={() => {
          setError(null);
          setStep('info');
        }}
        onSubmit={createAccount}
        submitting={submitting}
        error={error}
      />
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

  return <AccountCreatedStep />;
};

export default CoordinatorSignUp;
