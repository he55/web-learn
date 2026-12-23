import { gunzipSync } from "node:zlib";

const file = Bun.file("his-service.log.2026-11-13.0.gz");
const buf = await file.arrayBuffer();
const data = gunzipSync(buf);
const text = data.toString("utf-8");
console.log(text);
