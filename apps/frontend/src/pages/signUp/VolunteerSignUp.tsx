import { useState } from 'react';
import {
  Checkbox,
  Field,
  Fieldset,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';

import apiClient from '@api/apiClient';
import AccountEmailField from '@components/signUp/AccountEmailField';
import InhabitantsFields, {
  EMPTY_INHABITANTS,
  isInhabitantsComplete,
  toInhabitantsBody,
  type Inhabitants,
} from '@components/signUp/InhabitantsFields';
import PasswordFields from '@components/signUp/PasswordFields';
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
import SignUpLayout from '@components/signUp/SignUpLayout';
import VerifyEmailStep from '@components/signUp/VerifyEmailStep';
import YesNoField from '@components/signUp/YesNoField';
import { FosterType } from '../../types';
import { getPasswordChecks } from '@utils/password';
import { getCreateAccountErrorMessage } from '@utils/signUp';
import { ROUTES } from '../../routes';

// In the order they're shown. 'email' is where the account is created.
const STEPS = [
  'info',
  'residence',
  'household',
  'inhabitants',
  'comments',
  'password',
  'email',
  'verify',
  'done',
] as const;
type Step = (typeof STEPS)[number];

/**
 * Create-account flow for foster volunteers. Collects the fields the backend's
 * POST /volunteers needs across several steps, creates the account on the
 * email step (which emails a code), then confirms the code.
 */
const VolunteerSignUp: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('info');
  const [info, setInfo] = useState<PersonalInfo>(EMPTY_PERSONAL_INFO);
  const [residence, setResidence] = useState<Residence>(EMPTY_RESIDENCE);
  const [livelyNeighborhood, setLivelyNeighborhood] = useState<boolean | null>(
    null,
  );
  const [hasSeparateFosterRoom, setHasSeparateFosterRoom] = useState<
    boolean | null
  >(null);
  const [fosterTypes, setFosterTypes] = useState<FosterType[]>([]);
  const [inhabitants, setInhabitants] =
    useState<Inhabitants>(EMPTY_INHABITANTS);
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

  const toggleFosterType = (type: FosterType) =>
    setFosterTypes((current) =>
      current.includes(type)
        ? current.filter((selected) => selected !== type)
        : [...current, type],
    );

  const createAccount = async () => {
    if (
      residence.homebase === '' ||
      livelyNeighborhood === null ||
      hasSeparateFosterRoom === null
    ) {
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await apiClient.createVolunteer({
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
        livelyNeighborhood,
        hasSeparateFosterRoom,
        ...toInhabitantsBody(inhabitants),
        notes: notes.trim() || null,
        fosterType: fosterTypes,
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
          submitDisabled={!isPersonalInfoComplete(info, false)}
        >
          <PersonalInfoFields value={info} onChange={setInfo} />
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

    case 'household':
      return (
        <SignUpLayout
          description="Enter information about your household and neighborhood"
          onBack={back}
          onSubmit={next}
          submitDisabled={
            livelyNeighborhood === null ||
            hasSeparateFosterRoom === null ||
            fosterTypes.length === 0
          }
        >
          <Stack gap="5">
            <YesNoField
              label="Neighborhood Type"
              yesLabel="Lively"
              noLabel="Quiet"
              value={livelyNeighborhood}
              onChange={setLivelyNeighborhood}
            />
            <YesNoField
              label="Do you have a separate room for fosters?"
              value={hasSeparateFosterRoom}
              onChange={setHasSeparateFosterRoom}
            />
            {/* Not in the design, but the backend requires it. A Fieldset, not
                a Field: checkboxes inside one Field all share its input id. */}
            <Fieldset.Root>
              <Fieldset.Legend textStyle="sm" fontWeight="medium" mb="2">
                Which animals would you like to foster?
                <Text as="span" color="fg.error" ms="1" aria-hidden>
                  *
                </Text>
              </Fieldset.Legend>
              <Stack gap="2">
                {Object.values(FosterType).map((type) => (
                  <Checkbox.Root
                    key={type}
                    size="sm"
                    checked={fosterTypes.includes(type)}
                    onCheckedChange={() => toggleFosterType(type)}
                  >
                    <Checkbox.HiddenInput />
                    <Checkbox.Control />
                    <Checkbox.Label>{type}</Checkbox.Label>
                  </Checkbox.Root>
                ))}
              </Stack>
            </Fieldset.Root>
          </Stack>
        </SignUpLayout>
      );

    case 'inhabitants':
      return (
        <SignUpLayout
          description="Enter information about the current inhabitants of your home"
          onBack={back}
          onSubmit={next}
          submitDisabled={!isInhabitantsComplete(inhabitants)}
        >
          <InhabitantsFields value={inhabitants} onChange={setInhabitants} />
        </SignUpLayout>
      );

    case 'comments':
      return (
        <SignUpLayout
          description="Feel free to share any additional information"
          onBack={back}
          onSubmit={next}
        >
          <Field.Root>
            <Field.Label>Additional Comments</Field.Label>
            <Textarea
              size="sm"
              rows={4}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </Field.Root>
        </SignUpLayout>
      );

    case 'password':
      return (
        <SignUpLayout
          description="Create a new password based on the requirements listed below"
          onBack={back}
          onSubmit={next}
          submitDisabled={
            !getPasswordChecks(password, confirmPassword).every(
              (check) => check.met,
            )
          }
        >
          <PasswordFields
            password={password}
            confirmPassword={confirmPassword}
            onPasswordChange={setPassword}
            onConfirmPasswordChange={setConfirmPassword}
          />
        </SignUpLayout>
      );

    case 'email':
      return (
        // Pre-filled from the first step and kept in sync with it, so the
        // account is created with whatever email is here.
        <SignUpLayout
          description="Enter the email address to be associated with your account"
          onBack={back}
          onSubmit={createAccount}
          submitDisabled={email === ''}
          submitting={submitting}
        >
          <AccountEmailField
            value={info.email}
            onChange={(newEmail) => setInfo({ ...info, email: newEmail })}
            error={error}
          />
        </SignUpLayout>
      );

    case 'verify':
      // No back arrow: the account already exists, so going back and
      // submitting again would fail as a duplicate.
      return (
        <VerifyEmailStep
          email={email}
          confirm={(code) => apiClient.confirmVolunteer({ email, code })}
          onVerified={() => setStep('done')}
        />
      );

    case 'done':
      return (
        <SignUpLayout
          title="Account Created!"
          description="Please allow 3-5 days for an MSPCA staff member to approve your account"
          submitLabel="Log In"
          onSubmit={() => navigate(ROUTES.SIGN_IN)}
          showLogIn={false}
        />
      );
  }
};

export default VolunteerSignUp;
