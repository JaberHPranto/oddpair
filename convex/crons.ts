import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.daily(
  "delete guests older than 7 days",
  { hourUTC: 21, minuteUTC: 0 }, // 03:00 Asia/Dhaka
  internal.guests.deleteStaleGuests,
  {}
);

crons.daily(
  "open the new month for credits and the AI budget",
  { hourUTC: 18, minuteUTC: 0 }, // 00:00 Asia/Dhaka
  internal.credits.monthlyTick,
  {}
);

export default crons;
