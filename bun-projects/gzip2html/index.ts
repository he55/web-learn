import sql from "mssql";
import { gunzipSync } from "node:zlib";

const config = {
  user: "his",
  password: "His5200",
  server: "jxdb2",
  database: "FZZK",
  options: {
    encrypt: false,
    trustServerCertificate: true,
  },
};

const pool = await sql.connect(config);

try {
  const result = await pool.request().query`
select *
from D_Document
where HTML_GZIP is not null
order by Id;`;

  const len = result.recordset.length;
  let i = 0;

  for (const record of result.recordset) {
    const buffer = gunzipSync(record.HTML_GZIP);
    const html = buffer.toString("utf8");
    await pool.request()
      .query`update D_Document set HTML=${html} where Id=${record.Id}`;
    console.log(++i, "/", len);
  }
} finally {
  await pool.close();
}
