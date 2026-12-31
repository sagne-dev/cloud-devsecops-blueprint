import { file } from './links.ts';

export interface Defence {
  question: string;
  answer: string;
  sample: { caption: string; lines: readonly string[] };
  link: { label: string; href: string };
}

export const defences: readonly Defence[] = [
  {
    question: 'What if someone steals the AWS keys?',
    answer:
      'There are none to steal. GitHub proves who it is with a signed token, and AWS answers with access that soon expires. AWS is set up to trust one repository and one environment, by their permanent numbers. A renamed copy gets nothing.',
    sample: {
      caption: 'The only identity that staging would accept',
      lines: [
        'repo:sagne-dev@236485767/',
        '  cloud-devsecops-blueprint',
        '  @1512303107',
        '  :environment:staging',
      ],
    },
    link: { label: 'Sign-in without keys', href: file('docs/adr/ADR-003-oidc-authentication.md') },
  },
  {
    question: 'What if someone takes over the API?',
    answer:
      'They get a database user that can read and add notes, and nothing more. Only the separate migration step can change tables, and it runs with a different password that the API never sees.',
    sample: {
      caption: 'Trying to delete the table as the API',
      lines: ['DROP TABLE notes', 'ERROR:  must be owner of table notes'],
    },
    link: { label: 'Limited database access', href: file('docs/adr/ADR-009-database-access.md') },
  },
  {
    question: 'What if someone swaps the image?',
    answer:
      'The signature names the repository, workflow, branch and commit that built it. The deployment verifies all four before it even asks AWS for access. Change one byte and it stops.',
    sample: {
      caption: 'Checked on every deployment',
      lines: [
        'repository   this one',
        'workflow     ci.yml',
        'branch       main',
        'file         unchanged',
      ],
    },
    link: {
      label: 'How images are signed',
      href: file('docs/adr/ADR-013-optional-capabilities.md'),
    },
  },
];

export const knownGaps: readonly string[] = [
  'The sample API has no sign-in and no rate limit, so it must not be exposed to the public.',
  'One person can write and merge a change. There is no second reviewer.',
  'ECS itself does not check signatures. Someone with access to the registry could add another image.',
];
