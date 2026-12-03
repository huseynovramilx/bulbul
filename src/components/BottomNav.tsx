"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookA, Compass, Dumbbell, UserCircle2 } from "lucide-react";

const NAV_ITEMS = [
  { href: "/learn", labelAz: "Öyrən", icon: Compass, id: "nav-learn" },
  { href: "/practice", labelAz: "Məşq", icon: Dumbbell, id: "nav-practice" },
  { href: "/vocabulary", labelAz: "Lüğət", icon: BookA, id: "nav-vocabulary" },
  { href: "/profile", labelAz: "Profil", icon: UserCircle2, id: "nav-profile" },
];

export function BottomNav() {
  const pathname = usePathname() || "";

  return (
    <nav className="bottom-nav" aria-label="Əsas naviqasiya">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href ||
          pathname === `${item.href}/` ||
          pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            id={item.id}
            href={item.href}
            className={`bottom-nav-item ${isActive ? "active" : ""}`}
          >
            <Icon size={21} strokeWidth={2.4} />
            <span>{item.labelAz}</span>
          </Link>
        );
      })}
    </nav>
  );
}
