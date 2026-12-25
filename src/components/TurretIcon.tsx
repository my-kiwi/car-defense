import { Bomb, Crosshair, Focus, Snowflake, Zap } from 'lucide-react';
import type { TurretId } from '../game/types';

interface TurretIconProps {
  id: TurretId;
  color: string;
  size?: 'sm' | 'md';
}

export function TurretIcon({ id, color, size = 'md' }: TurretIconProps) {
  const boxClass = size === 'sm' ? 'h-6 w-6 rounded-md' : 'h-7 w-7 rounded-md';
  const iconClass = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  const renderGlyph = () => {
    switch (id) {
      case 'rapid':
        return <Crosshair className={iconClass} strokeWidth={2.2} />;
      case 'frost':
        return <Snowflake className={iconClass} strokeWidth={2.2} />;
      case 'cannon':
        return <Bomb className={iconClass} strokeWidth={2.2} />;
      case 'tesla':
        return <Zap className={iconClass} strokeWidth={2.2} />;
      case 'laser':
        return <Focus className={iconClass} strokeWidth={2.2} />;
    }
  };

  return (
    <span
      className={`flex shrink-0 items-center justify-center border border-white/25 text-white shadow-inner ${boxClass}`}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      {renderGlyph()}
    </span>
  );
}
