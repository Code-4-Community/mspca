import { useEffect } from 'react';
import { Box, useBreakpointValue } from '@chakra-ui/react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

import { Homebase } from '../types';
import { HOMEBASE_POSITIONS } from '@utils/animals';
import pin from '../assets/map-pin.svg';
import selectedPin from '../assets/map-pin-selected.svg';

const PIN_SIZES = {
  mobile: [26, 36],
  desktop: [40, 56],
} satisfies Record<string, L.PointTuple>;
const MIN_ZOOM = 6;
const MAX_BOUNDS: L.LatLngBoundsExpression = [
  [40.5, -74.5],
  [47.5, -66.8],
];
const SINGLE_PIN_ZOOM = 10;

const makePinIcon = (iconUrl: string, [width, height]: L.PointTuple): L.Icon =>
  L.icon({
    iconUrl,
    iconSize: [width, height],
    iconAnchor: [width / 2, height],
  });

const PIN_ICONS = {
  mobile: {
    default: makePinIcon(pin, PIN_SIZES.mobile),
    selected: makePinIcon(selectedPin, PIN_SIZES.mobile),
  },
  desktop: {
    default: makePinIcon(pin, PIN_SIZES.desktop),
    selected: makePinIcon(selectedPin, PIN_SIZES.desktop),
  },
};

/**
 * Turns the map's scroll-wheel zoom on or off. Used on mobile so scrolling the
 * bottom sheet over the map doesn't zoom it.
 */
const ScrollZoomGuard: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const map = useMap();

  useEffect(() => {
    if (enabled) {
      map.scrollWheelZoom.enable();
    } else {
      map.scrollWheelZoom.disable();
    }
  }, [map, enabled]);

  return null;
};

interface HomebaseMapProps {
  homebases?: Homebase[];
  selected?: Homebase[];
  onToggle?: (homebase: Homebase) => void;
  scrollWheelZoom?: boolean;
}

/**
 * A map of New England with a pin on each homebase in `homebases` (all of
 * them by default), with the tip of each pin on its homebase. Homebases in
 * `selected` get the filled (highlighted) pin, the rest the outlined one. Pins
 * are 26x36px on mobile and 40x56px from the `lg` breakpoint up. Clicking a
 * pin calls `onToggle`. With one homebase the map centres on it at a closer
 * zoom; otherwise it fits all the pins. Zooming out and panning are limited to New
 * England. Set `scrollWheelZoom` to false to stop the scroll wheel zooming it.
 */
const HomebaseMap: React.FC<HomebaseMapProps> = ({
  homebases = Object.values(Homebase),
  selected = [],
  onToggle,
  scrollWheelZoom = true,
}) => {
  const isDesktop = useBreakpointValue(
    { base: false, lg: true },
    { ssr: false },
  );
  const icons = isDesktop ? PIN_ICONS.desktop : PIN_ICONS.mobile;
  const selectedSet = new Set(selected);
  const positions = homebases.map((homebase) => HOMEBASE_POSITIONS[homebase]);
  const placement =
    positions.length === 1
      ? { center: positions[0], zoom: SINGLE_PIN_ZOOM }
      : {
          bounds: positions,
          boundsOptions: { padding: [40, 40] as L.PointTuple },
        };

  return (
    <Box
      h="full"
      w="full"
      borderRadius="3xl"
      overflow="hidden"
      boxShadow="card"
    >
      <MapContainer
        {...placement}
        minZoom={MIN_ZOOM}
        maxBounds={MAX_BOUNDS}
        maxBoundsViscosity={1}
        style={{ height: '100%', width: '100%' }}
      >
        <ScrollZoomGuard enabled={scrollWheelZoom} />
        {/* TODO: OpenStreetMap's tile servers are only for light use. Switch to a
            production tile provider (e.g. Mapbox) before launch. */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {homebases.map((homebase) => (
          <Marker
            key={homebase}
            position={HOMEBASE_POSITIONS[homebase]}
            icon={selectedSet.has(homebase) ? icons.selected : icons.default}
            alt={homebase}
            eventHandlers={
              onToggle ? { click: () => onToggle(homebase) } : undefined
            }
          />
        ))}
      </MapContainer>
    </Box>
  );
};

export default HomebaseMap;
