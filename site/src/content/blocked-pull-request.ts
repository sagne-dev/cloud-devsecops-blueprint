/** The checks of pull request 2, copied from GitHub. */
export const blockedChecks = [
  { name: 'CI passed', result: 'Failed', required: true },
  { name: 'Lint, types, unit tests, build', result: 'Failed', required: false },
  { name: 'Build, verify and scan image', result: 'Passed', required: false },
  { name: 'Dependency audit', result: 'Passed', required: false },
  { name: 'Integration tests', result: 'Passed', required: false },
  { name: 'Secret scan', result: 'Passed', required: false },
  { name: 'Static analysis', result: 'Passed', required: false },
  { name: 'Terraform checks', result: 'Passed', required: false },
] as const;
