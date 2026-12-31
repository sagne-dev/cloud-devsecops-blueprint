import { CheckIcon, WaitIcon } from './Icons.tsx';

const works = [
  'The API, its database and its container run on any computer with Docker',
  'Every change is tested and scanned on GitHub, and bad ones are blocked',
  'Images are signed, and altered ones are refused',
  'The AWS setup passes 52 tests against a simulated cloud',
];

const waits = [
  'Creating anything on AWS',
  'Deploying to staging, or to production',
  'Rolling back a bad version in the cloud',
  'Alarms, and restoring a real AWS backup',
];

export function Status() {
  return (
    <section className="status" aria-labelledby="status-title">
      <h2 id="status-title" className="statement">
        Getting code to production is easy. Getting only the <em>right</em> code there is the hard
        part. This project shows one careful way to do it, and explains every step.
      </h2>
      <div className="status-lists">
        <div>
          <h3>Works today</h3>
          <ul className="marks">
            {works.map((item) => (
              <li key={item}>
                <CheckIcon />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Written, but never run</h3>
          <ul className="marks marks-waiting">
            {waits.map((item) => (
              <li key={item}>
                <WaitIcon />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
