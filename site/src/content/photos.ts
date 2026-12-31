interface Photo {
  alt: string;
  width: number;
  height: number;
  sources: Readonly<Record<900 | 1600 | 2400, string>>;
  /** A blurred 48-pixel version inside the page itself, shown until the photo arrives. */
  preview: string;
  credit: { name: string; href: string };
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

function photo(
  name: string,
  id: string,
  by: string,
  alt: string,
  width: number,
  height: number,
): Photo {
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
    credit: { name: by, href: `https://unsplash.com/photos/${id}` },
  };
}

const wolfgang = 'Wolfgang Weiser';

export const photos = {
  gateRaised: photo(
    'gate-raised',
    'OYJai-wgyZM',
    wolfgang,
    'A tugboat leaves a canal lock below a raised steel gate between two red towers',
    2400,
    1350,
  ),
  chamber: photo(
    'chamber',
    'b4yYxgSe_kw',
    wolfgang,
    'A long barge and a passenger boat wait inside a concrete lock chamber',
    2400,
    1600,
  ),
  wall: photo(
    'wall',
    'jj0ZG04tfZ8',
    wolfgang,
    'A black tanker lies behind the thick concrete wall of a lock',
    2400,
    1350,
  ),
  stillWater: photo(
    'still-water',
    'HO2IE8QuS-E',
    wolfgang,
    'Closed lock gates and their towers, mirrored in still, dark water',
    2400,
    1350,
  ),
  ice: photo(
    'ice',
    'u5DFzdodROc',
    wolfgang,
    'Broken ice covers the water in front of closed lock gates',
    2400,
    1600,
  ),
  underway: photo(
    'underway',
    'alHtJGJMV6Q',
    'John Cameron',
    'A cargo ship leaves the lock behind and heads up a wide canal',
    2400,
    1800,
  ),
} as const;

export type { Photo };
