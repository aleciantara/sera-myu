"use client";

import { useEffect, useState } from "react";
import { CalendarDetailPanel } from "@/components/CalendarDetailPanel";
import { PerformanceCalendar } from "@/components/PerformanceCalendar";
import { useTeam } from "@/context/TeamContext";

export default function CalendarPage() {
  const { team } = useTeam();
  const [selectedDate, setSelectedDate] = useState<number | null>(null);

  useEffect(() => {
    setSelectedDate(null);
  }, [team]);

  return (
    <div className="flex h-[calc(100dvh-8.5rem)] flex-col overflow-hidden">
      <div className="mx-auto flex min-h-0 w-full max-w-[1400px] flex-1 flex-col lg:flex-row">
        <section className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden border-b border-navy-card px-4 py-3 md:px-8 lg:border-b-0 lg:border-r lg:py-4">
          <PerformanceCalendar
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
          />
        </section>

        <aside className="hidden min-h-0 shrink-0 lg:block lg:w-[min(36%,380px)]">
          <CalendarDetailPanel selectedDate={selectedDate} />
        </aside>
      </div>

      <footer className="shrink-0 border-t border-navy-card px-4 py-2 text-center text-[10px] text-muted">
        Max 5 tickets per order · You can switch teams anytime
      </footer>
    </div>
  );
}
