#!/usr/bin/env node
/**
 * Generates a scrypt password hash for ADMIN_PASSWORD_HASH.
 *
 * Usage:
 *   npm run hash-password -- "YourStrongPassword"
 */

import crypto from "crypto";

const password = process.argv[2];

if (!password || password.length < 8) {
  console.error('Usage: npm run hash-password -- "YourStrongPassword" (minimum 8 characters)');
  process.exit(1);
}

const salt = crypto.randomBytes(16).toString("hex");
const derived = crypto.scryptSync(password, salt, 64).toString("hex");
console.log(`scrypt:${salt}:${derived}`);
