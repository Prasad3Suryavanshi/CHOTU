import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";
import * as dotenv from "dotenv";

// Load .env.local for local development only. On Vercel the platform injects
// env vars, and there is no file to read.
if (!process.env.VERCEL) {
  dotenv.config({ path: ".env.local", quiet: true });
}

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

export const hasRedisConfig = Boolean(url && token);

export const redis = new Redis({ url, token });

export const TTL_SECONDS = 300;

export const ratelimit = new Ratelimit({
  redis: redis,
  limiter: Ratelimit.slidingWindow(5, "1 m"),
});
