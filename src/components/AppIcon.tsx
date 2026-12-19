import {
  BookOpen,
  Calculator,
  Camera,
  Calendar,
  Clock,
  CloudSun,
  Compass,
  FileText,
  Folder,
  Image as ImageIcon,
  KeyRound,
  Landmark,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Music,
  Phone,
  Settings,
  Terminal,
} from 'lucide-react';
import type { IconShape, LauncherApp } from '../types/launcher';

interface AppIconProps {
  app?: LauncherApp;
  iconKey?: string;
  shape: IconShape;
  size?: 'sm' | 'md' | 'lg';
  themedBg?: string;
  themedFg?: string;
}

const SHAPE_CLASSES: Record<IconShape, string> = {
  squircle: 'rounded-[30%]',
  circle: 'rounded-full',
  rounded: 'rounded-[22%]',
  teardrop: 'rounded-tl-[45%] rounded-tr-[45%] rounded-bl-[45%] rounded-br-[12%]',
};

const SIZE_CLASSES = {
  sm: { box: 'w-9 h-9', icon: 'w-4 h-4' },
  md: { box: 'w-12 h-12', icon: 'w-[22px] h-[22px]' },
  lg: { box: 'w-14 h-14', icon: 'w-6 h-6' },
};

function renderGlyph(key: string, className: string) {
  switch (key) {
    case 'phone':
      return <Phone className={className} strokeWidth={1.85} />;
    case 'message':
      return <MessageSquare className={className} strokeWidth={1.85} />;
    case 'compass':
      return <Compass className={className} strokeWidth={1.85} />;
    case 'camera':
      return <Camera className={className} strokeWidth={1.85} />;
    case 'calendar':
      return <Calendar className={className} strokeWidth={1.85} />;
    case 'mail':
      return <Mail className={className} strokeWidth={1.85} />;
    case 'file':
      return <FileText className={className} strokeWidth={1.85} />;
    case 'map':
      return <MapPin className={className} strokeWidth={1.85} />;
    case 'music':
      return <Music className={className} strokeWidth={1.85} />;
    case 'image':
      return <ImageIcon className={className} strokeWidth={1.85} />;
    case 'clock':
      return <Clock className={className} strokeWidth={1.85} />;
    case 'settings':
      return <Settings className={className} strokeWidth={1.85} />;
    case 'terminal':
      return <Terminal className={className} strokeWidth={1.85} />;
    case 'calculator':
      return <Calculator className={className} strokeWidth={1.85} />;
    case 'folder':
      return <Folder className={className} strokeWidth={1.85} />;
    case 'cloud':
      return <CloudSun className={className} strokeWidth={1.85} />;
    case 'landmark':
      return <Landmark className={className} strokeWidth={1.85} />;
    case 'key':
      return <KeyRound className={className} strokeWidth={1.85} />;
    case 'book':
      return <BookOpen className={className} strokeWidth={1.85} />;
    case 'lock':
    default:
      return <Lock className={className} strokeWidth={1.85} />;
  }
}

export function AppIcon({
  app,
  iconKey,
  shape,
  size = 'md',
  themedBg,
  themedFg,
}: AppIconProps) {
  const s = SIZE_CLASSES[size];
  const bg = themedBg ?? app?.tintBg ?? '#0F766E';
  const fg = themedFg ?? app?.tint ?? '#FFFFFF';
  const key = iconKey ?? app?.iconKey ?? 'lock';

  return (
    <span
      style={{ backgroundColor: bg, color: fg }}
      className={`${s.box} ${SHAPE_CLASSES[shape]} flex items-center justify-center shadow-sm transition-transform duration-150 shrink-0 select-none`}
    >
      {renderGlyph(key, s.icon)}
    </span>
  );
}
