import assert from "node:assert/strict";
import { scryptSync, timingSafeEqual } from "node:crypto";
import test from "node:test";
import { hashDevelopmentPassword, validateSeedEnvironment } from "../prisma/seed-data";

const development = {
  NODE_ENV: "development",
  ALLOW_DEV_SEED: "true",
  DATABASE_URL: "mysql://dev:dev@localhost:3306/test",
  SEED_DEV_PASSWORD: "password-khusus-test",
};

test("seed menolak produksi, host remote, opt-in kosong, dan password pendek", () => {
  for (const override of [
    { NODE_ENV: "production" },
    { ALLOW_DEV_SEED: "false" },
    { DATABASE_URL: "mysql://dev:dev@remote.example.test/test" },
    { SEED_DEV_PASSWORD: "pendek" },
  ]) assert.throws(() => validateSeedEnvironment({ ...development, ...override }));
  assert.equal(validateSeedEnvironment(development), development.SEED_DEV_PASSWORD);
  assert.equal(validateSeedEnvironment({ ...development, SEED_DEV_PASSWORD: "123qwerty" }), "123qwerty");
});

test("hash password memakai salt acak dan dapat diverifikasi dengan scrypt", () => {
  const first = hashDevelopmentPassword(development.SEED_DEV_PASSWORD);
  const second = hashDevelopmentPassword(development.SEED_DEV_PASSWORD);
  assert.notEqual(first, second);
  const [algorithm, n, r, p, salt, hash] = first.split("$");
  assert.equal(algorithm, "scrypt");
  const derived = scryptSync(development.SEED_DEV_PASSWORD, salt, 64, {
    N: Number(n), r: Number(r), p: Number(p),
  });
  assert.ok(timingSafeEqual(derived, Buffer.from(hash, "hex")));
  assert.ok(!first.includes(development.SEED_DEV_PASSWORD));
});
