import { failures } from '../content/failures.ts';
import { photos } from '../content/photos.ts';
import { Picture } from './Picture.tsx';

export function Failures() {
  return (
    <section className="failures" aria-labelledby="failures-title">
      <div className="failures-side">
        <Picture
          photo={photos.ice}
          className="failures-photo"
          sizes="(min-width: 60rem) 45vw, 100vw"
        />
      </div>
      <div>
        <h2 id="failures-title">Some days the canal freezes</h2>
        <p className="lead">
          Things break. What matters is whether someone thought about it before. These are the bad
          days this project plans for, and how far each plan has been tested.
        </p>
        <dl className="bad-days">
          {failures.map((failure) => (
            <div key={failure.event}>
              <dt>{failure.event}</dt>
              <dd>
                {failure.response}
                <span
                  className={
                    failure.proof === 'Never tested' ? 'proof-tag proof-none' : 'proof-tag'
                  }
                >
                  {failure.proof}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
