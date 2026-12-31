import { useState } from 'react';
import { file, repository } from '../content/links.ts';
import { photos } from '../content/photos.ts';
import { ArrowLink } from './Link.tsx';
import { Picture } from './Picture.tsx';

const commands = [
  `git clone ${repository}.git C:\\dev\\cloud-devsecops`,
  'cd C:\\dev\\cloud-devsecops',
  'docker compose --profile app up --detach --build --wait',
  'Invoke-RestMethod http://localhost:3001/ready',
].join('\n');

export function RunIt() {
  return (
    <section className="run" id="run" aria-labelledby="run-title">
      <Picture photo={photos.underway} className="run-photo" />
      <div className="run-panel">
        <div>
          <h2 id="run-title">Your turn at the wheel</h2>
          <p>
            The API and its database run on your own computer, for free and without an AWS account.
            You need Git and Docker Desktop. The commands are for PowerShell.
          </p>
        </div>
        <div>
          <pre tabIndex={0} aria-label="Commands to run the project">
            <code>{commands}</code>
          </pre>
          <div className="run-actions">
            <CopyButton text={commands} />
            <ArrowLink href={file('docs/setup.md')}>Read the setup guide</ArrowLink>
          </div>
        </div>
      </div>
    </section>
  );
}

function CopyButton({ text }: { text: string }) {
  const [label, setLabel] = useState('Copy the commands');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setLabel('Copied');
    } catch {
      setLabel('Copying failed. Select the text instead');
    }
    setTimeout(() => {
      setLabel('Copy the commands');
    }, 2500);
  };
  return (
    <button
      type="button"
      className="button button-solid"
      onClick={() => void copy()}
      aria-live="polite"
    >
      {label}
    </button>
  );
}
