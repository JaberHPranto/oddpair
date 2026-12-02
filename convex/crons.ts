import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.daily(
  "delete guests older than 7 days",
  { hourUTC: 21, minuteUTC: 0 }, // 03:00 Asia/Dhaka
  internal.guests.deleteStaleGuests,
  {}
);

export default crons;
