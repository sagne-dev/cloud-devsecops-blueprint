import { useState } from 'react';
import { cloudParts, type CloudPart } from '../content/architecture.ts';
import { file } from '../content/links.ts';
import { photos } from '../content/photos.ts';
import { ArrowLink } from './Link.tsx';
import { Picture } from './Picture.tsx';

const zones = [
  { id: 'edge', label: 'Open to visitors' },
  { id: 'private', label: 'Closed to visitors' },
  { id: 'support', label: 'AWS services the API depends on' },
] as const;

export function Architecture() {
  const [selected, setSelected] = useState('load-balancer');
  const part = cloudParts.find((item) => item.id === selected);

  return (
    <section className="cloud" id="cloud" aria-labelledby="cloud-title">
      <Picture photo={photos.stillWater} className="cloud-photo" />
      <div className="cloud-body">
        <div className="cloud-head">
          <h2 id="cloud-title">Behind the last gate, the water is still</h2>
          <p>
            This is the AWS setup that is ready and waiting. It is written as code, so the whole
            thing can be created, compared and removed with a command. It has never been created.
          </p>
        </div>
        <div className="map">
          <div className="map-zones">
            <p className="map-visitor">A visitor sends a request</p>
            {zones.map((zone) => (
              <div
                key={zone.id}
                className={`zone zone-${zone.id}`}
                role="group"
                aria-label={zone.label}
              >
                <p className="zone-label">{zone.label}</p>
                <div className="zone-parts">
                  {cloudParts
                    .filter((item) => item.zone === zone.id)
                    .map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="part"
                        aria-pressed={item.id === selected}
                        onClick={() => {
                          setSelected(item.id);
                        }}
                      >
                        <span className="part-name">{item.name}</span>
                        <span className="part-service">{item.service}</span>
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
          <div className="map-detail" aria-live="polite">
            {part && <PartDetail part={part} />}
          </div>
        </div>
        <ArrowLink href={file('docs/architecture.md')}>Read the full architecture</ArrowLink>
      </div>
    </section>
  );
}

function PartDetail({ part }: { part: CloudPart }) {
  return (
    <div key={part.id} className="detail">
      <h3>{part.name}</h3>
      <p>{part.job}</p>
      <p>{part.choice}</p>
    </div>
  );
}
