interface IconProps {
  path: string;
}

function Icon({ path }: IconProps) {
  return (
    <svg className="icon" viewBox="0 0 20 20" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

export const CheckIcon = () => <Icon path="M4 10.5 8.2 14.7 16 6" />;
export const CrossIcon = () => <Icon path="M5 5l10 10M15 5 5 15" />;
export const ArrowIcon = () => <Icon path="M4 10h12M11 5l5 5-5 5" />;
export const WaitIcon = () => <Icon path="M7 5v10M13 5v10" />;
