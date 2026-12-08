# Dark glass UI with Motion One from a CDN

CHOTU's frontend is a static page served by Vercel with no build step. We replaced the light polaroid look with a dark glass aesthetic and adopted Motion One (pinned `15.0.1`, loaded as a UMD global from jsDelivr) for the tab indicator, code reveal, copy stamp, and error shake.

We load Motion One from a CDN rather than npm because adding a bundler would change how the project is built and deployed for a single, small page. The UI degrades gracefully: if the CDN is unavailable, or the visitor prefers reduced motion, state changes still happen instantly through CSS. The five-color polaroid spectrum is retained as the brand accent on the header strip, focus rings, and timer.

## Considered Options

- **Vanilla CSS + Web Animations API** — smallest footprint, but more hand-written sequencing for stagger/spring effects.
- **npm + bundler** — better caching and integrity guarantees, at the cost of introducing a build step to a project that currently deploys static files directly.
- **Other animation libraries (GSAP, Anime.js)** — heavier than needed for four small interactions.
