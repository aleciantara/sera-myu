"use client";

import { useTeam } from "@/context/TeamContext";

export default function MerchPage() {
  const { config } = useTeam();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-2 font-display text-2xl font-medium tracking-display">
        Merch Store
      </h1>
      <p className="mb-8 text-muted">
        CDs, Blu-rays, posters, and bundles for {config.name}.
      </p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {["CD", "Blu-ray", "Poster", "Bundle"].map((type) => (
          <div
            key={type}
            className="rounded-lg border bg-navy-surface p-4"
            style={{ borderColor: `${config.color}44` }}
          >
            <span
              className="mb-2 inline-block rounded px-2 py-0.5 text-[10px] uppercase tracking-label text-navy"
              style={{ backgroundColor: config.color }}
            >
              {config.name}
            </span>
            <h3 className="font-medium">{type}</h3>
            <p className="mt-1 text-sm text-muted">Coming soon</p>
          </div>
        ))}
      </div>
    </div>
  );
}
