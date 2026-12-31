export interface Decision {
  path: string;
  title: string;
  reason: string;
}

const adr = (name: string): string => `docs/adr/${name}.md`;

export const decisions: readonly Decision[] = [
  {
    path: adr('ADR-001-aws-ecs-fargate'),
    title: 'Containers without servers',
    reason: 'Fargate runs the image and leaves no machines to patch.',
  },
  {
    path: adr('ADR-002-terraform-state'),
    title: 'Separate records for each environment',
    reason: 'A mistake in staging cannot touch production.',
  },
  {
    path: adr('ADR-003-oidc-authentication'),
    title: 'No AWS keys in GitHub',
    reason: 'A key that does not exist cannot leak.',
  },
  {
    path: adr('ADR-004-staging-first'),
    title: 'Staging before production',
    reason: 'Prove it on the cheap copy first.',
  },
  {
    path: adr('ADR-005-application-stack'),
    title: 'A small, plain API',
    reason: 'The delivery path is the subject, not the application.',
  },
  {
    path: adr('ADR-006-zero-cost-staging'),
    title: 'Designed for a budget of zero',
    reason: 'Staging gives up some isolation to avoid the largest item on the bill.',
  },
  {
    path: adr('ADR-007-container-image'),
    title: 'An image with almost nothing in it',
    reason: 'Fewer parts mean fewer weaknesses.',
  },
  {
    path: adr('ADR-008-ci-security-gates'),
    title: 'Scanners that block',
    reason: 'A warning that nobody must act on is soon ignored.',
  },
  {
    path: adr('ADR-009-database-access'),
    title: 'A database user with few rights',
    reason: 'A stolen connection should be worth little.',
  },
  {
    path: adr('ADR-010-ecs-deployments'),
    title: 'Automatic return to the last good version',
    reason: 'The fix can wait until morning.',
  },
  {
    path: adr('ADR-011-staging-deployment'),
    title: 'Deploy by hand, with a small script',
    reason: 'Every deployment costs money, so a person starts it.',
  },
  {
    path: adr('ADR-012-monitoring'),
    title: 'Eight alarms, all on free metrics',
    reason: 'Start with what a visitor would notice.',
  },
  {
    path: adr('ADR-013-optional-capabilities'),
    title: 'Only extras that cost nothing',
    reason: 'A feature that can never be tried is a liability.',
  },
  {
    path: adr('ADR-014-production-deployment'),
    title: 'Two conditions for a release',
    reason: 'It worked in staging, and a person agreed.',
  },
  {
    path: adr('ADR-015-project-site'),
    title: 'One page that explains everything',
    reason: 'It is this page. It is free, and separate from the cloud.',
  },
];
