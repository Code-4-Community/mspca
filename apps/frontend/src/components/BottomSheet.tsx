import { useRef, useState } from 'react';
import { Box, Flex } from '@chakra-ui/react';

const SNAP_POINTS = [12, 50, 92];
const MIN_SNAP = SNAP_POINTS[0];
const MAX_SNAP = SNAP_POINTS[SNAP_POINTS.length - 1];

interface BottomSheetProps {
  children: React.ReactNode;
}

/**
 * A sheet pinned to the bottom of its (relatively positioned) parent, used on
 * mobile to show content over a full-screen map. The content scrolls inside it.
 *
 * Dragging the handle resizes it, and on release it snaps to the closest of
 * three heights: collapsed (12% of the parent, just the handle), half (50%)
 * and expanded (92%). It can't be dragged outside that range.
 *
 * While dragging, the height is set on the element directly so React doesn't
 * re-render on every pointer move. On release those inline styles are cleared,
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
    sheet.style.height = `clamp(${MIN_SNAP}%, calc(${SNAP_POINTS[snapIndex]}% + ${drag.offset}px), ${MAX_SNAP}%)`;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    const sheet = sheetRef.current;
    if (!drag || !sheet) return;
    dragRef.current = null;
    e.currentTarget.style.cursor = '';

    const parentHeight = sheet.parentElement?.clientHeight ?? 0;
    sheet.style.height = '';
    sheet.style.transition = '';
    if (parentHeight === 0) return;

    const percent = Math.min(
      MAX_SNAP,
      Math.max(
        MIN_SNAP,
        SNAP_POINTS[snapIndex] + (drag.offset / parentHeight) * 100,
      ),
    );
    const closest = SNAP_POINTS.reduce(
      (best, point, index) =>
        Math.abs(point - percent) < Math.abs(SNAP_POINTS[best] - percent)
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
      h={`${SNAP_POINTS[snapIndex]}%`}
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
