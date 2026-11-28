import type { Quote } from "./types";

// 60 original quotes written for Cofus — 15 per category. author kept null:
// nothing here is borrowed, so there is no one to misattribute.
export const QUOTES: Quote[] = [
  // ── Motivational (15) ──
  { content: "Start ugly. Polish later. Starting is the skill.", author: null, category: "motivational" },
  { content: "The timer does not care how you feel. Press play anyway.", author: null, category: "motivational" },
  { content: "Twenty-five honest minutes beat a perfect plan you never run.", author: null, category: "motivational" },
  { content: "Momentum is built one unremarkable session at a time.", author: null, category: "motivational" },
  { content: "You do not need more hours. You need fewer open tabs.", author: null, category: "motivational" },
  { content: "Small daily wins compound into an unfair advantage.", author: null, category: "motivational" },
  { content: "Discipline is just remembering what you actually want.", author: null, category: "motivational" },
  { content: "The work you avoid is usually the work that matters.", author: null, category: "motivational" },
  { content: "Finish the boring rep. That is where the progress hides.", author: null, category: "motivational" },
  { content: "Focus is a muscle. Today is another rep.", author: null, category: "motivational" },
  { content: "One task, one timer, one honest attempt.", author: null, category: "motivational" },
  { content: "Slow is fine. Stopped is the only failure.", author: null, category: "motivational" },
  { content: "Your future self is watching. Give them something to thank you for.", author: null, category: "motivational" },
  { content: "Make the next twenty-five minutes simple and do it.", author: null, category: "motivational" },
  { content: "Done is a decision, not a feeling.", author: null, category: "motivational" },

  // ── Inspirational (15) ──
  { content: "Deep work is a quiet rebellion against a loud world.", author: null, category: "inspirational" },
  { content: "Every focused hour is a vote for the person you are becoming.", author: null, category: "inspirational" },
  { content: "The mind settles where you send it. Send it somewhere worth going.", author: null, category: "inspirational" },
  { content: "Rivers cut through rock not by force but by showing up daily.", author: null, category: "inspirational" },
  { content: "Attention is the rarest form of generosity. Spend it on what you love.", author: null, category: "inspirational" },
  { content: "A calm mind is a creative mind. Protect your quiet.", author: null, category: "inspirational" },
  { content: "Great things are assembled, not born. Place today's piece.", author: null, category: "inspirational" },
  { content: "You are allowed to begin again as many times as it takes.", author: null, category: "inspirational" },
  { content: "The best time to plant focus was years ago. The second best is now.", author: null, category: "inspirational" },
  { content: "Consistency turns ordinary people into extraordinary cases.", author: null, category: "inspirational" },
  { content: "Silence your notifications and the world will still be there after.", author: null, category: "inspirational" },
  { content: "What you practice grows. Practice what you want more of.", author: null, category: "inspirational" },
  { content: "A single candle loses nothing by lighting another.", author: null, category: "inspirational" },
  { content: "The horizon belongs to those who keep walking.", author: null, category: "inspirational" },
  { content: "Build days you do not need to escape from.", author: null, category: "inspirational" },

  // ── Self Care (15) ──
  { content: "Rest is part of the work, not a reward for finishing it.", author: null, category: "selfcare" },
  { content: "You can be productive and still be kind to yourself. Both count.", author: null, category: "selfcare" },
  { content: "Drink water. Unclench your jaw. That is a complete to-do list.", author: null, category: "selfcare" },
  { content: "A break is not quitting. It is maintenance.", author: null, category: "selfcare" },
  { content: "Your worth is not your output. It never was.", author: null, category: "selfcare" },
  { content: "Progress made gently lasts longer than progress made brutally.", author: null, category: "selfcare" },
  { content: "Say no to one thing today so you can say yes to yourself.", author: null, category: "selfcare" },
  { content: "The screen will still be there after you stretch your legs.", author: null, category: "selfcare" },
  { content: "Treat yourself like someone you are responsible for helping.", author: null, category: "selfcare" },
  { content: "Overwhelm is a signal to shrink the task, not yourself.", author: null, category: "selfcare" },
  { content: "You do not have to earn your evening.", author: null, category: "selfcare" },
  { content: "Sleep is the cheapest productivity upgrade there is.", author: null, category: "selfcare" },
  { content: "Feeling behind is not the same as being behind.", author: null, category: "selfcare" },
  { content: "Small comforts are allowed mid-journey, not only at the destination.", author: null, category: "selfcare" },
  { content: "Breathe in for four, out for six. Now look how capable you are.", author: null, category: "selfcare" },

  // ── Gratitude (15) ──
  { content: "Someone is wishing for the ordinary morning you are living.", author: null, category: "gratitude" },
  { content: "List three things that went right. Start with the light in the window.", author: null, category: "gratitude" },
  { content: "The ability to focus is a gift. Use it on something you care about.", author: null, category: "gratitude" },
  { content: "Thank the version of you that showed up today.", author: null, category: "gratitude" },
  { content: "Gratitude turns what you have into what you need.", author: null, category: "gratitude" },
  { content: "A grateful mind finishes the timer with a lighter heart.", author: null, category: "gratitude" },
  { content: "This quiet hour is a luxury. Spend it deliberately.", author: null, category: "gratitude" },
  { content: "Notice one small comfort and let it be enough for a moment.", author: null, category: "gratitude" },
  { content: "The people who believe in you deserve your effort today.", author: null, category: "gratitude" },
  { content: "Even the difficult days are teaching you something you will use.", author: null, category: "gratitude" },
  { content: "Appreciate the tool in your hand: an unfixed mind and open time.", author: null, category: "gratitude" },
  { content: "End the day by naming one thing you are glad happened.", author: null, category: "gratitude" },
  { content: "You woke up with another blank page. What a gift.", author: null, category: "gratitude" },
  { content: "The tea is warm, the room is safe, the timer is ready. Good.", author: null, category: "gratitude" },
  { content: "Count the people, not the tasks. You are richer than you think.", author: null, category: "gratitude" },
];

/**
 * Deterministic quote for a given local day: stable all day, rotates at midnight,
 * filtered by category. dayKey = YYYY-MM-DD.
 */
export function quoteForDay(dayKey: string, category: "all" | Quote["category"]): Quote {
  const pool = category === "all" ? QUOTES : QUOTES.filter((q) => q.category === category);
  let h = 2166136261;
  for (let i = 0; i < dayKey.length; i++) {
    h ^= dayKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return pool[Math.abs(h) % pool.length];
}
