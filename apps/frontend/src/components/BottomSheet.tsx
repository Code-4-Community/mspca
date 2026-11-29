import { useRef, useState } from 'react';
import { Box, Flex } from '@chakra-ui/react';

// How much of the parent's height the sheet covers at each snap point:
// collapsed (just the handle peeks up), half, and expanded.
const SNAP_POINTS = [0.12, 0.5, 0.92];
const MIN_SNAP = SNAP_POINTS[0];
const MAX_SNAP = SNAP_POINTS[SNAP_POINTS.length - 1];
// A drag shorter than this (in px) counts as a tap on the handle.
const TAP_THRESHOLD = 5;

const toPercent = (fraction: number) => `${fraction * 100}%`;

interface BottomSheetProps {
  children: React.ReactNode;
}

/**
 * A sheet pinned to the bottom of its (relatively positioned) parent, used on
 * mobile to show content over a full-screen map.
 *
 * Drag the handle to resize it; on release it snaps to the closest of three
 * heights (collapsed, half, expanded). Tapping the handle moves to the next
 * height, wrapping back to collapsed. The content scrolls inside the sheet.
 *
 * While dragging, the height is set on the element directly so React doesn't
 * re-render on every pointer move. On release those inline styles are cleared
 * and the snap height (set through Chakra props) animates into place.
 */
const BottomSheet: React.FC<BottomSheetProps> = ({ children }) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startY: number; offset: number } | null>(null);
  const [snapIndex, setSnapIndex] = useState(1);

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.style.cursor = 'grabbing';
    dragRef.current = { startY: e.clientY, offset: 0 };
    if (sheetRef.current) sheetRef.current.style.transition = 'none';
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    const sheet = sheetRef.current;
    if (!drag || !sheet) return;

    drag.offset = drag.startY - e.clientY;
    // Clamped so the sheet can't be dragged off the top or bottom.
    sheet.style.height = `clamp(${toPercent(MIN_SNAP)}, calc(${toPercent(
      SNAP_POINTS[snapIndex],
    )} + ${drag.offset}px), ${toPercent(MAX_SNAP)})`;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    const sheet = sheetRef.current;
    if (!drag) return;
    dragRef.current = null;
    e.currentTarget.style.cursor = '';

    const parentHeight = sheet?.parentElement?.clientHeight ?? 0;

    // Hand the height back to CSS, which animates to the new snap height.
    if (sheet) {
      sheet.style.height = '';
      sheet.style.transition = '';
    }

    if (Math.abs(drag.offset) < TAP_THRESHOLD || parentHeight === 0) {
      setSnapIndex((index) => (index + 1) % SNAP_POINTS.length);
      return;
    }

    const fraction = Math.min(
      MAX_SNAP,
      Math.max(MIN_SNAP, SNAP_POINTS[snapIndex] + drag.offset / parentHeight),
    );
    const closest = SNAP_POINTS.reduce(
      (best, point, index) =>
        Math.abs(point - fraction) < Math.abs(SNAP_POINTS[best] - fraction)
          ? index
          : best,
      0,
    );
    setSnapIndex(closest);
  };

  return (
    <Flex
      ref={sheetRef}
      position="absolute"
      left="0"
      right="0"
      bottom="0"
      zIndex="1100"
      direction="column"
      bg="bg.subtle"
      borderTopRadius="3xl"
      boxShadow="card"
      h={toPercent(SNAP_POINTS[snapIndex])}
      transition="height 0.25s ease"
    >
      <Flex
        as="button"
        aria-label="Resize animal list"
        justify="center"
        py="3"
        flex="none"
        cursor="grab"
        touchAction="none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <Box w="24" h="1.5" bg="gray.300" borderRadius="full" />
      </Flex>
      <Box flex="1" minH="0" overflowY="auto" px="4" pb="4">
        {children}
      </Box>
    </Flex>
  );
};

export default BottomSheet;
