import crypto from "node:crypto";
import { config } from "../config.js";

const ITERATIONS = 120000;
const KEY_LENGTH = 64;
const DIGEST = "sha512";

export function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto
    .pbkdf2Sync(password, salt, ITERATIONS, KEY_LENGTH, DIGEST)
    .toString("hex");
  return `pbkdf2_${DIGEST}$${ITERATIONS}$${salt}$${hash}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.startsWith("pbkdf2_")) return false;
  const [algorithm, iterationsRaw, salt, expected] = storedHash.split("$");
  const digest = algorithm.replace("pbkdf2_", "");
  const derived = crypto
    .pbkdf2Sync(password, salt, Number(iterationsRaw), expected.length / 2, digest)
    .toString("hex");
  return crypto.timingSafeEqual(Buffer.from(derived), Buffer.from(expected));
}

export function createSessionToken() {
  return crypto.randomBytes(32).toString("base64url");
}

export function signValue(value) {
  return crypto
    .createHmac("sha256", config.sessionSecret)
    .update(value)
    .digest("base64url");
}

export function makeSignedToken(value) {
  return `${value}.${signValue(value)}`;
}

export function readSignedToken(token) {
  if (!token || !token.includes(".")) return null;
  const [value, signature] = token.split(".");
  const expected = signValue(value);
  if (
    expected.length !== signature.length ||
    !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
  ) {
    return null;
  }
  return value;
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role
  };
}
