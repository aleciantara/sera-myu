"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { TeamId, TEAMS } from "@/types";

interface TeamContextValue {
  team: TeamId;
  setTeam: (team: TeamId) => void;
  config: (typeof TEAMS)[TeamId];
}

const TeamContext = createContext<TeamContextValue | null>(null);

const STORAGE_KEY = "sera-myu-team";

export function TeamProvider({ children }: { children: React.ReactNode }) {
  const [team, setTeamState] = useState<TeamId>("anza");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as TeamId | null;
    if (stored && TEAMS[stored]) setTeamState(stored);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const config = TEAMS[team];
    document.documentElement.style.setProperty("--team-accent", config.color);
    document.documentElement.style.setProperty(
      "--team-accent-dark",
      config.colorDark
    );
  }, [team, hydrated]);

  const setTeam = useCallback((next: TeamId) => {
    setTeamState(next);
    localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const value = useMemo(
    () => ({ team, setTeam, config: TEAMS[team] }),
    [team, setTeam]
  );

  if (!hydrated) {
    return <div className="min-h-screen bg-navy" />;
  }

  return <TeamContext.Provider value={value}>{children}</TeamContext.Provider>;
}

export function useTeam() {
  const ctx = useContext(TeamContext);
  if (!ctx) throw new Error("useTeam must be used within TeamProvider");
  return ctx;
}
