import { redis } from "../lib/redis.js";

function expiredPage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="dark light" />
  <title>Code expired · CHOTU</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=JetBrains+Mono:wght@700&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #06070b;
      --ink: #f5f7fb;
      --ink-dim: #c2c8d6;
      --ink-faint: #9aa2b4;
      --line: rgba(255, 255, 255, 0.12);
      --glass: rgba(17, 20, 30, 0.74);
      --sheen: linear-gradient(180deg, rgba(255, 255, 255, 0.07), rgba(255, 255, 255, 0.015) 40%);
      --shadow: 0 50px 100px -40px rgba(0, 0, 0, 0.95), inset 0 1px 0 rgba(255, 255, 255, 0.12);
      --btn-bg: linear-gradient(180deg, #f8f9fc, #dfe3ec);
      --btn-ink: #080a0f;
      --focus: #a6c6ff;
      color-scheme: dark;
    }
    @media (prefers-color-scheme: light) {
      :root {
        --bg: #eef1f7;
        --ink: #0a0d15;
        --ink-dim: #333a4a;
        --ink-faint: #525a6b;
        --line: rgba(10, 14, 24, 0.12);
        --glass: rgba(255, 255, 255, 0.76);
        --sheen: linear-gradient(180deg, rgba(255, 255, 255, 0.8), rgba(255, 255, 255, 0.4) 45%);
        --shadow: 0 40px 90px -40px rgba(20, 30, 60, 0.35), inset 0 1px 0 #fff;
        --btn-bg: linear-gradient(180deg, #161c28, #0a0e16);
        --btn-ink: #f4f7fd;
        --focus: #1b54c9;
        color-scheme: light;
      }
    }
    *, *::before, *::after { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100dvh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--bg);
      color: var(--ink);
      font-family: "Sora", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      text-align: center;
      padding: 24px;
      position: relative;
      overflow-x: hidden;
    }
    body::before,
    body::after {
      content: "";
      position: fixed;
      border-radius: 50%;
      filter: blur(90px);
      opacity: 0.4;
      z-index: 0;
      pointer-events: none;
    }
    body::before {
      width: 60vmax;
      height: 60vmax;
      top: -28vmax;
      left: -18vmax;
      background: radial-gradient(circle, rgba(255, 77, 77, 0.4), transparent 65%);
    }
    body::after {
      width: 60vmax;
      height: 60vmax;
      right: -24vmax;
      bottom: -26vmax;
      background: radial-gradient(circle, rgba(77, 141, 255, 0.38), transparent 65%);
    }
    .box {
      position: relative;
      z-index: 1;
      width: min(100%, 400px);
      background: var(--sheen), var(--glass);
      border: 1px solid var(--line);
      border-radius: 18px;
      padding: 0 28px 32px;
      box-shadow: var(--shadow);
      backdrop-filter: blur(28px) saturate(150%);
      -webkit-backdrop-filter: blur(28px) saturate(150%);
      overflow: hidden;
    }
    .strip {
      height: 3px;
      margin: 0 -28px 30px;
      background: linear-gradient(90deg, #ff4d4d 0 20%, #ff9f1c 20% 40%, #ffd166 40% 60%, #2ee6a8 60% 80%, #4d8dff 80% 100%);
    }
    .eyebrow {
      font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 0.62rem;
      font-weight: 700;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      color: var(--ink-faint);
      margin: 0 0 10px;
    }
    h1 { font-size: 1.5rem; margin: 0 0 10px; letter-spacing: -0.03em; font-weight: 700; }
    p { color: var(--ink-dim); line-height: 1.6; margin: 0; font-size: 0.94rem; }
    a {
      display: inline-block;
      margin-top: 24px;
      padding: 13px 26px;
      background: var(--btn-bg);
      color: var(--btn-ink);
      text-decoration: none;
      border-radius: 10px;
      font-weight: 600;
      font-size: 0.9rem;
      box-shadow: 0 18px 34px -18px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.2);
    }
    a:focus-visible { outline: 2px solid var(--focus); outline-offset: 3px; }
  </style>
</head>
<body>
  <main class="box">
    <div class="strip" aria-hidden="true"></div>
    <p class="eyebrow">CHOTU · One-time links</p>
    <h1>Code expired or used</h1>
    <p>Codes on CHOTU last 10 minutes and can only be opened once. This one is gone.</p>
    <a href="/">Make a new one</a>
  </main>
</body>
</html>`;
}

export default async function handler(req, res) {
  const { code } = req.query;

  if (!code || typeof code !== "string") {
    res.status(404).send(expiredPage());
    return;
  }

  // Force the code from the URL directly to uppercase
  const upperCode = code.trim().toUpperCase();

  try {
    // Atomic burn-after-reading: read and delete in a single Redis command.
    const longUrl = await redis.getdel(upperCode);

    if (!longUrl) {
      res.status(404).send(expiredPage());
      return;
    }

    // Successfully found it! Redirect the browser to the long URL.
    res.writeHead(302, { Location: longUrl });
    res.end();
  } catch (error) {
    console.error("redirect failed:", error);
    res.status(500).send(expiredPage());
  }
}
