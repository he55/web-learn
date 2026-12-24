import fs from "node:fs";
import path from "node:path";

process.chdir("docs/病历图片");

const files = fs
  .globSync("*.*")
  .sort()
  .map((e, i) => ({ file_name: e, new_name: `${i}${path.extname(e)}` }));

for (const item of files) {
  fs.renameSync(item.file_name, item.new_name);
}

process.chdir("..");

const f = Bun.file("1803.html");
let text = await f.text();

for (const item of files) {
  text = text.replaceAll(
    encodeURI(item.file_name),
    `http://his.njbsbdf.com:10011/whbdf/pic/1803/病历图片/${item.new_name}`,
  );
}

await f.write(text);

console.log(files);
console.log(text);
