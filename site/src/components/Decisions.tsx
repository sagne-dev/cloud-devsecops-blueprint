import { decisions } from '../content/decisions.ts';
import { file } from '../content/links.ts';

export function Decisions() {
  return (
    <section className="decisions" aria-labelledby="decisions-title">
      <div className="decisions-head">
        <h2 id="decisions-title">Every decision, written down</h2>
        <p>
          Code shows what was built. These short records show why, what else was considered, and
          when to think again.
        </p>
      </div>
      <ul>
        {decisions.map((decision) => (
          <li key={decision.path}>
            <a href={file(decision.path)}>
              <span className="decision-title">{decision.title}</span>
              <span className="decision-reason">{decision.reason}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
