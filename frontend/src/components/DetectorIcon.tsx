import {
  Binary,
  EyeOff,
  Link2,
  Pilcrow,
  ShieldAlert,
  Terminal,
} from 'lucide-react';

interface DetectorIconProps {
  detector: string;
  className?: string;
}

export function DetectorIcon({ detector, className = 'w-4 h-4' }: DetectorIconProps) {
  switch (detector) {
    case 'hidden_text':
      return <EyeOff className={className} aria-hidden="true" />;
    case 'instruction_pattern':
      return <Terminal className={className} aria-hidden="true" />;
    case 'invisible_chars':
      return <Pilcrow className={className} aria-hidden="true" />;
    case 'encoded_payload':
      return <Binary className={className} aria-hidden="true" />;
    case 'exfil_link':
      return <Link2 className={className} aria-hidden="true" />;
    default:
      return <ShieldAlert className={className} aria-hidden="true" />;
  }
}
