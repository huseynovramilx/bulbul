import {
  Apple,
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Coffee,
  Coins,
  CupSoda,
  DoorOpen,
  Droplets,
  Egg,
  Globe,
  GraduationCap,
  Hand,
  Hash,
  Heart,
  HelpCircle,
  Home,
  Link2,
  MapPin,
  MessageCircle,
  Smile,
  Sparkles,
  Star,
  Stethoscope,
  Sun,
  Tag,
  Target,
  User,
  Users,
  Utensils,
  XCircle,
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
};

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
