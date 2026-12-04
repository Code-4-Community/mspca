import { HStack, Input } from '@chakra-ui/react';
import { useEffect, useRef } from 'react';

export const CODE_LENGTH = 6;

interface CodeInputProps {
  /** The digits entered so far, e.g. "123". */
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  disabled?: boolean;
}

/**
 * Six one-digit boxes for a verification code, as in the hi-fi. Typing moves
 * to the next box, Backspace moves back, and pasting a code fills every box.
 * Digits are always filled in order, so there are never gaps.
 */
const CodeInput: React.FC<CodeInputProps> = ({
  value,
  onChange,
  invalid = false,
  disabled = false,
}) => {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  // The latest code, including a digit typed a moment ago that React hasn't
  // re-rendered with yet. Moving focus runs the next box's onFocus straight
  // away, so it has to see the new code, not the one from the last render.
  const latestValue = useRef(value);
  useEffect(() => {
    latestValue.current = value;
  }, [value]);

  const update = (next: string) => {
    latestValue.current = next;
    onChange(next);
  };

  const focusBox = (index: number) =>
    inputs.current[Math.min(Math.max(index, 0), CODE_LENGTH - 1)]?.focus();

  const handleChange = (
    index: number,
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const digit = event.target.value.replace(/\D/g, '').slice(-1);
    if (!digit) return;
    const current = latestValue.current;
    update(
      (current.slice(0, index) + digit + current.slice(index + 1)).slice(
        0,
        CODE_LENGTH,
      ),
    );
    focusBox(index + 1);
  };

  const handleKeyDown = (
    index: number,
    event: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key !== 'Backspace') return;
    event.preventDefault();
    const current = latestValue.current;
    if (current[index]) {
      update(current.slice(0, index) + current.slice(index + 1));
    } else if (index > 0) {
      update(current.slice(0, index - 1) + current.slice(index));
      focusBox(index - 1);
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, CODE_LENGTH);
    if (!pasted) return;
    update(pasted);
    focusBox(pasted.length);
  };

  // Keeps digits in order: clicking an empty box past the next free one
  // jumps back to the next free one. Selecting the box's digit means typing
  // replaces it.
  const handleFocus = (
    index: number,
    event: React.FocusEvent<HTMLInputElement>,
  ) => {
    if (index > latestValue.current.length) {
      focusBox(latestValue.current.length);
      return;
    }
    event.target.select();
  };

  return (
    <HStack gap="2" w="full">
      {Array.from({ length: CODE_LENGTH }, (_, index) => (
        <Input
          key={index}
          ref={(element) => {
            inputs.current[index] = element;
          }}
          value={value[index] ?? ''}
          onChange={(event) => handleChange(index, event)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          onFocus={(event) => handleFocus(index, event)}
          disabled={disabled}
          aria-invalid={invalid}
          aria-label={`Digit ${index + 1} of ${CODE_LENGTH}`}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          flex="1"
          minW="0"
          h="36px"
          px="0"
          textAlign="center"
          textStyle="body"
          fontWeight="semibold"
          bg="gray.100"
          borderColor="gray.200"
          borderRadius="sm"
          _invalid={{ borderColor: 'error.100' }}
        />
      ))}
    </HStack>
  );
};

export default CodeInput;
