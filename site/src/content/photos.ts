interface Photo {
  alt: string;
  width: number;
  height: number;
  sources: Readonly<Record<900 | 1600 | 2400, string>>;
  /** A blurred 48-pixel version inside the page itself, shown until the photo arrives. */
  preview: string;
}

const files = import.meta.glob<string>('../assets/photos/*.avif', {
  eager: true,
  import: 'default',
  query: '?url',
});

const previews = import.meta.glob<string>('../assets/photos/*-preview.webp', {
  eager: true,
  import: 'default',
  query: '?inline',
});

function photo(name: string, alt: string, width: number, height: number): Photo {
  const source = (size: number): string => {
    const url = files[`../assets/photos/${name}-${size}.avif`];
    if (!url) throw new Error(`Missing photo ${name}-${size}`);
    return url;
  };
  const preview = previews[`../assets/photos/${name}-preview.webp`];
  if (!preview) throw new Error(`Missing preview of photo ${name}`);
  return {
    alt,
    width,
    height,
    sources: { 900: source(900), 1600: source(1600), 2400: source(2400) },
    preview,
  };
}

export const photos = {
  gateRaised: photo(
    'gate-raised',
    'A tugboat leaves a canal lock below a raised steel gate between two red towers',
    2400,
    1350,
  ),
  chamber: photo(
    'chamber',
    'A long barge and a passenger boat wait inside a concrete lock chamber',
    2400,
    1600,
  ),
  wall: photo('wall', 'A black tanker lies behind the thick concrete wall of a lock', 2400, 1350),
  stillWater: photo(
    'still-water',
    'Closed lock gates and their towers, mirrored in still, dark water',
    2400,
    1350,
  ),
  ice: photo('ice', 'Broken ice covers the water in front of closed lock gates', 2400, 1600),
  underway: photo(
    'underway',
    'A cargo ship leaves the lock behind and heads up a wide canal',
    2400,
    1800,
  ),
} as const;

export type { Photo };
