// Copy both URLs from the Neon Console (project > Auth, and project > Data API).
// They are public endpoints: access is enforced by row level security.
export const NEON_AUTH_URL = "https://ep-dry-mountain-b27klpe6.neonauth.c-6.eu-central-1.aws.neon.tech/neondb/auth";
export const NEON_DATA_API_URL = "https://ep-dry-mountain-b27klpe6.apirest.c-6.eu-central-1.aws.neon.tech/neondb/rest/v1";

// Job form gate: a Neon Function that checks Cloudflare Turnstile and then files the application.
// Both values are public. While APPLY_GATE_URL is empty the form talks to the database directly (the old way).
export const APPLY_GATE_URL = "https://br-flat-wind-b2u7gudx-applygate.compute.c-6.eu-central-1.aws.neon.tech/";
export const TURNSTILE_SITE_KEY = "0x4AAAAAAG49rCMXJ2dXTefR";
