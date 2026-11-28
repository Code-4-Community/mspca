import { useState } from 'react';
import {
  Checkbox,
  Field,
  Grid,
  GridItem,
  Input,
  InputGroup,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react';
import { Mail } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import apiClient from '@api/apiClient';
import HomebaseSelect from '@components/signUp/HomebaseSelect';
import PasswordFields from '@components/signUp/PasswordFields';
import PersonalInfoFields, {
  EMPTY_PERSONAL_INFO,
  isPersonalInfoComplete,
  type PersonalInfo,
} from '@components/signUp/PersonalInfoFields';
import SignUpLayout from '@components/signUp/SignUpLayout';
import VerifyEmailStep from '@components/signUp/VerifyEmailStep';
import { FosterType, type Homebase } from '../../types';
import { getPasswordChecks } from '@utils/password';
import { getCreateAccountErrorMessage } from '@utils/signUp';
import { ROUTES } from '../../routes';

// In the order they're shown. 'email' is where the account is created.
const STEPS = [
  'info',
  'residence',
  'household',
  'comments',
  'password',
  'email',
  'verify',
  'done',
] as const;
type Step = (typeof STEPS)[number];

interface Residence {
  address: string;
  city: string;
  zipcode: string;
  homebase: Homebase | '';
}

const EMPTY_RESIDENCE: Residence = {
  address: '',
  city: '',
  zipcode: '',
  homebase: '',
};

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
  const [fosterTypes, setFosterTypes] = useState<FosterType[]>([]);
  const [residentAnimals, setResidentAnimals] = useState('');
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

  const updateResidence = (field: keyof Residence) => (value: string) =>
    setResidence((current) => ({ ...current, [field]: value }));

  const toggleFosterType = (type: FosterType) =>
    setFosterTypes((current) =>
      current.includes(type)
        ? current.filter((selected) => selected !== type)
        : [...current, type],
    );

  const createAccount = async () => {
    if (residence.homebase === '') return;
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
        residentAnimals: residentAnimals.trim(),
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

  const errorText = error && (
    <Text textStyle="sm" color="fg.error" role="alert">
      {error}
    </Text>
  );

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
          submitDisabled={
            [residence.address, residence.city, residence.zipcode].some(
              (value) => value.trim() === '',
            ) || residence.homebase === ''
          }
        >
          <Grid templateColumns="2fr 1fr" columnGap="4" rowGap="5">
            <Field.Root required>
              <Field.Label>
                Address
                <Field.RequiredIndicator />
              </Field.Label>
              <Input
                size="sm"
                autoComplete="street-address"
                value={residence.address}
                onChange={(event) =>
                  updateResidence('address')(event.target.value)
                }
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
                value={residence.city}
                onChange={(event) =>
                  updateResidence('city')(event.target.value)
                }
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
                value={residence.zipcode}
                onChange={(event) =>
                  updateResidence('zipcode')(event.target.value)
                }
              />
            </Field.Root>
            <GridItem>
              <HomebaseSelect
                value={residence.homebase}
                onChange={updateResidence('homebase')}
              />
            </GridItem>
          </Grid>
        </SignUpLayout>
      );

    case 'household':
      return (
        <SignUpLayout
          description="Enter information about your household"
          onBack={back}
          onSubmit={next}
          submitDisabled={
            fosterTypes.length === 0 || residentAnimals.trim() === ''
          }
        >
          <Stack gap="5">
            <Field.Root required>
              <Field.Label>
                Which animals would you like to foster?
                <Field.RequiredIndicator />
              </Field.Label>
              <Stack gap="2">
                {Object.values(FosterType).map((type) => (
                  <Checkbox.Root
                    key={type}
                    checked={fosterTypes.includes(type)}
                    onCheckedChange={() => toggleFosterType(type)}
                  >
                    <Checkbox.HiddenInput />
                    <Checkbox.Control />
                    <Checkbox.Label>{type}</Checkbox.Label>
                  </Checkbox.Root>
                ))}
              </Stack>
            </Field.Root>
            <Field.Root required>
              <Field.Label>
                Animals currently in your home
                <Field.RequiredIndicator />
              </Field.Label>
              <Textarea
                size="sm"
                placeholder="e.g. 1 dog, 2 cats, or none"
                value={residentAnimals}
                onChange={(event) => setResidentAnimals(event.target.value)}
              />
            </Field.Root>
          </Stack>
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
          <Field.Root invalid={error !== null}>
            <InputGroup
              startElement={<Mail size={16} strokeWidth={1.5} aria-hidden />}
            >
              <Input
                size="sm"
                type="email"
                autoComplete="email"
                placeholder="Email"
                aria-label="Email"
                value={info.email}
                onChange={(event) =>
                  setInfo({ ...info, email: event.target.value })
                }
              />
            </InputGroup>
          </Field.Root>
          {errorText}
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
