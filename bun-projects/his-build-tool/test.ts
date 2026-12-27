import fs from "node:fs";
import crypto from "node:crypto";
import { pipeline } from "node:stream/promises";

async function getMd5WithBun(filePath: string) {
  const hasher = new Bun.CryptoHasher("md5");
  const stream = Bun.file(filePath).stream();
  for await (const chunk of stream) {
    hasher.update(chunk);
  }
  return hasher.digest("hex");
}

async function getMd5WithNodejs(filepath: string) {
  const hasher = crypto.createHash("md5");
  const stream = fs.createReadStream(filepath);
  await pipeline(stream, hasher);
  return hasher.digest("hex");
}

async function main() {
  const filepath = "/Users/hwz/Downloads/Claude.dmg";
  console.time("getMd5WithBun");
  await getMd5WithBun(filepath);
  console.timeEnd("getMd5WithBun");

  console.time("getMd5WithNodejs");
  await getMd5WithNodejs(filepath);
  console.timeEnd("getMd5WithNodejs");

  console.log("------------");
}

await main();
await main();
await main();
await main();
