const fs = require("node:fs"),
  assert = require("node:assert/strict");
const dir = fs.mkdtempSync("/tmp/portal-");
process.env.PORTAL_DB = dir + "/demo.db";
const { app, db, all } = require("./server");
const server = app.listen(0);
server.keepAliveTimeout = 120000;
async function test() {
  const url = "http://localhost:" + server.address().port + "/api/";
  const login = (name) => {
    const token = crypto.randomUUID();
    db.prepare("insert into sessions values(?,?,?)").run(
      token,
      name + "@example.test",
      Date.now(),
    );
    return "portal=" + token;
  };
  const sessions = await Promise.all(
    Array.from({ length: 100 }, () => login("maya")),
  );
  for (const path of [
    "me",
    "appointments",
    "consultations/SH-1024",
    "reports",
    "reports/1",
    "slots",
    "audit",
    "patients",
  ]) {
    const role =
      path === "audit" ? "privacy" : path === "patients" ? "reception" : null;
    const cookies = role
      ? await Promise.all(sessions.map(() => login(role)))
      : sessions;
    const t = performance.now();
    const times = await Promise.all(
      cookies.map(async (cookie) => {
        const r = await fetch(url + path, { headers: { cookie } });
        assert.equal(r.status, 200);
        await r.json();
        return performance.now() - t;
      }),
    );
    console.log(path, Math.ceil(times.sort((a, b) => a - b)[94]), "ms");
  }
  const start = Date.now();
  const before = all("select * from visits");
  db.exec("begin immediate; create table candidate(v); rollback");
  db.close();
  const old = new (require("node:sqlite").DatabaseSync)(process.env.PORTAL_DB);
  assert.deepEqual(old.prepare("select * from visits").all(), before);
  assert(
    !old.prepare("select 1 from sqlite_master where name='candidate'").get(),
  );
  old.close();
  console.log("Migration rollback and reopen", Date.now() - start, "ms");
}
test().finally(() => server.close());
