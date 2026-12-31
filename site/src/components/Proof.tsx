import { blockedChecks } from '../content/blocked-pull-request.ts';
import { evidence } from '../content/links.ts';
import { CheckIcon, CrossIcon } from './Icons.tsx';
import { ArrowLink } from './Link.tsx';

export function Proof() {
  return (
    <section className="proof" aria-labelledby="proof-title">
      <div className="proof-copy">
        <h2 id="proof-title">We sent a broken change to see what would happen</h2>
        <p>
          Pull request 2 contains one test that fails on purpose. Six checks passed. One did not,
          and that was enough: GitHub locked the merge button, even for the owner of the repository.
        </p>
        <p>
          A direct push to the main branch was refused too. Each scanner was also given something
          bad, to be sure that it can fail.
        </p>
        <ArrowLink href={evidence.blockedPullRequest}>Open the blocked pull request</ArrowLink>
      </div>
      <figure className="verdict">
        <ul>
          {blockedChecks.map((check) => (
            <li
              key={check.name}
              className={check.result === 'Failed' ? 'verdict-failed' : undefined}
            >
              {check.result === 'Failed' ? <CrossIcon /> : <CheckIcon />}
              <span>{check.name}</span>
              <span className="verdict-result">
                {check.result}
                {check.required && ', required'}
              </span>
            </li>
          ))}
        </ul>
        <p className="verdict-lock">Merging is blocked</p>
        <figcaption>Results copied from GitHub, 30 December 2026</figcaption>
      </figure>
    </section>
  );
}
