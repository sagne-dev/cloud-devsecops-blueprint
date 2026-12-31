import type { Photo } from '../content/photos.ts';

interface PictureProps {
  photo: Photo;
  className: string;
  /** Only for the photo at the top of the page. */
  eager?: boolean;
  sizes?: string;
}

export function Picture({ photo, className, eager = false, sizes = '100vw' }: PictureProps) {
  const sources = Object.entries(photo.sources);
  return (
    <img
      className={className}
      src={photo.sources[1600]}
      srcSet={sources.map(([width, url]) => `${url} ${width}w`).join(', ')}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt={photo.alt}
      style={{ backgroundImage: `url(${photo.preview})` }}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding="async"
    />
  );
}
