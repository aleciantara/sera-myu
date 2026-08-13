"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTeam } from "@/context/TeamContext";

const TOP_NAV = [
  { href: "/gallery", label: "Gallery" },
  { href: "/lyrics", label: "Lyrics" },
  { href: "/merch", label: "Shop" },
  { href: "/faq", label: "Playbill" },
];

const NAV_TABS = [
  { href: "/calendar", label: "Tickets" },
  { href: "/cast", label: "Cast" },
  { href: "/story", label: "Story" },
  { href: "/merch", label: "Merch" },
];

function StarMedallion() {
  return (
    <div
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-navy-card bg-navy-surface text-[8px] font-medium leading-none text-gold"
      aria-hidden
    >
      ★
    </div>
  );
}

export function SiteHeader() {
  const { team, setTeam, config } = useTeam();
  const pathname = usePathname();

  const toggleTeam = () => {
    setTeam(team === "anza" ? "fumina" : "anza");
  };

  return (
    <header className="border-b border-navy-card bg-navy">
      {/* Top navigation */}
      <div className="border-b border-navy-card/80">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-2 md:px-8">
          <Link
            href="/"
            className="font-display text-lg font-semibold tracking-[0.04em] md:text-xl"
            style={{ color: config.color }}
          >
            Sera-Myu
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            {TOP_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-xs text-muted transition-colors hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <StarMedallion />
        </div>
      </div>

      {/* Hero + team toggle */}
      <div className="mx-auto max-w-[1400px] px-4 py-2.5 md:px-8">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
              <span
                className="inline-flex shrink-0 self-start rounded-full px-2.5 py-0.5 text-[10px] font-medium text-navy sm:self-auto"
                style={{ backgroundColor: config.color }}
              >
                {config.name}
              </span>
              <div className="min-w-0">
                <h1 className="font-display text-lg font-semibold leading-tight text-white md:text-xl">
                  {config.stage}
                </h1>
                <p className="text-[11px] text-muted">{config.era}</p>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-start lg:self-auto">
            <span
              className={`text-xs transition-colors ${
                team === "anza" ? "text-white" : "text-muted"
              }`}
            >
              Anza
            </span>
            <button
              type="button"
              onClick={toggleTeam}
              className="relative h-7 w-16 rounded-full bg-navy-card"
              aria-label="Switch team"
            >
              <span
                className="absolute top-0.5 flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-navy transition-all duration-300"
                style={{
                  backgroundColor: config.color,
                  left: team === "anza" ? "2px" : "calc(100% - 26px)",
                }}
              >
                {team === "anza" ? "A" : "F"}
              </span>
            </button>
            <span
              className={`text-xs transition-colors ${
                team === "fumina" ? "text-white" : "text-muted"
              }`}
            >
              Fumina
            </span>
          </div>
        </div>

        {/* Section tabs */}
        <nav className="mt-2.5 flex gap-5 overflow-x-auto border-b border-navy-card">
          {NAV_TABS.map((tab) => {
            const active = pathname.startsWith(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className="relative whitespace-nowrap pb-2 text-xs transition-colors"
                style={{ color: active ? config.color : "#8888AA" }}
              >
                {tab.label}
                {active && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-0.5"
                    style={{ backgroundColor: config.color }}
                  />
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
