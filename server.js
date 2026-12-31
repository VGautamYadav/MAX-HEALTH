const express = require("express"),
  crypto = require("node:crypto");
const db = new (require("node:sqlite").DatabaseSync)(
  process.env.PORTAL_DB || "portal.db",
);
const run = (q, ...p) => db.prepare(q).run(...p),
  one = (q, ...p) => db.prepare(q).get(...p),
  all = (q, ...p) => db.prepare(q).all(...p);
const id = () => crypto.randomUUID(),
  hash = (s, salt) => crypto.scryptSync(s, salt, 32).toString("hex");
const app = express();
module.exports = { app, db, one, run, all };
db.exec(`pragma journal_mode=WAL; pragma busy_timeout=5000; pragma foreign_keys=ON;
create table if not exists patients(pid integer primary key,name,email);
create table if not exists users(email text primary key,role,pid integer unique references patients,salt,password);
create table if not exists sessions(token primary key,email,last);
create table if not exists audit(time,actor,path,decision);
create table if not exists proofs(email,kind,code,expires);
create table if not exists notices(email,time,message);
create table if not exists referrals(email,time);
create table if not exists doctors(doc integer primary key,doctor,specialty,location);
create table if not exists slots(slot integer primary key,doc integer references doctors,start integer,unique(doc,start));
create table if not exists blocks(slot integer primary key references slots);
create table if not exists visits(ref text primary key,slot integer unique references slots,pid integer references patients,actor,request,status,unique(actor,request));
create table if not exists reports(report integer primary key,pid,type,date,body,released);
create trigger if not exists overlap before insert on visits when exists
(select 1 from slots a join slots b on a.doc=b.doc join visits v on b.slot=v.slot where a.slot=new.slot and abs(a.start-b.start)<1800000)
or exists(select 1 from blocks where slot=new.slot)
begin select raise(abort,'Unavailable'); end;`);
function user(email, role, pid, password = "Garden!2026") {
  const salt = id();
  run(
    "insert into users values(?,?,?,?,?)",
    email,
    role,
    pid,
    salt,
    hash(password, salt),
  );
}
if (!one("select 1 from users")) {
  db.exec("begin immediate");
  ["Maya Chen", "Sam Reed", "Ari Park"].forEach((name, i) => {
    const email = ["maya", "sam", "ari"][i] + "@example.test";
    run("insert into patients values(?,?,?)", i + 1, name, email);
    if (i < 2) user(email, "Patient", i + 1);
  });
  for (const role of ["Reception", "Scheduling", "Privacy"])
    user(role.toLowerCase() + "@example.test", role, null);
  for (const [email, kind, code] of [["maya", "recover", "726104"]])
    run(
      "insert into proofs values(?,?,?,?)",
      email + "@example.test",
      kind,
      code,
      Date.now() + 86400000,
    );
  [
    ["Dr. Lena Morris", "General medicine", "Room 204"],
    ["Dr. Noah Patel", "Cardiology", "Room 301"],
    ["Dr. Elise Kim", "Dermatology", "Room 112"],
  ].forEach((d, i) => {
    run("insert into doctors values(?,?,?,?)", i + 1, ...d);
    for (let day = 1; day <= 21; day++)
      for (let h = 18; h < 34; h++)
        if (h < 24 || h >= 26)
          run(
            "insert into slots(doc,start) values(?,?)",
            i + 1,
            (Math.floor(Date.now() / 86400000) + day) * 86400000 + h * 1800000,
          );
  });
  run(
    "insert into visits values('SH-1024',4,1,'seed','1','Confirmed'),('SH-1025',7,2,'seed','2','Confirmed')",
  );
  run(
    "insert into reports values(1,1,'Complete blood count',date('now','-2 days'),'Hemoglobin 13.8 g/dL · Platelets 245 × 10⁹/L',1),(2,1,'Lipid panel',date('now'),'Pending',0),(3,2,'Blood glucose',date('now'),'92 mg/dL',1),(4,1,'Thyroid function',date('now','-8 days'),'TSH 2.1 mIU/L',1)",
  );
  db.exec("commit");
}
// Synthetic consultation prices in whole Indian rupees. Freeze the price at booking.
db.exec(`BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS fees(doc INTEGER PRIMARY KEY REFERENCES doctors, rate INTEGER NOT NULL CHECK(rate>0));
INSERT OR IGNORE INTO fees VALUES(1,500),(2,1200),(3,800);
CREATE TABLE IF NOT EXISTS charges(ref TEXT PRIMARY KEY REFERENCES visits,fee INTEGER NOT NULL CHECK(fee>0),receipt TEXT UNIQUE,paidAt INTEGER);
INSERT OR IGNORE INTO charges(ref,fee) SELECT ref,rate FROM visits JOIN slots USING(slot) JOIN fees USING(doc);
CREATE TRIGGER IF NOT EXISTS quote_visit AFTER INSERT ON visits BEGIN
 INSERT INTO charges(ref,fee) VALUES(new.ref,(SELECT rate FROM slots JOIN fees USING(doc) WHERE slot=new.slot));
END;
COMMIT;`);
app.use(express.json({ limit: "4kb" }));
function check(ok, status = 403, message = "Access denied.") {
  if (!ok) throw Object.assign(new Error(message), { status });
}
const partitionOptions = {
  secure: true,
  httpOnly: true,
  sameSite: "none",
  partitioned: true,
  path: "/",
};
app.use("/api", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const path = req.path,
    post = req.method === "POST",
    b = req.body || {},
    transport = req.get("X-Portal-Session"),
    partitionCookie =
      req.headers.cookie?.match(/(?:^|; *)__Host-portalEmbed=([\w-]+)/)?.[1] ||
      "",
    token =
      transport === "partitioned"
        ? partitionCookie
        : (transport ??
          (req.headers.cookie?.match(/(?:^|; *)portal=([\w-]+)/)?.[1] || ""));
  let actor = "anonymous";
  try {
    let candidate;
    let signup;
    if (post && path === "/register") {
      const name =
        typeof b.name === "string" ? b.name.trim().replace(/\s+/g, " ") : "";
      const email =
        typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
      check(
        name.length > 0 && name.length <= 80 && /\p{L}/u.test(name),
        400,
        "Enter your full name.",
      );
      check(
        email.length <= 254 && /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email),
        400,
        "Enter a valid email address.",
      );
      check(
        typeof b.password === "string" &&
          b.password.trim().length >= 8 &&
          b.password.length <= 128,
        400,
        "Use 8 to 128 characters for your password.",
      );
      check(b.password === b.confirmPassword, 400, "Passwords do not match.");
      const salt = id();
      const password = (
        await require("node:util").promisify(crypto.scrypt)(
          b.password,
          salt,
          32,
        )
      ).toString("hex");
      signup = { name, email, salt, password };
    }
    if (post && path === "/login" && typeof b.password === "string") {
      const email = String(b.email).trim().toLowerCase();
      const salt =
        one("select salt from users where email=?", email)?.salt || id();
      candidate = (
        await require("node:util").promisify(crypto.scrypt)(
          b.password,
          salt,
          32,
        )
      ).toString("hex");
    }
    db.exec("begin immediate");
    const now = Date.now();
    check(post ? req.is("application/json") : req.method === "GET");
    const u = one(
      "select * from sessions join users using(email) where token=? and last>?",
      token,
      now - 900000,
    );
    actor = u?.email || actor;
    function action() {
      if (signup) {
        const { name, email, salt, password } = signup;
        // Unverified enrollment must never claim a pre-existing medical record.
        check(
          !one(
            "select 1 from users where email=? union all select 1 from patients where email=? limit 1",
            email,
            email,
          ),
          409,
          "This email is already in use. Sign in or contact hospital records.",
        );
        const pid = run(
          "insert into patients(name,email) values(?,?)",
          name,
          email,
        ).lastInsertRowid;
        run(
          "insert into users values(?,'Patient',?,?,?)",
          email,
          pid,
          salt,
          password,
        );
        return {};
      }
      if (post && ["/login", "/recover"].includes(path)) {
        const email = String(b.email).trim().toLowerCase(),
          pw = b.password;
        check(
          typeof pw === "string" && pw.length >= 8,
          400,
          "Use at least eight characters.",
        );
        const account = one("select * from users where email=?", email);
        if (path === "/login") {
          check(
            account && candidate === account.password,
            403,
            "Check your email and password.",
          );
          const t = id();
          run("insert into sessions values(?,?,?)", t, email, now);
          if (transport === "partitioned") {
            res.cookie("__Host-portalEmbed", t, partitionOptions);
            return {};
          }
          // Cookie-free fallback for browsers that reject partitioned cookies.
          if (req.get("X-Portal-Session") === "start") return { session: t };
          res.cookie("portal", t, {
            httpOnly: true,
            sameSite: "strict",
            secure: req.secure || req.headers["x-forwarded-proto"] === "https",
          });
          return {};
        }
        const proof = one(
          "select * from proofs where email=? and kind=? and code=? and expires>?",
          email,
          path.slice(1),
          String(b.code),
          now,
        );
        check(proof && account, 403, "Invalid or expired verification code.");
        const salt = id();
        run(
          "update users set salt=?,password=? where email=?",
          salt,
          hash(pw, salt),
          email,
        );
        run("delete from sessions where email=?", email);
        run(
          "insert into notices values(?,?,'Your password was reset. Contact support if this was unexpected.')",
          email,
          now,
        );
        run(
          "delete from proofs where email=? and kind=?",
          email,
          path.slice(1),
        );
        return {};
      }
      check(u, 401, "Sign in to continue.");
      run("update sessions set last=? where token=?", now, token);
      const { role, pid, email } = u,
        patient = role === "Patient";
      if (post && path === "/logout") {
        run("delete from sessions where token=?", token);
        if (transport === "partitioned")
          res.clearCookie("__Host-portalEmbed", partitionOptions);
        if (!transport) res.clearCookie("portal");
        return {};
      }
      if (!post && path === "/me")
        return {
          email,
          role,
          name: one("select name from patients where pid=?", pid)?.name,
          notice: one(
            "select message from notices where email=? order by time desc",
            email,
          )?.message,
        };
      if (!post && path === "/audit" && role === "Privacy")
        return all(
          "select rowid as cursor,* from audit where rowid < ? order by rowid desc limit 50",
          Number(req.query.before) || Number.MAX_SAFE_INTEGER,
        );
      const visits =
        "select ref,doctor,specialty,start,status,location,fee,receipt,paidAt from visits join charges using(ref) join slots using(slot) join doctors using(doc)";
      if (patient && !post && path.startsWith("/consultations/")) {
        const visit = one(
          visits + " where pid=? and ref=?",
          pid,
          path.split("/")[2],
        );
        check(visit);
        return visit;
      }
      const reception = role === "Reception",
        staff = role === "Scheduling";
      if (post && path === "/demo-payment") {
        const ref = b.ref;
        check(typeof ref === "string" && (patient || reception));
        const visit = one(
          "select pid, actor from visits where ref=? and status='Confirmed'",
          ref,
        );
        check(visit && (patient ? visit.pid === pid : visit.actor === email));
        run(
          "update charges set receipt=?,paidAt=? where ref=? and receipt is null",
          "DEMO-" + id().slice(0, 8).toUpperCase(),
          now,
          ref,
        );
        return one(visits + " where ref=?", ref);
      }
      if (!post && patient && path === "/appointments")
        return all(visits + " where pid=? order by start", pid);
      if (!post && reception && path === "/patients")
        return all("select pid,name from patients");
      if (patient || reception || staff) {
        if (!post && path === "/slots")
          return all(
            `select s.slot,start,doctor,specialty,rate as fee,blocks.slot is not null as blocked from slots s join doctors using(doc) join fees using(doc) left join blocks using(slot) left join visits using(slot) where start>? and visits.slot is null and (? or blocks.slot is null) order by start,doc`,
            now,
            +staff,
          );
        if (post) {
          const { slot, request } = b;
          const booking = path === "/book" && !staff;
          check(booking || (staff && ["/block", "/unblock"].includes(path)));
          const owner = patient ? pid : b.pid;
          if (booking) {
            check(
              typeof request === "string" &&
                request.length > 0 &&
                request.length <= 100,
            );
            const prev = one(
              "select * from visits where actor=? and request=?",
              email,
              request,
            );
            if (prev) {
              check(
                prev.slot === slot && prev.pid === owner,
                409,
                "Request already used.",
              );
              return one(visits + " where ref=?", prev.ref);
            }
            check(
              Number.isInteger(owner) &&
                one("select pid from patients where pid=?", owner),
            );
          }
          check(
            Number.isInteger(slot) &&
              one("select * from slots where slot=? and start>?", slot, now) &&
              !one("select * from visits where slot=?", slot),
            409,
            "Slot unavailable. Choose another time.",
          );
          if (path === "/unblock") {
            run("delete from blocks where slot=?", slot);
            return {};
          }
          check(
            !one("select * from blocks where slot=?", slot),
            409,
            "Slot blocked. Choose another time.",
          );
          if (staff) {
            run("insert into blocks values(?)", slot);
            return {};
          }
          const ref = "SH-" + id().slice(0, 8).toUpperCase();
          run(
            "insert into visits values(?,?,?,?,?,'Confirmed')",
            ref,
            slot,
            owner,
            email,
            request,
          );
          return one(visits + " where ref=?", ref);
        }
      }
      if (patient && !post) {
        if (path === "/reports")
          return all(
            "select report,type,date from reports where pid=? and released=1 order by date desc",
            pid,
          );
        if (path.startsWith("/reports/")) {
          const report = one(
            "select type,date,body from reports where pid=? and released=1 and report=?",
            pid,
            path.split("/")[2],
          );
          check(report);
          return report;
        }
      }
      // routes
      check(false);
    }
    const data = action();
    run(
      "insert into audit values(?,?,?,?)",
      now,
      actor,
      path,
      data.error ? "Denied" : "Allowed",
    );
    db.exec("commit");
    res.status(data.error ? 403 : 200).json(data);
  } catch (e) {
    if (db.isTransaction) db.exec("rollback");
    run("insert into audit values(?,?,?,?)", Date.now(), actor, path, "Denied");
    res
      .status(e.status || 500)
      .json({ error: e.status ? e.message : "Unable to complete request." });
  }
});
app.get("/register", (_req, res) =>
  res.sendFile(require("node:path").join(__dirname, "public", "index.html")),
);
app.use(express.static("public"));
if (require.main === module) app.listen(process.env.PORT || 3000);
