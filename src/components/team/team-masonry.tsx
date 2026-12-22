"use client";

import { useEffect, useState } from "react";
import type { TeamDocument } from "@/content/types";
import { TeamCard } from "./team-card";

export function TeamMasonry({ members }: { members: TeamDocument[] }) {
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (openId === null) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenId(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [openId]);

  return (
    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {members.map((member, index) => (
        <TeamCard
          key={member.id}
          member={member}
          open={openId === member.id}
          onToggle={() => setOpenId((current) => (current === member.id ? null : member.id))}
          entranceDelay={Math.min(index % 6, 5) * 70}
        />
      ))}
    </div>
  );
}
