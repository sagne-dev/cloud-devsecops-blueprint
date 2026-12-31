// Puts the finished page into index.html, so it can be read before (or without) JavaScript.
import { readFile, rm, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const { render } = await import(new URL('.ssr/entry-server.js', root).href);

const page = new URL('dist/index.html', root);
const html = await readFile(page, 'utf8');
if (!html.includes('<!--app-->')) throw new Error('index.html has no place for the page');

await writeFile(
  page,
  html.replace('<!--app-->', () => render()),
);
await rm(new URL('.ssr/', root), { recursive: true });
