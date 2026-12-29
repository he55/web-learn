import { gunzipSync } from "bun";

const file = Bun.file("log.gz");
const buf = await file.arrayBuffer();

const buf2 = gunzipSync(buf);

const dec = new TextDecoder();
const text = dec.decode(buf2);

console.log(text);
