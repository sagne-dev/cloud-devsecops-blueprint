/** Monthly estimates in US dollars from docs/cost-management.md, read on 2026-12-29. */
export interface CostItem {
  name: string;
  why: string;
  staging: number;
  production: number;
}

export const costs: readonly CostItem[] = [
  { name: 'Private internet access', why: 'NAT Gateways', staging: 0, production: 65.7 },
  {
    name: 'Database and disk',
    why: 'RDS, with a standby in production',
    staging: 13.98,
    production: 27.96,
  },
  { name: 'Running the API', why: 'Fargate, one copy or two', staging: 9.01, production: 18.02 },
  { name: 'Front door', why: 'Load balancer', staging: 16.43, production: 16.43 },
  { name: 'Public addresses', why: 'IPv4, three or four', staging: 10.95, production: 14.6 },
  { name: 'Passwords', why: 'Secrets Manager', staging: 0.8, production: 0.8 },
];

export const total = (environment: 'staging' | 'production'): number =>
  costs.reduce((sum, item) => sum + item[environment], 0);
