/**
 * Valores deterministas SOLO para tests unitarios. Nunca se imprimen ni se usan
 * en producción: `getServerEnv()` valida estas mismas variables en runtime.
 */
process.env.DATABASE_URL ??=
  "postgres://postgres:postgres@127.0.0.1:5432/matoba_test?sslmode=disable";
process.env.AUTH_SECRET ??=
  "unit-secret-4c1f9a2e7b6d58f30a92e4c7b1d6f8a35c90e2b47d61f8a3";
process.env.NEXT_PUBLIC_R2_PUBLIC_URL ??= "https://pub-unit.r2.dev";
