import { compare, hash, hashSync } from "bcryptjs";

export const BCRYPT_COST = 12;

// Comparación "dummy" para que un email inexistente tarde similar a uno real.
const DUMMY_HASH = hashSync("dummy-password-matoba", BCRYPT_COST);

export async function hashPassword(plain: string) {
  return hash(plain, BCRYPT_COST);
}

export async function verifyPassword(plain: string, hashed: string) {
  return compare(plain, hashed);
}

export async function verifyPasswordDummy(plain: string) {
  return compare(plain, DUMMY_HASH);
}
