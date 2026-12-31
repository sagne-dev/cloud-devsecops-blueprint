import { file, repository } from '../content/links.ts';
import { photos } from '../content/photos.ts';

const links = [
  ['Source code', repository],
  ['Limitations', file('docs/limitations.md')],
  ['Test results', file('docs/testing-strategy.md')],
  ['MIT license', file('LICENSE')],
] as const;

export function Footer() {
  const wolfgang = Object.values(photos).filter((photo) => photo.credit.name === 'Wolfgang Weiser');
  return (
    <footer className="footer">
      <p className="footer-name">Cloud DevSecOps Blueprint</p>
      <ul>
        {links.map(([label, href]) => (
          <li key={href}>
            <a href={href}>{label}</a>
          </li>
        ))}
      </ul>
      <p className="credits">
        Photos from Unsplash. Locks by Wolfgang Weiser (
        {wolfgang.map((photo, index) => (
          <span key={photo.credit.href}>
            {index > 0 && ', '}
            <a href={photo.credit.href} aria-label={`Photo ${index + 1} by Wolfgang Weiser`}>
              {index + 1}
            </a>
          </span>
        ))}
        ), the ship under way by <a href={photos.underway.credit.href}>John Cameron</a>. This page
        sets no cookies and tracks nobody.
      </p>
    </footer>
  );
}
