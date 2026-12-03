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
  wave: { bg: "#FFF4D9", color: "#D97706", render: () => <Hand size={34} /> },
  sun: { bg: "#FFF4D9", color: "#E59500", render: () => <Sun size={34} /> },
  heart: { bg: "#FFE8E8", color: "#D9383A", render: () => <Heart size={34} /> },
  sparkles: { bg: "#E8F6EE", color: "#189952", render: () => <Sparkles size={34} /> },
  door: { bg: "#E6F6F8", color: "#0E7C90", render: () => <DoorOpen size={34} /> },
  check: { bg: "#E8F6EE", color: "#189952", render: () => <CheckCircle2 size={34} /> },
  close: { bg: "#FFE8E8", color: "#D9383A", render: () => <XCircle size={34} /> },
  user: { bg: "#E6F6F8", color: "#0E7C90", render: () => <User size={34} /> },
  users: { bg: "#E8F6EE", color: "#189952", render: () => <Users size={34} /> },
  link: { bg: "#FFF4D9", color: "#B27400", render: () => <Link2 size={34} /> },
  smile: { bg: "#FFF4D9", color: "#D97706", render: () => <Smile size={34} /> },
  man: { bg: "#E6F6F8", color: "#0E7C90", render: () => <User size={34} /> },
  woman: { bg: "#FFE8E8", color: "#C53030", render: () => <User size={34} /> },
  cat: {
    bg: "#FFF4D9",
    color: "#9C4A1E",
    render: () => (
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
        <path d="M7 14L10 6L15 11H21L26 6L29 14C30 22 25 29 18 29C11 29 6 22 7 14Z" fill="#D97706" />
        <circle cx="14" cy="18" r="2" fill="#1C2421" />
        <circle cx="22" cy="18" r="2" fill="#1C2421" />
        <path d="M16 22L20 22L18 24Z" fill="#FFF5E4" />
      </svg>
    ),
  },
  stethoscope: {
    bg: "#E8F6EE",
    color: "#189952",
    render: () => <Stethoscope size={34} />,
  },
  book: { bg: "#E6F6F8", color: "#0E7C90", render: () => <BookOpen size={34} /> },
  graduation: {
    bg: "#FFF4D9",
    color: "#B27400",
    render: () => <GraduationCap size={34} />,
  },
  pin: { bg: "#FFE8E8", color: "#D9383A", render: () => <MapPin size={34} /> },
  city: { bg: "#E6F6F8", color: "#0E7C90", render: () => <Building2 size={34} /> },
  apple: { bg: "#FFE8E8", color: "#D9383A", render: () => <Apple size={34} /> },
  bread: {
    bg: "#FFF4D9",
    color: "#B45309",
    render: () => (
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
        <rect x="6" y="13" width="24" height="15" rx="6" fill="#D97706" />
        <path d="M13 16L11 22M19 16L17 22M25 16L23 22" stroke="#FEF3C7" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    ),
  },
  droplet: { bg: "#E6F6F8", color: "#0E7C90", render: () => <Droplets size={34} /> },
  tea: { bg: "#FFF4D9", color: "#B45309", render: () => <Coffee size={34} /> },
  coffee: { bg: "#F5ECE3", color: "#78350F", render: () => <Coffee size={34} /> },
  egg: { bg: "#FFF4D9", color: "#D97706", render: () => <Egg size={34} /> },
  cup: { bg: "#E6F6F8", color: "#0E7C90", render: () => <CupSoda size={34} /> },
  tag: { bg: "#E8F6EE", color: "#189952", render: () => <Tag size={34} /> },
  target: { bg: "#FFE8E8", color: "#D9383A", render: () => <Target size={34} /> },
  utensils: { bg: "#E8F6EE", color: "#189952", render: () => <Utensils size={34} /> },
  star: { bg: "#FFF4D9", color: "#E59500", render: () => <Star size={34} /> },
  message: { bg: "#E6F6F8", color: "#0E7C90", render: () => <MessageCircle size={34} /> },
  globe: { bg: "#E8F6EE", color: "#189952", render: () => <Globe size={34} /> },
  question: { bg: "#FFF4D9", color: "#D97706", render: () => <HelpCircle size={34} /> },
  hash: { bg: "#E6F6F8", color: "#0E7C90", render: () => <Hash size={34} /> },
  coin: { bg: "#FFF4D9", color: "#E59500", render: () => <Coins size={34} /> },
  home: { bg: "#E8F6EE", color: "#189952", render: () => <Home size={34} /> },
  building: { bg: "#E6F6F8", color: "#0E7C90", render: () => <Building2 size={34} /> },
  map: { bg: "#FFE8E8", color: "#D9383A", render: () => <MapPin size={34} /> },
  arrow: { bg: "#E8F6EE", color: "#189952", render: () => <ArrowRight size={34} /> },
};

export function VocabIllustration({ icon }: VocabIllustrationProps) {
  const entry = ICON_CONFIG[icon] ?? ICON_CONFIG.sparkles;

  return (
    <div
      style={{
        width: 68,
        height: 68,
        borderRadius: 20,
        backgroundColor: entry.bg,
        color: entry.color,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        border: "2px solid rgba(0,0,0,0.06)",
      }}
      aria-hidden="true"
    >
      {entry.render()}
    </div>
  );
}
