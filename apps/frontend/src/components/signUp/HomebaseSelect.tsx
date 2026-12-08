import SelectField from '@components/signUp/SelectField';
import { Homebase } from '../../types';

interface HomebaseSelectProps {
  value: Homebase | '';
  onChange: (value: Homebase) => void;
}

const HOMEBASE_OPTIONS = Object.values(Homebase).map((homebase) => ({
  value: homebase,
  label: homebase,
}));

/** A required Homebase dropdown for the create-account forms. */
const HomebaseSelect: React.FC<HomebaseSelectProps> = ({ value, onChange }) => (
  <SelectField
    label="Homebase"
    value={value}
    onChange={onChange}
    options={HOMEBASE_OPTIONS}
  />
);

export default HomebaseSelect;
