import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { total } from '../src/content/costs.ts';
import { decisions } from '../src/content/decisions.ts';
import { gates } from '../src/content/gates.ts';
import { repository } from '../src/content/links.ts';
import { render } from '../src/entry-server.tsx';

const project = new URL('../../', import.meta.url);
const read = (path: string): string => readFileSync(new URL(path, project), 'utf8');
const page = render();
const links = [...page.matchAll(/href="([^"]+)"/g)].map((match) => match[1] ?? '');

describe('page content', () => {
  it('links only to files that exist in the repository', () => {
    const paths = links
      .filter((href) => /\/(blob|tree)\/main\//.test(href))
      .map((href) => href.replace(/^.*\/(blob|tree)\/main\//, ''));
    expect(paths.length).toBeGreaterThan(20);
    expect(paths.filter((path) => !existsSync(new URL(path, project)))).toEqual([]);
  });

  it('links only to sections that exist on the page', () => {
    const targets = links.filter((href) => href.startsWith('#')).map((href) => href.slice(1));
    expect(targets).not.toHaveLength(0);
    expect(targets.filter((id) => !page.includes(`id="${id}"`))).toEqual([]);
  });

  it('lists every architecture decision', () => {
    const files = readdirSync(new URL('docs/adr/', project)).map((name) => `docs/adr/${name}`);
    expect(decisions.map((decision) => decision.path)).toEqual(files.sort());
  });

  it('adds up to the totals in the cost documentation', () => {
    const rows = [
      ...read('docs/cost-management.md').matchAll(
        /^\| [^|*]+ \| [^|]+ \| (\$[\d.]+|none)[^|]*\| (\$[\d.]+)[^|]*\| [^|]+ \|$/gm,
      ),
    ];
    const add = (column: 1 | 2): number =>
      rows.reduce((sum, row) => sum + (Number(row[column]?.slice(1)) || 0), 0);
    expect(rows).toHaveLength(7);
    expect(total('staging')).toBeCloseTo(add(1));
    expect(total('production')).toBeCloseTo(add(2));
  });

  it('says that the cloud gates have never opened', () => {
    const closed = gates.filter((gate) => !gate.opened).map((gate) => gate.name);
    expect(closed).toEqual(['Staging', 'Production']);
    expect(page.match(/This gate has never opened/g)).toHaveLength(2);
    expect(page).toContain('It has never been created.');
  });

  it('has one main heading, and a description for every photo', () => {
    expect(page.match(/<h1/g)).toHaveLength(1);
    const images = page.match(/<img[^>]*>/g) ?? [];
    expect(images).toHaveLength(6);
    for (const image of images) expect(image).toMatch(/alt="[^"]{20,}"/);
  });

  it('offers the commands from the setup guide', () => {
    const guide = read('docs/setup.md');
    const commands = /Commands to run the project"[^>]*><code>([^<]*)/.exec(page)?.[1] ?? '';
    expect(commands).toContain(repository);
    for (const command of commands.split('\n')) expect(guide).toContain(command);
  });
});
