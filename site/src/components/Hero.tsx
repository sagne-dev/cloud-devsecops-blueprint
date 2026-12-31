import { photos } from '../content/photos.ts';
import { repository } from '../content/links.ts';
import { Picture } from './Picture.tsx';

const sections = [
  ['The gates', '#gates'],
  ['Security', '#security'],
  ['The cloud', '#cloud'],
  ['Cost', '#cost'],
  ['Run it', '#run'],
] as const;

export function Hero() {
  return (
    <header className="hero" id="top">
      <nav className="nav" aria-label="Page">
        <a className="nav-name" href="#top">
          Cloud DevSecOps Blueprint
        </a>
        <ul className="nav-links">
          {sections.map(([label, href]) => (
            <li key={href}>
              <a href={href}>{label}</a>
            </li>
          ))}
        </ul>
        <a className="nav-code" href={repository}>
          GitHub
        </a>
      </nav>
      <div className="hero-copy">
        <h1>
          Nothing ships until <br className="wide-only" />
          every gate opens.
        </h1>
        <div className="hero-aside">
          <p>
            An open-source blueprint that takes a small API from a pull request to AWS. Ten gates
            stand in the way, and any of them can say no.
          </p>
          <div className="hero-actions">
            <a className="button button-light" href="#gates">
              Follow a change
            </a>
            <a className="button button-line" href={repository}>
              Read the code
            </a>
          </div>
        </div>
      </div>
      <Picture photo={photos.gateRaised} className="hero-photo" eager />
    </header>
  );
}
