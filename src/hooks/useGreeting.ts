"use client";
import { useEffect, useState } from "react";
import { useMetaStore } from "@/lib/stores/meta";

const PARTS: Record<number, { morning: string[]; afternoon: string[]; evening: string[]; night: string[] }> = {
  0: {
    morning: ["Fresh week, fresh timer", "New week. Small starts count."],
    afternoon: ["Sunday stride", "Easy does it this Sunday"],
    evening: ["Sunday wind-down", "Close the week gently"],
    night: ["Quiet Sunday night", "The week rests tonight"],
  },
  1: {
    morning: ["Monday momentum", "Making moves this Monday", "Strong start this Monday"],
    afternoon: ["Monday grind", "Keeping pace this Monday"],
    evening: ["Monday, handled", "One day down, four to go"],
    night: ["Late Monday focus", "Monday, almost done"],
  },
  2: {
    morning: ["Tuesday traction", "Making strides this Tuesday", "Building steam this Tuesday"],
    afternoon: ["Tuesday tempo", "Steady on this Tuesday"],
    evening: ["Tuesday wins", "Rounding off Tuesday well"],
    night: ["Late Tuesday focus", "Tuesday, quiet and deep"],
  },
  3: {
    morning: ["Midweek might", "Making strides this Wednesday", "Halfway hero this Wednesday"],
    afternoon: ["Wednesday push", "Over the hump today"],
    evening: ["Wednesday winding down", "Hump day, handled"],
    night: ["Late Wednesday calm", "Wednesday, almost there"],
  },
  4: {
    morning: ["Thursday thrust", "Making strides this Thursday", "Almost-Friday energy"],
    afternoon: ["Thursday drive", "Pushing through this Thursday"],
    evening: ["Thursday finish line in sight", "Nearly there this Thursday"],
    night: ["Late Thursday focus", "One more day to the weekend"],
  },
  5: {
    morning: ["Friday focus", "Finish strong this Friday", "Last stretch this Friday"],
    afternoon: ["Friday final lap", "Closing the week strong"],
    evening: ["Friday freedom", "Week, complete"],
    night: ["Friday night wind-down", "You earned tonight"],
  },
  6: {
    morning: ["Saturday slow start", "Easy Saturday morning"],
    afternoon: ["Saturday stride", "Weekend, but make it focused"],
    evening: ["Saturday serenity", "Evening, unhurried"],
    night: ["Saturday night calm", "Rest looks good on you"],
  },
};

function partOfDay(h: number): "morning" | "afternoon" | "evening" | "night" {
  if (h < 5) return "night";
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  if (h < 22) return "evening";
  return "night";
}

export function useGreeting(): string {
  const displayName = useMetaStore((s) => s.displayName);
  const [greeting, setGreeting] = useState("");

  useEffect(() => {
    const build = () => {
      const now = new Date();
      const pool = PARTS[now.getDay()][partOfDay(now.getHours())];
      // stable within the day, varies across days
      const idx = (now.getDate() + now.getMonth()) % pool.length;
      const name = displayName.trim();
      setGreeting(name ? `${pool[idx]}, ${name}.` : `${pool[idx]}.`);
    };
    build();
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") build();
    }, 60_000);
    return () => window.clearInterval(id);
  }, [displayName]);

  return greeting;
}
