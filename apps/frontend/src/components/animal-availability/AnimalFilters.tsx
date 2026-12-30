import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Flex,
  Icon,
  IconButton,
  Popover,
  Portal,
  Text,
} from '@chakra-ui/react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ListFilter,
  X,
} from 'lucide-react';

import {
  EMPTY_FILTERS,
  HOMEBASE_LABELS,
  RESTRICTIONS,
  type AnimalFilterState,
} from '@utils/animals';
import { FosterType, Homebase, type Restriction } from '../../types';

type CategoryKey = keyof AnimalFilterState;

interface AnimalFiltersProps {
  value: AnimalFilterState;
  onChange: (filters: AnimalFilterState) => void;
}

interface FilterOption {
  label: string;
  displayLabel?: string;
  color: string;
}

interface FilterSectionProps {
  title: string;
  options: readonly FilterOption[];
  selected: string[];
  onToggle: (option: string) => void;
}

/**
 * One collapsible group of checkboxes inside the filters popover (e.g. "Animal
 * Type"). Clicking the title expands or collapses its options; ticking one
 * calls `onToggle` with that option's label. Each option's checkbox is filled
 * with its own `color` when checked.
 */
const FilterSection: React.FC<FilterSectionProps> = ({
  title,
  options,
  selected,
  onToggle,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <Flex alignSelf="stretch" direction="column" gap="4">
      <Flex alignSelf="stretch" direction="column" gap="2">
        <Flex
          as="button"
          alignSelf="stretch"
          justify="space-between"
          align="center"
          cursor="pointer"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <Text color="neutrals.black" textStyle="h7">
            {title}
          </Text>
          <Icon
            asChild
            boxSize="6"
            color="neutrals.black"
            transform={open ? 'rotate(-180deg)' : undefined}
          >
            <ChevronDown strokeWidth={2} aria-hidden />
          </Icon>
        </Flex>
        <Box
          alignSelf="stretch"
          h="0.5"
          bg="neutrals.black"
          borderRadius="full"
        />
      </Flex>
      {open && (
        <Flex alignSelf="stretch" px="4" direction="column" gap="4">
          {options.map((option) => {
            const checked = selected.includes(option.label);
            return (
              <Checkbox.Root
                key={option.label}
                checked={checked}
                onCheckedChange={() => onToggle(option.label)}
                alignSelf="stretch"
                justifyContent="flex-start"
                alignItems="center"
                gap="2"
              >
                <Checkbox.HiddenInput />
                <Checkbox.Control
                  boxSize="4"
                  minW="4"
                  borderRadius="xs"
                  borderWidth="0"
                  bg={checked ? option.color : 'transparent'}
                  outline={checked ? 'none' : '1px solid'}
                  outlineColor="border"
                  color="neutral.contrast"
                >
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <Checkbox.Label
                  color="neutrals.black"
                  textStyle="body-small"
                  fontWeight="medium"
                  whiteSpace="nowrap"
                >
                  {option.displayLabel ?? option.label}
                </Checkbox.Label>
              </Checkbox.Root>
            );
          })}
        </Flex>
      )}
    </Flex>
  );
};

/** Small grey action button used for "Cancel" and "Apply" in the popover footer. */
const PanelButton: React.FC<{
  onClick: () => void;
  children: React.ReactNode;
}> = ({ onClick, children }) => (
  <Button
    h="10"
    minW="10"
    px="4"
    py="0.5"
    bg="neutral.subtle"
    color="neutral.fg"
    borderRadius="sm"
    overflow="hidden"
    textStyle="body-small"
    fontWeight="semibold"
    _hover={{ bg: 'neutral.muted' }}
    onClick={onClick}
  >
    {children}
  </Button>
);

const CHIP_SCROLL_STEP = 200;

/**
 * Round arrow button beside the filter chips that scrolls them left
 * (`direction` -1) or right (1), used when the chips overflow their row.
 */
const ChipScrollButton: React.FC<{
  direction: 1 | -1;
  disabled: boolean;
  onClick: () => void;
}> = ({ direction, disabled, onClick }) => (
  <IconButton
    aria-label={
      direction === 1 ? 'Scroll filters right' : 'Scroll filters left'
    }
    flex="none"
    boxSize="8"
    minW="8"
    p="1"
    borderRadius="full"
    bg="gray.200"
    color="neutrals.black"
    disabled={disabled}
    onClick={onClick}
  >
    <Icon asChild boxSize="6">
      {direction === 1 ? <ChevronRight /> : <ChevronLeft />}
    </Icon>
  </IconButton>
);

/**
 * The filter bar above the animal grid.
 *
 * A filter button opens a popover with collapsible sections for Animal Type,
 * Restrictions and Location. Selections are held as a draft while the popover
 * is open and only filter the grid once Apply is pressed (`onChange` is called
 * with the new `AnimalFilterState`). Next to the button, "Clear Filters" resets
 * everything, and each selected animal type, restriction and location is shown
 * as a chip that removes itself when clicked. When the chips don't fit, arrow
 * buttons on either side scroll them. On mobile the buttons are smaller and the
 * chips move to their own row below them, so at least two fit before scrolling.
 */
const AnimalFilters: React.FC<AnimalFiltersProps> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const chipStripRef = useRef<HTMLDivElement>(null);
  const chipRowRef = useRef<HTMLDivElement>(null);
  const [canScroll, setCanScroll] = useState({ left: false, right: false });
  // Edits are held in a draft until Apply is pressed.
  const [draft, setDraft] = useState<AnimalFilterState>(value);

  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) setDraft(value);
    setOpen(isOpen);
  };

  const toggleDraft = (key: CategoryKey, option: string) =>
    setDraft((prev) => {
      const selected: string[] = prev[key];
      return {
        ...prev,
        [key]: selected.includes(option)
          ? selected.filter((o) => o !== option)
          : [...selected, option],
      };
    });

  // While the panel is open the chips mirror the draft selection, so they show
  // up immediately as options are ticked. Apply is what filters the grid.
  const shown = open ? draft : value;

  const removeChip = (key: CategoryKey, option: string) => {
    if (open) toggleDraft(key, option);
    else onChange({ ...value, [key]: value[key].filter((o) => o !== option) });
  };

  /** One chip per selected option, coloured by its restriction tag if it has one. */
  const chips = (Object.keys(shown) as CategoryKey[]).flatMap((key) =>
    shown[key].map((label) => ({
      key,
      label,
      color:
        key === 'restrictions'
          ? RESTRICTIONS[label as Restriction].color
          : 'neutrals.black',
    })),
  );

  /** Works out whether the chip strip can scroll further left or right. */
  const updateCanScroll = useCallback(() => {
    const strip = chipStripRef.current;
    if (!strip) return;
    setCanScroll({
      left: strip.scrollLeft > 0,
      right: strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 1,
    });
  }, []);

  /** Re-checks the scroll arrows whenever the strip or the chips change size. */
  useEffect(() => {
    const strip = chipStripRef.current;
    const row = chipRowRef.current;
    if (!strip || !row) return;
    const observer = new ResizeObserver(updateCanScroll);
    observer.observe(strip);
    observer.observe(row);
    return () => observer.disconnect();
  }, [updateCanScroll]);

  /** Smoothly scrolls the chip strip one step left (-1) or right (1). */
  const scrollChips = (direction: 1 | -1) =>
    chipStripRef.current?.scrollBy({
      left: direction * CHIP_SCROLL_STEP,
      behavior: 'smooth',
    });

  const overflowing = canScroll.left || canScroll.right;

  return (
    <Flex
      direction={{ base: 'column', md: 'row' }}
      align={{ base: 'stretch', md: 'center' }}
      gap="3"
    >
      <Flex align="center" gap="2" flex="none">
        <Popover.Root
          open={open}
          onOpenChange={(e) => handleOpenChange(e.open)}
          positioning={{ placement: 'bottom-start' }}
        >
          <Popover.Trigger asChild>
            <Button
              aria-label="Filters"
              w={{ base: '44px', md: '60px' }}
              h={{ base: '9', md: '11' }}
              px={{ base: '3.5', md: '5' }}
              bg={{ base: 'neutrals.black', md: 'blue.blue3' }}
              borderRadius="12px"
            >
              <Icon
                asChild
                boxSize={{ base: '4', md: '5' }}
                color="neutral.contrast"
              >
                <ListFilter strokeWidth={1.5} aria-hidden />
              </Icon>
            </Button>
          </Popover.Trigger>
          <Portal>
            <Popover.Positioner>
              <Popover.Content
                w="80"
                h="96"
                bg="bg.panel"
                borderRadius="2xl"
                boxShadow="card"
              >
                <Flex w="80" flex="1" minH="0" direction="column">
                  <Flex
                    alignSelf="stretch"
                    h="16"
                    px="6"
                    pt="6"
                    pb="4"
                    justify="space-between"
                    align="center"
                  >
                    <Text
                      flex="1"
                      color="text.fg"
                      textStyle="h7"
                      fontWeight="bold"
                    >
                      Filters
                    </Text>
                  </Flex>
                  <Flex
                    alignSelf="stretch"
                    flex="1"
                    minH="0"
                    px="6"
                    py="2"
                    direction="column"
                    gap="2.5"
                    overflowY="auto"
                  >
                    <FilterSection
                      title="Animal Type"
                      options={Object.values(FosterType).map((label) => ({
                        label,
                        color: 'neutral.solid',
                      }))}
                      selected={draft.types}
                      onToggle={(o) => toggleDraft('types', o)}
                    />
                    <FilterSection
                      title="Restrictions"
                      options={Object.values(RESTRICTIONS)}
                      selected={draft.restrictions}
                      onToggle={(o) => toggleDraft('restrictions', o)}
                    />
                    <FilterSection
                      title="Location"
                      options={Object.values(Homebase).map((label) => ({
                        label,
                        displayLabel: HOMEBASE_LABELS[label],
                        color: 'neutral.solid',
                      }))}
                      selected={draft.locations}
                      onToggle={(o) => toggleDraft('locations', o)}
                    />
                  </Flex>
                  <Flex
                    alignSelf="stretch"
                    h="16"
                    px="6"
                    pt="2"
                    pb="4"
                    justify="flex-end"
                    align="center"
                    gap="4"
                  >
                    <PanelButton onClick={() => handleOpenChange(false)}>
                      Cancel
                    </PanelButton>
                    <PanelButton
                      onClick={() => {
                        onChange(draft);
                        setOpen(false);
                      }}
                    >
                      Apply
                    </PanelButton>
                  </Flex>
                </Flex>
              </Popover.Content>
            </Popover.Positioner>
          </Portal>
        </Popover.Root>
        <Button
          variant="outline"
          h={{ base: '9', md: '11' }}
          minW={{ base: '9', md: '11' }}
          px={{ base: '3.5', md: '5' }}
          border="none"
          borderRadius="12px"
          outline="1px solid"
          outlineColor="neutral.muted"
          outlineOffset="-1px"
          color="neutral.fg"
          textStyle={{ base: 'body-small', md: 'body' }}
          fontWeight="semibold"
          onClick={() => {
            setDraft(EMPTY_FILTERS);
            onChange(EMPTY_FILTERS);
          }}
        >
          Clear Filters
        </Button>
      </Flex>
      <Flex
        display={chips.length === 0 ? 'none' : 'flex'}
        align="center"
        gap="2"
        flex="1"
        minW="0"
      >
        {overflowing && (
          <ChipScrollButton
            direction={-1}
            disabled={!canScroll.left}
            onClick={() => scrollChips(-1)}
          />
        )}
        <Box
          ref={chipStripRef}
          flex="1"
          minW="0"
          overflowX="auto"
          css={{ scrollbarWidth: 'none' }}
          onScroll={updateCanScroll}
        >
          <Flex ref={chipRowRef} align="center" gap="2" w="max-content">
            {chips.map((chip) => (
              <Button
                key={`${chip.key}-${chip.label}`}
                flex="none"
                whiteSpace="nowrap"
                h="auto"
                px={{ base: '3', md: '4' }}
                py={{ base: '2', md: '2.5' }}
                gap={{ base: '1.5', md: '2.5' }}
                bg={chip.color}
                color="white"
                borderRadius="12px"
                textStyle={{ base: 'body-small', md: 'body' }}
                fontWeight="semibold"
                onClick={() => removeChip(chip.key, chip.label)}
                aria-label={`Remove ${chip.label} filter`}
              >
                <Icon asChild boxSize="3" color="neutral.contrast">
                  <X strokeWidth={2} aria-hidden />
                </Icon>
                {chip.label}
              </Button>
            ))}
          </Flex>
        </Box>
        {overflowing && (
          <ChipScrollButton
            direction={1}
            disabled={!canScroll.right}
            onClick={() => scrollChips(1)}
          />
        )}
      </Flex>
    </Flex>
  );
};

export default AnimalFilters;
