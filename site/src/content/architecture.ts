export interface CloudPart {
  id: string;
  name: string;
  service: string;
  zone: 'edge' | 'private' | 'support';
  job: string;
  choice: string;
}

export const cloudParts: readonly CloudPart[] = [
  {
    id: 'load-balancer',
    name: 'Front door',
    service: 'Application Load Balancer',
    zone: 'edge',
    job: 'The only part that visitors can reach. It passes requests to healthy copies of the API and skips the others.',
    choice:
      'Production needs HTTPS. Staging has no domain, so it uses HTTP and answers only to addresses on a list.',
  },
  {
    id: 'api',
    name: 'API',
    service: 'ECS Fargate',
    zone: 'private',
    job: 'Runs the container without a server to maintain. New copies start before old ones stop, and AWS goes back to the last good version if they keep failing.',
    choice:
      'The filesystem is read-only, the user is not root, and the application has no AWS permissions at all.',
  },
  {
    id: 'database',
    name: 'Database',
    service: 'RDS PostgreSQL 17',
    zone: 'private',
    job: 'Stores the notes. It sits in its own subnets with no route to or from the internet, and accepts connections only from the API.',
    choice:
      'Encrypted storage, encrypted connections, and backups that cannot be switched off. Production adds a standby in a second zone.',
  },
  {
    id: 'registry',
    name: 'Image store',
    service: 'Amazon ECR',
    zone: 'support',
    job: 'Keeps the last ten images, so an earlier version is always at hand.',
    choice:
      'A tag can never be reused. What was called a1b2c3 yesterday is still exactly that today.',
  },
  {
    id: 'secrets',
    name: 'Passwords',
    service: 'Secrets Manager',
    zone: 'support',
    job: 'Hands the database password to a container at the moment it starts.',
    choice:
      'No password is stored in the code, in the image, or in Terraform’s record of the setup.',
  },
  {
    id: 'monitoring',
    name: 'Logs and alarms',
    service: 'CloudWatch',
    zone: 'support',
    job: 'Collects logs and watches eight signals, starting with the ones visitors would notice: nothing running, errors, slow answers.',
    choice: 'It uses only metrics that AWS publishes anyway, because custom ones are billed.',
  },
];
