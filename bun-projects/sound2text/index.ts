import { $, argv } from "bun";
import mssql from "mssql";

const args = argv.slice(2);
if (args.length < 2) {
  throw new Error("Invalid args");
}

const [taskCount, taskIndex] = args;

process.chdir("G:\\Data\\recording");

await mssql.connect(
  "server=.;uid=sa;pwd=His5200;database=BSRE;MultipleActiveResultSets=true;TrustServerCertificate=true",
);

async function getData() {
  const result = await mssql.query`
SELECT top (3) id, file_name
FROM RE_VoiceMemo
where manual_upload = 1
  and id%${taskCount}=${taskIndex}
  and text_content is null
order by id desc;
`;

  return result.recordset;
}

async function updateItem(id: number, content: string) {
  const safeStr = content.replaceAll('"', "'");
  const json_content = `[{"speaker":"1","time":"","content":"${safeStr}"}]`;
  await mssql.query`update RE_VoiceMemo set text_content=${content},json_content=${json_content} where id=${id}`;
}

function log(...data: any[]) {
  console.log(
    new Date().toLocaleString(),
    `${taskCount}/${taskIndex}`,
    "--",
    ...data,
  );
}

while (true) {
  log("load...");
  const list = await getData();
  log("count", list.length);

  if (list.length === 0) {
    log("sleep 100s ...");
    await Bun.sleep(100_000);
  }

  for (const item of list) {
    let content: string;
    try {
      log("convert", item.id, item.file_name);

      const res =
        await $`curl -X POST http://192.168.20.73:8000/v1/audio/transcriptions -F "file=@${item.file_name}"`.json();
      content = res.text ?? "undefined";
    } catch {
      content = "err";
    }

    log(content);
    await updateItem(item.id, content);
  }
}
