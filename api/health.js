import { redis, hasRedisConfig } from "../lib/redis.js";

// Diagnostic endpoint: tells you whether the Vercel environment has the
// Upstash credentials and whether Redis actually answers.
// Never returns the values of the secrets, only whether they are set.
export default async function handler(req, res) {
  const config = {
    UPSTASH_REDIS_REST_URL: Boolean(process.env.UPSTASH_REDIS_REST_URL),
    UPSTASH_REDIS_REST_TOKEN: Boolean(process.env.UPSTASH_REDIS_REST_TOKEN),
  };

  if (!hasRedisConfig) {
    return res.status(500).json({
      ok: false,
      config,
      error: "Missing UPSTASH_REDIS_REST_URL and/or UPSTASH_REDIS_REST_TOKEN.",
    });
  }

  try {
    const pong = await redis.ping();
    return res.status(200).json({ ok: true, config, redis: pong });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      config,
      error: error?.message || String(error),
      name: error?.name,
    });
  }
}
