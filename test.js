process.env.PORTAL_DB = ":memory:";
const { app, db, run, one } = require("./server"),
  request = require("supertest"),
  assert = require("node:assert/strict");
const api = request(app);
const credentials = (name, password = "Garden!2026") => ({
  email: name + "@example.test",
  password,
});
async function login(name, password) {
  const a = request.agent(app);
  await a.post("/api/login").send(credentials(name, password)).expect(200);
  return a;
}
async function test() {
  const old = await login("maya"),
    privacy = await login("privacy");
  const embedded = await api
    .post("/api/login")
    .set("X-Portal-Session", "start")
    .send(credentials("sam"))
    .expect(200);
  assert(!embedded.headers["set-cookie"]);
  const token = embedded.body.session;
  assert(token);
  const tab = (req) => req.set("X-Portal-Session", token);
  assert.equal(
    (await tab(old.get("/api/me")).expect(200)).body.email,
    "sam@example.test",
  );
  await tab(api.get("/api/reports/1")).expect(403);
  await tab(api.get("/api/audit")).expect(403);
  await tab(api.post("/api/logout").send({})).expect(200);
  await tab(old.get("/api/me")).expect(401);
  await tab(api.post("/api/book").send({})).expect(401);
  assert.equal(
    (await old.get("/api/me").expect(200)).body.email,
    "maya@example.test",
  );
  await old.get("/api/audit").expect(403);
  await privacy.get("/api/audit").expect(200);
  await old.post("/api/logout").send({}).expect(200);
  await old.get("/api/me").expect(401);
  await old.post("/api/book").send({}).expect(401);
  const expired = await login("sam");
  run(
    "update sessions set last=? where email=?",
    Date.now() - 900000,
    "sam@example.test",
  );
  await expired.get("/api/me").expect(401);
  const stale = await login("maya");
  const reset = (code) =>
    api
      .post("/api/recover")
      .send({ ...credentials("maya", "Changed!1"), code });
  await reset("wrong").expect(403);
  await reset("726104").expect(200);
  await stale.get("/api/me").expect(401);
  assert(one("select * from notices"));
  const maya = await login("maya", "Changed!1"),
    sam = await login("sam");
  console.log("Auth, recovery, inactivity, audit passed");
  const profile = {
    ...credentials("alex"),
    name: "Alex Lane",
    confirmPassword: "Garden!2026",
    role: "Privacy",
    pid: 1,
  };
  const register = (fields = {}) =>
    api.post("/api/register").send({ ...profile, ...fields });
  for (const fields of [
    { name: " " },
    { email: "bad" },
    { confirmPassword: "Mismatch!" },
    { password: "short" },
  ])
    await register(fields).expect(400);
  await register({ email: "ari@example.test" }).expect(409);
  await register({ email: "MAYA@example.test" }).expect(409);
  const responses = await Promise.all([register(), register()]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
  const alex = await login("alex");
  assert.equal((await alex.get("/api/me")).body.role, "Patient");
  assert.deepEqual((await alex.get("/api/appointments")).body, []);
  assert.deepEqual((await alex.get("/api/reports")).body, []);
  await alex.get("/api/audit").expect(403);
  await alex.get("/api/consultations/SH-1024").expect(403);
  await sam.get("/api/consultations/SH-1024").expect(403);
  run("update doctors set location='Room 42' where doc=1");
  assert.equal(
    (await maya.get("/api/consultations/SH-1024")).body.location,
    "Room 42",
  );
  console.log("Registration and consultation passed");
  db.exec(
    "create trigger fail before insert on visits begin select raise(abort,'storage failure'); end",
  );
  await maya.post("/api/book").send({ slot: 1, request: "failed" }).expect(500);
  assert(!one("select 1 from visits where slot=1"));
  db.exec("drop trigger fail");
  const desk = await login("reception"),
    staff = await login("scheduling");
  const book = (a, slot, request) =>
    a.post("/api/book").send({ pid: 1, slot, request });
  const block = (a, slot) => a.post("/api/block").send({ slot });
  await block(maya, 1).expect(403);
  await block(staff, 4).expect(409);
  await block(staff, 1).expect(200);
  assert(!(await maya.get("/api/slots")).body.some((s) => s.slot === 1));
  await book(maya, 1, "x").expect(409);
  await staff.post("/api/unblock").send({ slot: 1 }).expect(200);
  const [a, b] = await Promise.all([book(maya, 1, "x"), book(desk, 1, "y")]);
  assert.deepEqual([a.status, b.status].sort(), [200, 409]);
  const save = await book(desk, 2, "z").expect(200);
  assert.deepEqual((await book(desk, 2, "z")).body, save.body);
  assert.equal(
    (await maya.get("/api/appointments")).body.filter(
      (x) => x.ref === save.body.ref,
    ).length,
    1,
  );
  assert.equal((await sam.get("/api/appointments")).body.length, 1);
  await sam.get("/api/appointments/1").expect(403);
  const pay = (agent, ref) =>
    agent.post("/api/demo-payment").send({ ref, fee: 1 });
  assert.equal(save.body.fee, 500);
  assert.deepEqual(
    [...new Set((await maya.get("/api/slots")).body.map((x) => x.fee))].sort(
      (a, b) => a - b,
    ),
    [500, 800, 1200],
  );
  for (const denied of [sam, privacy, staff])
    await pay(denied, save.body.ref).expect(403);
  await pay(desk, "SH-1024").expect(403);
  await pay(old, save.body.ref).expect(401);
  const [first, again] = await Promise.all([
    pay(maya, save.body.ref).expect(200),
    pay(desk, save.body.ref).expect(200),
  ]);
  assert.match(first.body.receipt, /^DEMO-/);
  assert.deepEqual(again.body, first.body);
  assert.equal(first.body.fee, 500);
  assert.equal(
    (await maya.get("/api/consultations/" + save.body.ref)).body.receipt,
    first.body.receipt,
  );
  console.log(
    "Fee schedule, payment permissions and duplicate protection passed",
  );
  const race = await Promise.all([book(desk, 3, "r"), block(staff, 3)]);
  assert.deepEqual(race.map((x) => x.status).sort(), [200, 409]);
  console.log("Scheduling and booking passed");
  assert.equal((await maya.get("/api/reports")).body.length, 2);
  await maya.get("/api/reports/1").expect(200);
  await maya.get("/api/reports/2").expect(403);
  await sam.get("/api/reports/1").expect(403);
  assert(
    one("select * from audit where path='/reports/1' and decision='Denied'"),
  );
  console.log("Reports passed");
  if (!process.env.STRESS) return;
  const server = app.listen(0);
  server.keepAliveTimeout = 120000;
  try {
    const url = "http://localhost:" + server.address().port + "/api/";
    const cookies = await Promise.all(
      ["maya", "reception", "sam"].map(
        async (n) =>
          (
            await request(server)
              .post("/api/login")
              .send(credentials(n, n === "maya" ? "Changed!1" : undefined))
          ).headers["set-cookie"][0].split(";")[0],
      ),
    );
    async function call(i, path, data) {
      const response = await fetch(url + path, {
        method: data ? "POST" : "GET",
        headers: { cookie: cookies[i], "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return [response.status, await response.json()];
    }
    for (let i = 0; i < 1000; i++) {
      const slot = 10000 + i;
      run(
        "insert into slots values(?,1,?)",
        slot,
        Date.now() + 5000000000 + i * 1800000,
      );
      const results = await Promise.all(
        Array.from({ length: 10 }, (_, j) =>
          call(j % 2, "book", { slot, pid: 1, request: slot + "-" + j }),
        ),
      );
      const wins = results.filter((r) => r[0] === 200);
      assert.equal(wins.length, 1);
      assert.equal(results.filter((r) => r[0] === 409).length, 9);
      const row = one(
        "select ref,doctor,start from visits join slots using(slot) join doctors using(doc) where slot=?",
        slot,
      );
      for (const key in row) assert.equal(wins[0][1][key], row[key]);
      const denied = await call(
        2,
        ["reports/1", "consultations/SH-1024", "appointments/1", "register"][
          i % 4
        ],
        i % 4 === 3 ? { ...profile, email: "maya@example.test" } : undefined,
      );
      assert.equal(denied[0], i % 4 === 3 ? 409 : 403);
      assert.deepEqual(Object.keys(denied[1]), ["error"]);
    }
    console.log("1000 races, confirmations and denials passed");
  } finally {
    server.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
