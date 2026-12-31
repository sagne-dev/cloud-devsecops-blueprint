import type { ReactNode } from 'react';
import { ArrowIcon } from './Icons.tsx';

export function ArrowLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="arrow-link" href={href}>
      <span>{children}</span>
      <ArrowIcon />
    </a>
  );
}
