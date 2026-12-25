import { generateKeyPairSync, sign } from "node:crypto";
import { createServer } from "node:http";
import { google, googleClientId } from "./settings.mjs";

const { publicKey, privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
});

export const googleKey = publicKey.export({ type: "spki", format: "pem" });

function makeToken(person) {
  const now = Math.floor(Date.now() / 1000);
  const text = [
    { alg: "RS256", kid: "test", typ: "JWT" },
    {
      iss: "https://accounts.google.com",
      aud: googleClientId,
      iat: now,
      exp: now + 3600,
      email_verified: true,
      ...person,
    },
  ]
    .map((part) => Buffer.from(JSON.stringify(part)).toString("base64url"))
    .join(".");
  const signature = sign("RSA-SHA256", Buffer.from(text), privateKey);
  return `${text}.${signature.toString("base64url")}`;
}

export function openGoogle() {
  createServer((request, response) => {
    const { searchParams } = new URL(request.url, google);
    response.end(makeToken(Object.fromEntries(searchParams)));
  }).listen(new URL(google).port, "127.0.0.1");
}
