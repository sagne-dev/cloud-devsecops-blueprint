import { expect, test } from 'vitest';
import { photos } from '../src/content/photos.ts';

test.each(Object.entries(photos))('photo %s has a small preview inside the page', (_, photo) => {
  expect(photo.preview).toMatch(/^data:image\/webp;base64,/);
  expect(photo.preview.length).toBeLessThan(1000);
});
