import { costs, total } from '../content/costs.ts';
import { file } from '../content/links.ts';
import { ArrowLink } from './Link.tsx';

const largest = Math.max(...costs.map((item) => item.production));
const dollars = (value: number): string => (value === 0 ? 'none' : `$${value.toFixed(2)}`);

export function Costs() {
  return (
    <section className="costs" id="cost" aria-labelledby="cost-title">
      <div className="costs-head">
        <h2 id="cost-title">Built with zero dollars</h2>
        <div>
          <p>
            Everything that works today is free: public repositories get GitHub’s build machines,
            scanners and signatures at no charge. The cloud is different. This is what a month on
            AWS would cost.
          </p>
          <p>
            One item stands out, and it shaped the design. Staging gives its containers public
            addresses behind strict rules, and so avoids the most expensive line on the bill.
          </p>
        </div>
      </div>
      <div className="bill">
        <table>
          <caption className="visually-hidden">Estimated monthly cost on AWS in US dollars</caption>
          <thead>
            <tr>
              <th scope="col">Per month</th>
              <th scope="col">Staging</th>
              <th scope="col">Production</th>
            </tr>
          </thead>
          <tbody>
            {costs.map((item) => (
              <tr key={item.name}>
                <th scope="row">
                  {item.name}
                  <span>{item.why}</span>
                </th>
                {(['staging', 'production'] as const).map((environment) => (
                  <td key={environment}>
                    <span
                      className={`bar bar-${environment}`}
                      style={{ inlineSize: `${(item[environment] / largest) * 100}%` }}
                    />
                    {dollars(item[environment])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">About</th>
              <td>${Math.round(total('staging'))}</td>
              <td>${Math.round(total('production'))}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="costs-foot">
        <p>
          An estimate, not a bill: US East prices from 29 December 2026, before tax, with almost no
          traffic. Staging is meant to live for a few hours. Three hours cost about 25 cents.
        </p>
        <ArrowLink href={file('docs/cost-management.md')}>See how it was calculated</ArrowLink>
      </div>
    </section>
  );
}
