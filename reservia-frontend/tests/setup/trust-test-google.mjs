import { createRequire } from "node:module";
import { join } from "node:path";

const load = createRequire(join(process.cwd(), "package.json"));
const { OAuth2Client } = load("google-auth-library");

OAuth2Client.prototype.getFederatedSignonCertsAsync = async () => ({
  certs: { test: process.env.GOOGLE_TEST_KEY },
});
