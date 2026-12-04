import {
  Apple,
  ArrowLeft,
  ArrowRight,
  BatteryLow,
  Bed,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  Coffee,
  Coins,
  Compass,
  CupSoda,
  Dog,
  DoorOpen,
  Droplets,
  Egg,
  Flame,
  Footprints,
  Globe,
  GraduationCap,
  Hand,
  Hash,
  Headphones,
  Heart,
  HelpCircle,
  Home,
  KeyRound,
  Layers,
  Link2,
  MapPin,
  Maximize2,
  MessageCircle,
  Minimize2,
  Moon,
  PenLine,
  Plane,
  Play,
  Repeat,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Smile,
  Snowflake,
  Sparkles,
  Star,
  Stethoscope,
  Store,
  Sun,
  Sunrise,
  Sunset,
  Tag,
  Target,
  ThumbsDown,
  ThumbsUp,
  Ticket,
  TrainFront,
  Trees,
  Tv,
  User,
  Users,
  Utensils,
  Wallet,
  Waves,
  XCircle,
  Zap,
} from "lucide-react";

interface VocabIllustrationProps {
  icon: string;
}

const ICON_CONFIG: Record<
  string,
  { bg: string; color: string; render: () => React.ReactNode }
> = {
  wave: { bg: "#FFF1D4", color: "#C97A00", render: () => <Hand size={32} /> },
  sun: { bg: "#FFF1D4", color: "#C97A00", render: () => <Sun size={32} /> },
  sunrise: { bg: "#FFF1D4", color: "#C97A00", render: () => <Sunrise size={32} /> },
  sunset: { bg: "#FCE7E5", color: "#A64E24", render: () => <Sunset size={32} /> },
  moon: { bg: "#E6ECF5", color: "#2B4C7E", render: () => <Moon size={32} /> },
  heart: { bg: "#FCE7E5", color: "#B8332A", render: () => <Heart size={32} /> },
  sparkles: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <Sparkles size={32} /> },
  door: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <DoorOpen size={32} /> },
  check: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <CheckCircle2 size={32} /> },
  close: { bg: "#FCE7E5", color: "#B8332A", render: () => <XCircle size={32} /> },
  user: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <User size={32} /> },
  users: { bg: "#FFF1D4", color: "#945800", render: () => <Users size={32} /> },
  link: { bg: "#FFF1D4", color: "#945800", render: () => <Link2 size={32} /> },
  smile: { bg: "#FFF1D4", color: "#C97A00", render: () => <Smile size={32} /> },
  man: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <User size={32} /> },
  woman: { bg: "#FCE7E5", color: "#B8332A", render: () => <User size={32} /> },
  cat: {
    bg: "#FFF1D4",
    color: "#9C4A1E",
    render: () => (
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
        <path
          d="M7 14L10 6L15 11H21L26 6L29 14C30 22 25 29 18 29C11 29 6 22 7 14Z"
          fill="#C97A00"
        />
        <circle cx="14" cy="18" r="2" fill="#1A262B" />
        <circle cx="22" cy="18" r="2" fill="#1A262B" />
        <path d="M16 22L20 22L18 24Z" fill="#FFF7EB" />
      </svg>
    ),
  },
  dog: { bg: "#F5EAE2", color: "#A64E24", render: () => <Dog size={32} /> },
  stethoscope: {
    bg: "#DFF1F7",
    color: "#0B6E8C",
    render: () => <Stethoscope size={32} />,
  },
  book: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <BookOpen size={32} /> },
  graduation: {
    bg: "#FFF1D4",
    color: "#945800",
    render: () => <GraduationCap size={32} />,
  },
  pin: { bg: "#FCE7E5", color: "#B8332A", render: () => <MapPin size={32} /> },
  city: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <Building2 size={32} /> },
  apple: { bg: "#FCE7E5", color: "#B8332A", render: () => <Apple size={32} /> },
  bread: {
    bg: "#FFF1D4",
    color: "#945800",
    render: () => (
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
        <rect x="6" y="13" width="24" height="15" rx="6" fill="#C97A00" />
        <path
          d="M13 16L11 22M19 16L17 22M25 16L23 22"
          stroke="#FFF7EB"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  droplet: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <Droplets size={32} /> },
  tea: { bg: "#FFF1D4", color: "#945800", render: () => <Coffee size={32} /> },
  coffee: { bg: "#F3EAE0", color: "#78350F", render: () => <Coffee size={32} /> },
  egg: { bg: "#FFF1D4", color: "#C97A00", render: () => <Egg size={32} /> },
  cup: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <CupSoda size={32} /> },
  tag: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <Tag size={32} /> },
  target: { bg: "#FCE7E5", color: "#B8332A", render: () => <Target size={32} /> },
  utensils: { bg: "#FFF1D4", color: "#945800", render: () => <Utensils size={32} /> },
  star: { bg: "#FFF1D4", color: "#C97A00", render: () => <Star size={32} /> },
  message: {
    bg: "#DFF1F7",
    color: "#0B6E8C",
    render: () => <MessageCircle size={32} />,
  },
  globe: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <Globe size={32} /> },
  question: {
    bg: "#FFF1D4",
    color: "#C97A00",
    render: () => <HelpCircle size={32} />,
  },
  hash: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <Hash size={32} /> },
  coin: { bg: "#FFF1D4", color: "#C97A00", render: () => <Coins size={32} /> },
  home: { bg: "#FCE7E5", color: "#B8332A", render: () => <Home size={32} /> },
  building: {
    bg: "#DFF1F7",
    color: "#0B6E8C",
    render: () => <Building2 size={32} />,
  },
  map: { bg: "#FCE7E5", color: "#B8332A", render: () => <MapPin size={32} /> },
  arrow: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <ArrowRight size={32} /> },
  arrow_left: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <ArrowLeft size={32} /> },
  layers: { bg: "#F3EBF2", color: "#6B3A5E", render: () => <Layers size={32} /> },
  thumbs_up: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <ThumbsUp size={32} /> },
  thumbs_down: { bg: "#FCE7E5", color: "#B8332A", render: () => <ThumbsDown size={32} /> },
  car: { bg: "#E6ECF5", color: "#2B4C7E", render: () => <Car size={32} /> },
  phone: { bg: "#E6ECF5", color: "#2B4C7E", render: () => <Smartphone size={32} /> },
  bag: { bg: "#F5EAE2", color: "#A64E24", render: () => <ShoppingBag size={32} /> },
  key: { bg: "#FFF1D4", color: "#945800", render: () => <KeyRound size={32} /> },
  maximize: { bg: "#E6ECF5", color: "#2B4C7E", render: () => <Maximize2 size={32} /> },
  minimize: { bg: "#F3EBF2", color: "#6B3A5E", render: () => <Minimize2 size={32} /> },
  flame: { bg: "#FCE7E5", color: "#B8332A", render: () => <Flame size={32} /> },
  snowflake: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <Snowflake size={32} /> },
  battery_low: { bg: "#FCE7E5", color: "#B8332A", render: () => <BatteryLow size={32} /> },
  clock: { bg: "#F3EBF2", color: "#6B3A5E", render: () => <Clock size={32} /> },
  calendar: { bg: "#F3EBF2", color: "#6B3A5E", render: () => <Calendar size={32} /> },
  trees: { bg: "#FFF1D4", color: "#945800", render: () => <Trees size={32} /> },
  store: { bg: "#F5EAE2", color: "#A64E24", render: () => <Store size={32} /> },
  briefcase: { bg: "#E6ECF5", color: "#2B4C7E", render: () => <Briefcase size={32} /> },
  pen: { bg: "#E6ECF5", color: "#2B4C7E", render: () => <PenLine size={32} /> },
  bed: { bg: "#F3EBF2", color: "#6B3A5E", render: () => <Bed size={32} /> },
  repeat: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <Repeat size={32} /> },
  tv: { bg: "#E6ECF5", color: "#2B4C7E", render: () => <Tv size={32} /> },
  headphones: { bg: "#F3EBF2", color: "#6B3A5E", render: () => <Headphones size={32} /> },
  footprints: { bg: "#F5EAE2", color: "#A64E24", render: () => <Footprints size={32} /> },
  play: { bg: "#FFF1D4", color: "#C97A00", render: () => <Play size={32} /> },
  zap: { bg: "#FFF1D4", color: "#C97A00", render: () => <Zap size={32} /> },
  waves: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <Waves size={32} /> },
  plane: { bg: "#E6ECF5", color: "#2B4C7E", render: () => <Plane size={32} /> },
  bus: { bg: "#F5EAE2", color: "#A64E24", render: () => <Bus size={32} /> },
  train: { bg: "#F3EBF2", color: "#6B3A5E", render: () => <TrainFront size={32} /> },
  ticket: { bg: "#FFF1D4", color: "#945800", render: () => <Ticket size={32} /> },
  compass: { bg: "#DFF1F7", color: "#0B6E8C", render: () => <Compass size={32} /> },
  shopping: { bg: "#FCE7E5", color: "#B8332A", render: () => <ShoppingCart size={32} /> },
  wallet: { bg: "#F5EAE2", color: "#A64E24", render: () => <Wallet size={32} /> },
};

export const SUPPORTED_VOCAB_ICONS = Object.keys(ICON_CONFIG);

export function VocabIllustration({ icon }: VocabIllustrationProps) {
  const entry = ICON_CONFIG[icon] ?? ICON_CONFIG.sparkles;

  return (
    <div
      style={{
        width: 64,
        height: 64,
        borderRadius: 16,
        backgroundColor: entry.bg,
        color: entry.color,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        border: "1.5px solid rgba(11, 36, 48, 0.07)",
      }}
      aria-hidden="true"
    >
      {entry.render()}
    </div>
  );
}
