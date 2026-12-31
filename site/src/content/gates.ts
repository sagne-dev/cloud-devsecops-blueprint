import { evidence, file } from './links.ts';

export interface Gate {
  name: string;
  tools: string;
  what: string;
  stops: string;
  detail: string;
  link: { label: string; href: string };
  /** False when the gate exists as code but nothing has ever passed through it. */
  opened: boolean;
}

export const gates: readonly Gate[] = [
  {
    name: 'Code quality',
    tools: 'Prettier, ESLint, TypeScript, Vitest',
    what: 'The code is formatted, typed and does what its tests say.',
    stops: 'A broken rule, a type error, or one failing test.',
    detail:
      '45 unit tests run without a database, so they finish in seconds. The scripts that talk to AWS and GitHub have 13 tests of their own.',
    link: { label: 'See it stop a bad change', href: evidence.blockedPullRequest },
    opened: true,
  },
  {
    name: 'Real database',
    tools: 'PostgreSQL, Docker Compose',
    what: 'The API runs against a real PostgreSQL, not an imitation.',
    stops: 'Wrong SQL, a broken migration, or an API user with too many rights.',
    detail:
      '26 tests create, read and reject notes. They also prove that the API’s own database user cannot drop a table.',
    link: { label: 'Read the test strategy', href: file('docs/testing-strategy.md') },
    opened: true,
  },
  {
    name: 'No secrets',
    tools: 'Gitleaks',
    what: 'No password or key is hiding in the code.',
    stops: 'Anything that looks like a credential, even in an old commit.',
    detail:
      'It reads the whole Git history. Deleting a leaked key in the next commit does not help: it is still in the history, and it must be replaced.',
    link: { label: 'Read the scanner setup', href: file('security/compose.yaml') },
    opened: true,
  },
  {
    name: 'House rules',
    tools: 'Semgrep',
    what: 'The code avoids known unsafe patterns, and follows this project’s own decisions.',
    stops: 'An AWS resource nobody reviewed, missing cost tags, or an action that can change.',
    detail:
      'Four rules are written for this project. Each has a good and a bad example, and CI tests the rules before it trusts them.',
    link: { label: 'Read the rules', href: file('security/policies/terraform.yaml') },
    opened: true,
  },
  {
    name: 'Known weaknesses',
    tools: 'npm audit',
    what: 'No package has a serious published vulnerability.',
    stops: 'Any dependency rated high or critical.',
    detail:
      'Exact versions are locked, so the packages that were tested are the packages that run. An exception needs a written reason and an end date.',
    link: { label: 'Read the security design', href: file('docs/security.md') },
    opened: true,
  },
  {
    name: 'The real image',
    tools: 'Docker, Trivy',
    what: 'The container is built, started, checked and scanned.',
    stops: 'An image that runs as root, stops badly, or contains a known vulnerability.',
    detail:
      'It has no shell and no package manager, which leaves an attacker little to work with. CI also lists everything inside: 137 entries at the last count.',
    link: { label: 'Why this image', href: file('docs/adr/ADR-007-container-image.md') },
    opened: true,
  },
  {
    name: 'Cloud plans',
    tools: 'Terraform, Trivy',
    what: 'The AWS setup is valid, and behaves as intended.',
    stops: 'A public database, an open port, or a permission that is too wide.',
    detail:
      '52 tests cover twelve configurations with a simulated AWS. That checks the logic. It cannot prove that the real AWS agrees.',
    link: { label: 'Browse the modules', href: file('terraform').replace('/blob/', '/tree/') },
    opened: true,
  },
  {
    name: 'Signature',
    tools: 'GitHub artifact attestations',
    what: 'After the merge, the tested image is signed.',
    stops: 'Any image that did not come from this repository, this branch and this commit.',
    detail:
      'Deployments use the exact file that was tested and refuse everything else. After each signing, CI alters a copy and checks that it is rejected.',
    link: { label: 'See the public signatures', href: evidence.signatures },
    opened: true,
  },
  {
    name: 'Staging',
    tools: 'GitHub OIDC, Amazon ECS',
    what: 'A rehearsal in a separate copy of the cloud setup.',
    stops: 'A failed migration, or a new version that does not stay healthy.',
    detail:
      'The workflow and all of its infrastructure are written and checked. They have never run, because that needs an AWS account. The ship waits here.',
    link: { label: 'Read the workflow', href: file('.github/workflows/deploy-staging.yml') },
    opened: false,
  },
  {
    name: 'Production',
    tools: 'A person',
    what: 'Someone has to say yes.',
    stops: 'Any commit that did not work in staging first, and any release nobody approved.',
    detail:
      'The workflow refuses to start until the approval step exists. The check has unit tests, and it correctly refused this repository.',
    link: {
      label: 'Why it works this way',
      href: file('docs/adr/ADR-014-production-deployment.md'),
    },
    opened: false,
  },
];
