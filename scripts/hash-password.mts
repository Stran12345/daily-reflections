// One-time setup: turns your password into the two values for .env.local and Vercel.
// Run with: npm run hash-password -- "your password"
import { randomBytes } from "node:crypto";
import { hashPassword } from "../lib/auth/password.ts";

const password = process.argv[2];
if (!password) {
  console.error('Usage: npm run hash-password -- "your password"');
  process.exit(1);
}

console.log(`APP_PASSWORD_HASH=${await hashPassword(password)}`);
console.log(`SESSION_SECRET=${randomBytes(32).toString("base64url")}`);
