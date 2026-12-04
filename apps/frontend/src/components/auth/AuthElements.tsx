import {
  Button,
  type ButtonProps,
  Heading,
  Input,
  InputGroup,
  type InputProps,
  Link,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';

/** The title and subtitle at the top of every auth card. */
export const AuthHeader: React.FC<{ title: string; description: string }> = ({
  title,
  description,
}) => (
  <Stack gap="0">
    <Heading as="h1" textStyle="h3" fontWeight="bold">
      {title}
    </Heading>
    <Text textStyle="body" color="neutrals.black85">
      {description}
    </Text>
  </Stack>
);

interface AuthInputProps extends InputProps {
  icon?: React.ReactNode;
  endElement?: React.ReactNode;
}

/** The grey hi-fi text input with an optional icon on either side. */
export const AuthInput: React.FC<AuthInputProps> = ({
  icon,
  endElement,
  ...props
}) => (
  <InputGroup
    startElement={icon}
    startElementProps={{ color: 'gray.800', opacity: 0.7 }}
    endElement={endElement}
    endElementProps={{ color: 'gray.800' }}
  >
    <Input
      h="36px"
      bg="gray.100"
      borderColor="gray.200"
      borderRadius="sm" // 4px
      textStyle="body-small"
      color="black"
      _placeholder={{ color: 'gray.500' }}
      // Our explicit borderColor overrides Chakra's built-in invalid style,
      // so the red border has to be set here too.
      _invalid={{ borderColor: 'error.100' }}
      {...props}
    />
  </InputGroup>
);

/** Red error text shown above the inputs, as in the hi-fi error states. */
export const AuthErrorText: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <Text role="alert" textStyle="xs" fontWeight="medium" color="fg.error">
    {children}
  </Text>
);

const baseButton: ButtonProps = {
  w: 'full',
  h: '44px',
  borderRadius: 'xl', // 12px
  textStyle: 'body',
  fontWeight: 'semibold',
};

export const PrimaryButton: React.FC<ButtonProps> = (props) => (
  <Button
    {...baseButton}
    bg="blue.blue3"
    color="gray.0"
    _hover={{ opacity: 0.9 }}
    {...props}
  />
);

export const SecondaryButton: React.FC<ButtonProps> = (props) => (
  <Button
    {...baseButton}
    variant="outline"
    bg="transparent"
    borderColor="gray.200"
    color="gray.800"
    {...props}
  />
);

/** Small dark text link, e.g. "Forgot password" and "Resend code". */
export const AuthLink: React.FC<{ to: string; children: React.ReactNode }> = ({
  to,
  children,
}) => (
  // The global `a` style is blue and underlined; the hi-fi links are neither.
  <Link
    asChild
    textStyle="xs"
    fontWeight="medium"
    color="neutrals.black"
    textDecoration="none"
    _hover={{ textDecoration: 'underline' }}
  >
    <RouterLink to={to}>{children}</RouterLink>
  </Link>
);

/** Small dark text button, e.g. "Resend code". */
export const TextButton: React.FC<ButtonProps> = (props) => (
  <Button
    type="button"
    variant="plain"
    h="auto"
    p="0"
    textStyle="xs"
    fontWeight="medium"
    color="neutrals.black"
    _hover={{ textDecoration: 'underline' }}
    {...props}
  />
);
