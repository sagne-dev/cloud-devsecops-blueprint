export interface Failure {
  event: string;
  response: string;
  proof: 'Tested locally' | 'Tested on GitHub' | 'Never tested';
}

export const failures: readonly Failure[] = [
  {
    event: 'A change breaks a test',
    response:
      'GitHub refuses the merge. Nobody can skip it, not even the owner, without switching the rule off.',
    proof: 'Tested on GitHub',
  },
  {
    event: 'The database goes away',
    response:
      'The API stays up and says it is not ready. It is not restarted, because a restart would not bring the database back.',
    proof: 'Tested locally',
  },
  {
    event: 'A migration waits for a locked table',
    response: 'It gives up after five seconds, before it can hold up every other request.',
    proof: 'Tested locally',
  },
  {
    event: 'Data is lost',
    response:
      'A backup is restored into a second database and checked before anything switches over. The practice run brought back every note.',
    proof: 'Tested locally',
  },
  {
    event: 'A new version keeps crashing',
    response: 'ECS returns to the last version that worked, and the workflow reports a failure.',
    proof: 'Never tested',
  },
  {
    event: 'Nobody is watching',
    response: 'Eight alarms send an email. A budget alert does the same at $2.50 and at $5.',
    proof: 'Never tested',
  },
];
