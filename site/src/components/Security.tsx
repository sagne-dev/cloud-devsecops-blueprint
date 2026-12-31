import { photos } from '../content/photos.ts';
import { defences, knownGaps } from '../content/security.ts';
import { ArrowLink } from './Link.tsx';
import { Picture } from './Picture.tsx';

export function Security() {
  return (
    <section className="security" id="security" aria-labelledby="security-title">
      <div className="security-head">
        <h2 id="security-title">Assume that something will be stolen</h2>
        <p>
          Good walls matter, but so does what lies behind them. Each part of this project gets as
          little access as it needs, so that one mistake stays one mistake.
        </p>
      </div>
      <Picture photo={photos.wall} className="band-photo" />
      <div className="defences">
        {defences.map((defence) => (
          <article key={defence.question} className="defence">
            <h3>{defence.question}</h3>
            <div>
              <p>{defence.answer}</p>
              <ArrowLink href={defence.link.href}>{defence.link.label}</ArrowLink>
            </div>
            <figure className="sample">
              <pre tabIndex={0} aria-label={defence.sample.caption}>
                <code>{defence.sample.lines.join('\n')}</code>
              </pre>
              <figcaption>{defence.sample.caption}</figcaption>
            </figure>
          </article>
        ))}
      </div>
      <div className="gaps">
        <h3>What is still open</h3>
        <ul>
          {knownGaps.map((gap) => (
            <li key={gap}>{gap}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
