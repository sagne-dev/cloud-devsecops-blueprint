import { file, repository } from '../content/links.ts';

const links = [
  ['Source code', repository],
  ['Limitations', file('docs/limitations.md')],
  ['Test results', file('docs/testing-strategy.md')],
  ['MIT license', file('LICENSE')],
] as const;

export function Footer() {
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
    </footer>
  );
}
