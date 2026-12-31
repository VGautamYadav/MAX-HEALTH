import React, { useState as state, useEffect as effect } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Activity,
  Clock3,
  Stethoscope,
  ArrowUpRight,
  CalendarPlus,
  LoaderCircle,
  ArrowLeft,
  UsersRound,
  FlaskConical,
  Droplets,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  CalendarDays,
  FileText,
  LogOut,
  CheckCircle2,
  ChevronDown,
  KeyRound,
  UserRound,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./style.css";
const date = (s) =>
  new Date(s).toLocaleDateString("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const time = (s) => new Date(s).toISOString().slice(11, 16);
const brand = (
  <div className="brand">
    <span>
      <svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">
        {[0, 90, 180, 270].map((angle) => (
          <path
            key={angle}
            transform={"rotate(" + angle + " 20 20)"}
            d="M19 19H3a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h7V3a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2Z"
          />
        ))}
      </svg>
    </span>
    MAX HEALTH
  </div>
);
let last = Date.now();
const storageKey = "max-health.session";
let tabSession = "";
try {
  tabSession = sessionStorage.getItem(storageKey) || "";
} catch {}
function saveSession(value) {
  tabSession = value;
  try {
    if (value) sessionStorage.setItem(storageKey, value);
    else sessionStorage.removeItem(storageKey);
  } catch {
    // In storage-restricted frames the session lasts until reload.
  }
}
const preview =
  window.self !== window.top ||
  location.hostname.endsWith(".preview.chatgpt.site") ||
  location.hostname.endsWith("--preview.chatgpt.site");
async function api(path, data, tabLogin = false) {
  const headers = {};
  if (path === "login") {
    if (tabLogin) headers["X-Portal-Session"] = "start";
    else if (preview) headers["X-Portal-Session"] = "partitioned";
  } else if (tabSession || preview)
    headers["X-Portal-Session"] = tabSession || "partitioned";
  if (data) headers["Content-Type"] = "application/json";
  const r = await fetch("/api/" + path, {
    method: data ? "POST" : "GET",
    headers,
    body: data ? JSON.stringify(data) : undefined,
    cache: "no-store",
    redirect: "error",
  });
  if (r.status === 401) {
    saveSession("");
    window.dispatchEvent(new Event("expired"));
  }
  const result = await r.json();
  if (!r.ok) throw Object.assign(Error(result.error), { status: r.status });
  if (path === "login") saveSession(result.session || "");
  if (path === "logout") saveSession("");
  last = Date.now();
  return result;
}
function Intro() {
  const [slide, move] = state(0);
  const slides = [
    ["Your health,", "in good hands."],
    ["Every visit,", "on your terms."],
    ["Your records,", "within reach."],
  ];
  const [first, second] = slides[slide];
  return (
    <aside>
      <img src="/hospital.svg" alt="" />
      {brand}
      <div className="intro">
        <h1 key={slide}>
          {first}
          <br />
          <em>{second}</em>
        </h1>
        <div className="controls">
          <button
            aria-label="Previous slide"
            onClick={() => move((slide + 2) % 3)}
          >
            <ArrowLeft />
          </button>
          <button aria-label="Next slide" onClick={() => move((slide + 1) % 3)}>
            <ArrowRight />
          </button>
          <div className="progress">
            0{slide + 1}
            <span>
              <i style={{ width: ((slide + 1) * 100) / 3 + "%" }} />
            </span>
            03
          </div>
        </div>
      </div>
    </aside>
  );
}
function Week({ visits, read }) {
  const [offset, shift] = state(0);
  const start =
    Math.floor(Date.now() / 86400000) * 86400000 + offset * 604800000;
  return (
    <section className="week panel" aria-label="Appointments in UTC">
      <div className="line">
        <h3 aria-live="polite">
          {new Intl.DateTimeFormat("en-US", {
            month: "short",
            year: "numeric",
            timeZone: "UTC",
          }).formatRange(new Date(start), new Date(start + 6 * 86400000))}
        </h3>
        <div className="weeknav">
          <button aria-label="Previous week" onClick={() => shift(offset - 1)}>
            <ArrowLeft />
          </button>
          <button onClick={() => shift(0)}>Today</button>
          <button aria-label="Next week" onClick={() => shift(offset + 1)}>
            <ArrowRight />
          </button>
        </div>
      </div>
      <div className="days">
        {Array.from({ length: 7 }, (_, i) => {
          const d = start + i * 86400000;
          const visitsToday = visits.filter((x) => date(x.start) === date(d));
          return (
            <div
              key={d}
              className={
                (!offset && !i ? "today " : "") +
                (visitsToday.length ? "hasVisit" : "")
              }
            >
              <span>{date(d).slice(0, 3)}</span>
              <b>{new Date(d).getUTCDate()}</b>
              {visitsToday.map((x) => (
                <button
                  key={x.ref}
                  aria-label={
                    x.doctor + " " + date(d) + " " + time(x.start) + " UTC"
                  }
                  onClick={() => read(x)}
                >
                  {time(x.start)}
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
function Login({ refresh }) {
  const [mode, set] = state(
      location.pathname === "/register" ? "register" : "login",
    ),
    [createdEmail, remember] = state(""),
    [error, err] = state(""),
    [message, msg] = state(""),
    [show, toggle] = state(false),
    [busy, wait] = state(false);
  const registering = mode === "register",
    login = mode === "login",
    title = login
      ? "Welcome back"
      : mode === "register"
        ? "Create account"
        : "Reset password";
  function change(m) {
    set(m);
    err("");
    msg("");
    toggle(false);
  }
  async function submit(e) {
    e.preventDefault();
    wait(true);
    err("");
    msg("");
    try {
      const fields = Object.fromEntries(new FormData(e.target));
      if (registering && fields.password !== fields.confirmPassword)
        throw Error("Passwords do not match.");
      await api(mode, fields);
      if (login) {
        try {
          await refresh();
        } catch (e) {
          if (e.status !== 401) throw e;
          // Retry once when the browser or preview proxy blocks cookies.
          await api(mode, fields, true);
          await refresh();
        }
      } else {
        change("login");
        if (registering) {
          history.replaceState(null, "", "/");
          remember(fields.email.trim().toLowerCase());
          msg("Account created. Sign in with your password.");
        } else msg("Success. Sign in with your new password.");
      }
    } catch (e) {
      err(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <main>
      <Intro />
      <section>
        <div className={registering ? "form signup" : "form"} key={mode}>
          <div className="stamp">
            <svg width="48" height="35" viewBox="0 0 54 36">
              <path
                d="M1 20H13L19 9L26 31L34 3L40 20H53"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h2>{title}</h2>
          <p>
            {login
              ? "Sign in to your MAX HEALTH account."
              : registering
                ? "Create a new patient profile. Use fictional details for this demo."
                : "Use the code provided by hospital records staff."}
          </p>
          <form onSubmit={submit} key={mode}>
            {message && (
              <div role="status" className="created">
                <CheckCircle2 />
                {message}
              </div>
            )}
            {registering && (
              <>
                <label htmlFor="name">Full name</label>
                <div className="input">
                  <UserRound />
                  <input
                    id="name"
                    name="name"
                    autoComplete="name"
                    placeholder="Enter your full name"
                    maxLength={80}
                    required
                  />
                </div>
              </>
            )}
            <label htmlFor="email">Email address</label>
            <div className="input">
              <Mail />
              <input
                id="email"
                name="email"
                defaultValue={login ? createdEmail : ""}
                maxLength={254}
                autoComplete="email"
                type="email"
                placeholder="Enter your email"
                required
              />
            </div>
            {mode === "recover" && (
              <>
                <label htmlFor="code">Verification code</label>
                <div className="input">
                  <KeyRound />
                  <input
                    id="code"
                    name="code"
                    required
                    placeholder="Enter your code"
                  />
                </div>
              </>
            )}
            <div className="line">
              <label htmlFor="pw">
                {mode === "recover" ? "New password" : "Password"}
              </label>
              {login && (
                <button type="button" onClick={() => change("recover")}>
                  Forgot password?
                </button>
              )}
            </div>
            <div className="input">
              <LockKeyhole />
              <input
                name="password"
                id="pw"
                autoComplete={login ? "current-password" : "new-password"}
                type={show ? "text" : "password"}
                minLength={8}
                maxLength={registering ? 128 : undefined}
                required
                placeholder={
                  login ? "Enter your password" : "At least 8 characters"
                }
              />
              <button
                type="button"
                aria-label={show ? "Hide password" : "Show password"}
                onClick={() => toggle(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {registering && (
              <>
                <label htmlFor="confirm">Confirm password</label>
                <div className="input">
                  <LockKeyhole />
                  <input
                    id="confirm"
                    name="confirmPassword"
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    type={show ? "text" : "password"}
                    required
                    minLength={8}
                    maxLength={128}
                  />
                </div>
              </>
            )}
            {error && <div role="alert">{error}</div>}
            <button disabled={busy} className="primary">
              {login ? "Sign in" : title}
              {busy ? <LoaderCircle className="spin" /> : <ArrowRight />}
            </button>
          </form>
          <div className="switch">
            {login ? "New to MAX HEALTH? " : ""}
            {login ? (
              <a href="/register">Create account</a>
            ) : registering ? (
              <a href="/">Back to sign in</a>
            ) : (
              <button onClick={() => change("login")}>Back to sign in</button>
            )}
          </div>
          {login && (
            <details>
              <summary>
                <UsersRound /> Demo accounts <ChevronDown />
              </summary>
              {[
                "Maya · Patient",
                "Sam · Patient",
                "Reception",
                "Scheduling",
                "Privacy",
              ].map((x) => (
                <button
                  key={x}
                  onClick={(e) => {
                    document.querySelector("#email").value =
                      x.split(" ")[0].toLowerCase() + "@example.test";
                    document.querySelector("#pw").value = "Garden!2026";
                    e.currentTarget.closest("details").open = false;
                  }}
                >
                  {x}
                </button>
              ))}
            </details>
          )}
        </div>
        <small>
          <ShieldCheck /> Demo environment · Synthetic data only
        </small>
      </section>
    </main>
  );
}
const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
function Checkout({ visit, person, busy, error, pay, done }) {
  const paid = !!visit.receipt;
  effect(() => {
    window.scrollTo(0, 0);
  }, [paid]);
  return (
    <article className="checkout">
      <div className="eyebrow">
        <CheckCircle2 /> <span>Booking confirmed</span> · {visit.ref}
      </div>
      <h2 aria-live="polite">
        {paid ? "Demo payment complete" : "Consultation payment"}
      </h2>
      <p>
        Your slot is reserved.{" "}
        {paid
          ? "Keep this receipt for your records."
          : "You can pay now or leave the fee due."}
      </p>
      <div className="billLayout">
        <section className="panel visitInfo">
          <div className="line">
            <h3>Appointment</h3>
            <strong>{visit.status}</strong>
          </div>
          <div className="doctor">
            <i>
              <Stethoscope />
            </i>
            <div>
              <b>{visit.doctor}</b>
              <sub>{visit.specialty}</sub>
            </div>
          </div>
          <div className="when">
            <CalendarDays />
            {date(visit.start)}
            <Clock3 />
            {time(visit.start)} UTC
          </div>
          <div className="line">
            <span>Patient</span>
            <b>{person}</b>
          </div>
          <div className="line">
            <span>Location</span>
            <b>{visit.location}</b>
          </div>
          <div className="line">
            <span>Duration</span>
            <b>30 minutes</b>
          </div>
        </section>
        <section className="panel invoice">
          <div className="line">
            <h3>{paid ? "Payment receipt" : "Fee summary"}</h3>
            <strong>{paid ? "Paid · Demo" : "Due"}</strong>
          </div>
          <div className="line">
            <span>Doctor’s consultation</span>
            <b>{money(visit.fee)}</b>
          </div>
          <div className="line total">
            <span>{paid ? "Total paid" : "Total due"}</span>
            <b>{money(visit.fee)}</b>
          </div>
          {paid && (
            <>
              <div className="line">
                <span>Receipt</span>
                <b>{visit.receipt}</b>
              </div>
              <p>
                {date(visit.paidAt)} · {time(visit.paidAt)} UTC
              </p>
            </>
          )}
          <p className="demoNote">
            <ShieldCheck /> Sample fee only. No money will be transferred.
            Tests, medicines and treatment are excluded.
          </p>
          {error && <div role="alert">{error}</div>}
          {!paid && (
            <button className="primary" disabled={busy} onClick={pay}>
              Simulate payment · {money(visit.fee)}
              <ArrowRight />
            </button>
          )}
          <button
            className={paid ? "primary" : "later"}
            disabled={busy}
            onClick={done}
          >
            {paid ? "Done" : "Pay later"}
          </button>
        </section>
      </div>
    </article>
  );
}

function Portal({ user, logout }) {
  const patient = user.role === "Patient",
    staff = user.role === "Scheduling",
    desk = user.role === "Reception";
  const [tab, set] = state(
    patient
      ? "Overview"
      : staff
        ? "Schedule"
        : desk
          ? "Book appointment"
          : "Access history",
  );
  const [rows, list] = state([]),
    [people, setPeople] = state([]),
    [pid, choose] = state(""),
    [doc, doctor] = state(""),
    [day, select] = state(""),
    [detail, open] = state(null),
    [error, err] = state(""),
    [busy, wait] = state(false);
  const slots = ["Schedule", "Book appointment"].includes(tab),
    audit = tab === "Access history",
    reports = tab === "Reports";
  const overview = tab === "Overview",
    [recent, setRecent] = state([]),
    [loading, pending] = state(true);
  const path = overview
    ? "appointments"
    : slots
      ? "slots"
      : audit
        ? "audit"
        : tab.toLowerCase();
  async function load() {
    list(await api(path));
  }
  effect(() => {
    if (desk)
      api("patients")
        .then(setPeople)
        .catch((e) => err(e.message));
  }, []);
  effect(() => {
    let live = true;
    list([]);
    err("");
    pending(true);
    Promise.all([api(path), overview ? api("reports") : Promise.resolve([])])
      .then(([r, reports]) => {
        if (live) {
          list(r);
          setRecent(reports);
        }
      })
      .catch((e) => {
        if (live) err(e.message);
      })
      .finally(() => {
        if (live) pending(false);
      });
    return () => {
      live = false;
    };
  }, [path, tab]);
  async function act(fn) {
    err("");
    wait(true);
    try {
      await fn();
    } catch (e) {
      err(e.message);
    } finally {
      wait(false);
    }
  }
  const doctors = [...new Set(rows.map((x) => x.doctor))],
    current = doctors.includes(doc) ? doc : doctors[0];
  const times = slots ? rows.filter((x) => x.doctor === current) : [],
    dates = [...new Set(times.map((x) => date(x.start)))],
    selected = dates.includes(day) ? day : dates[0];
  function closeDetail() {
    if (busy) return;
    if (detail.checkout && patient && tab !== "Overview") go("Appointments");
    open(null);
    err("");
  }
  async function save() {
    const action = staff ? (detail.blocked ? "unblock" : "block") : "book";
    try {
      const result = await api(action, {
        slot: detail.slot,
        pid: Number(pid),
        request: detail.request,
      });
      open(staff ? null : { ...result, checkout: true });
    } catch (e) {
      if (e.message.includes("Choose another")) open(null);
      throw e;
    } finally {
      await load();
    }
  }
  const upcoming = rows.filter((x) => x.start > Date.now()),
    next = upcoming[0];
  const today = times.filter((x) => date(x.start) === selected);
  function go(x) {
    if (busy) return;
    if (detail?.checkout) {
      open(null);
      err("");
    }
    if (tab !== x) {
      list([]);
      pending(true);
      set(x);
    }
  }
  function read(x) {
    act(async () =>
      open(
        await api(x.report ? "reports/" + x.report : "consultations/" + x.ref),
      ),
    );
  }
  const booking = (
    <button className="primary" onClick={() => go("Book appointment")}>
      <CalendarPlus />
      Book appointment
    </button>
  );
  const stats = audit
    ? [
        ["Entries loaded", rows.length],
        ["Allowed", rows.filter((x) => x.decision === "Allowed").length],
        ["Denied", rows.filter((x) => x.decision === "Denied").length],
      ]
    : [
        ["Doctors", doctors.length],
        ["Open on selected day", today.filter((x) => !x.blocked).length],
        staff
          ? ["Blocked on selected day", today.filter((x) => x.blocked).length]
          : ["Patient records", people.length],
      ];
  return (
    <div className="page">
      <header>
        {brand}
        {patient && (
          <nav>
            {[
              ["Overview", LayoutDashboard],
              ["Appointments", CalendarDays],
              ["Reports", FileText],
            ].map(([x, Icon]) => (
              <button
                key={x}
                className={
                  x === tab || (slots && x === "Appointments") ? "active" : ""
                }
                onClick={() => go(x)}
              >
                <Icon />
                {x}
              </button>
            ))}
          </nav>
        )}
        {!patient && (
          <div className="staffTab">
            <Activity />
            {tab}
          </div>
        )}
        <div className="profile">
          <b>
            {(user.name || user.role)
              .split(" ")
              .map((x) => x[0])
              .join("")}
          </b>
          <div>
            {user.name || user.role}
            <sub>{patient ? "Patient" : "Staff portal"}</sub>
          </div>
        </div>
        <button className="logout" onClick={() => act(logout)}>
          <LogOut /> Sign out
        </button>
      </header>
      {detail?.checkout ? (
        <Checkout
          visit={detail}
          person={
            patient
              ? user.name
              : people.find((x) => x.pid === Number(pid))?.name
          }
          busy={busy}
          error={error}
          done={closeDetail}
          pay={() =>
            act(async () => {
              const result = await api("demo-payment", { ref: detail.ref });
              open({ ...result, checkout: true });
              if (patient)
                list((previous) =>
                  previous.map((x) => (x.ref === result.ref ? result : x)),
                );
            })
          }
        />
      ) : (
        <article key={tab}>
          {user.notice && <p>{user.notice}</p>}
          {overview ? (
            <>
              <div className="welcome">
                <div>
                  <span className="eyebrow">
                    <CalendarDays />
                    {date(Date.now())}
                  </span>
                  <h2>
                    Hello, <em>{user.name.split(" ")[0]}.</em>
                  </h2>
                </div>
                {booking}
              </div>
              {!loading && !error && (
                <div className="overview">
                  <Week visits={rows} read={read} />
                  <section className="panel">
                    <div className="line">
                      <h3>Next appointment</h3>
                      <button onClick={() => go("Appointments")}>
                        View all <ChevronRight />
                      </button>
                    </div>
                    {next ? (
                      <>
                        <div className="doctor">
                          <i>
                            <Stethoscope />
                          </i>
                          <div>
                            <b>{next.doctor}</b>
                            <sub>{next.specialty}</sub>
                          </div>
                          <strong>{next.status}</strong>
                        </div>
                        <div className="when">
                          <CalendarDays />
                          {date(next.start)}
                          <Clock3 />
                          {time(next.start)} UTC
                        </div>
                        <button className="link" onClick={() => read(next)}>
                          Consultation details <ArrowUpRight />
                        </button>
                      </>
                    ) : (
                      <p>No upcoming appointments.</p>
                    )}
                  </section>
                  <section className="panel">
                    <div className="line">
                      <h3>Recent reports</h3>
                      <button onClick={() => go("Reports")}>
                        View all <ChevronRight />
                      </button>
                    </div>
                    {recent.length === 0 && <p>No released reports yet.</p>}
                    {[...recent]
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .slice(0, 3)
                      .map((x) => (
                        <button
                          className="report"
                          key={x.report}
                          onClick={() => read(x)}
                        >
                          <i>
                            {x.type.includes("blood") ? (
                              <Droplets />
                            ) : (
                              <FlaskConical />
                            )}
                          </i>
                          <div>
                            {x.type}
                            <sub>{date(x.date)}</sub>
                          </div>
                          <ChevronRight />
                        </button>
                      ))}
                  </section>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="line title">
                <div>
                  <span className="eyebrow">
                    <Activity />
                    {user.role} portal
                  </span>
                  <h2>{tab}</h2>
                </div>
                {patient && !slots && booking}
              </div>
              {!patient && (
                <div className="stats">
                  {stats.map(([label, n], i) => (
                    <div key={label}>
                      <i>
                        {i === 0 ? (
                          <LayoutDashboard />
                        ) : i === 1 ? (
                          <CheckCircle2 />
                        ) : (
                          <Activity />
                        )}
                      </i>
                      <div>
                        <b>{loading ? "–" : n}</b>
                        <sub>{label}</sub>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
          {loading && (
            <p className="loading">
              <LoaderCircle className="spin" />
              Loading…
            </p>
          )}
          {error && !detail && <div role="alert">{error}</div>}
          {!overview && !loading && (
            <section className="panel data">
              {slots && (
                <>
                  <p>All times in UTC · 30 minutes per visit</p>
                  <div className="filters">
                    {desk && (
                      <select
                        aria-label="Patient"
                        value={pid}
                        onChange={(e) => choose(e.target.value)}
                      >
                        <option value="">Select patient</option>
                        {people.map((x) => (
                          <option key={x.pid} value={x.pid}>
                            {x.name} · #{x.pid}
                          </option>
                        ))}
                      </select>
                    )}
                    <select
                      aria-label="Doctor"
                      value={current || ""}
                      onChange={(e) => doctor(e.target.value)}
                    >
                      {doctors.map((d) => (
                        <option key={d}>{d}</option>
                      ))}
                    </select>
                    <select
                      aria-label="Date"
                      value={selected || ""}
                      onChange={(e) => select(e.target.value)}
                    >
                      {dates.map((d) => (
                        <option key={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div className="slotHeading">
                    <Stethoscope />
                    <h3>{times[0]?.specialty}</h3>
                    {!staff && times.length > 0 && (
                      <strong>Consultation · {money(times[0].fee)}</strong>
                    )}
                  </div>
                  <p>
                    {desk && !pid
                      ? "Select a patient to enable booking."
                      : staff
                        ? "Select a time to block or reopen it."
                        : "Select an available time."}
                  </p>
                  <div className="grid">
                    {times
                      .filter((x) => date(x.start) === selected)
                      .map((x) => (
                        <button
                          key={x.slot}
                          disabled={desk && !pid}
                          className={x.blocked ? "blocked" : ""}
                          onClick={() => {
                            err("");
                            open({ ...x, request: crypto.randomUUID() });
                          }}
                        >
                          {time(x.start)} {x.blocked ? "· Blocked" : ""}
                        </button>
                      ))}
                  </div>
                </>
              )}
              {!rows.length && !error && (
                <p>{slots ? "No available slots." : "No records to show."}</p>
              )}
              {!slots &&
                rows.map((x, i) =>
                  audit ? (
                    <div className="row entry" key={i}>
                      <span>{new Date(x.time).toISOString()}</span>
                      <b>{x.actor}</b>
                      <span>{x.path}</span>
                      <strong
                        className={x.decision === "Denied" ? "denied" : ""}
                      >
                        {x.decision}
                      </strong>
                    </div>
                  ) : (
                    <button
                      className="row"
                      key={x.ref || x.report}
                      disabled={busy}
                      onClick={() =>
                        act(async () =>
                          open(
                            await api(
                              reports
                                ? "reports/" + x.report
                                : "consultations/" + x.ref,
                            ),
                          ),
                        )
                      }
                    >
                      {reports ? <FileText /> : <CalendarDays />}
                      <div>
                        <b>{x.doctor || x.type}</b>
                        <div>
                          {reports
                            ? date(x.date)
                            : date(x.start) + " · " + time(x.start) + " UTC"}
                        </div>
                      </div>
                      <span>{x.ref}</span>
                      {x.ref && (
                        <span>
                          {money(x.fee)} · {x.receipt ? "Paid (demo)" : "Due"}
                        </span>
                      )}
                      <strong>{x.status || "Released"}</strong>
                      <ChevronRight />
                    </button>
                  ),
                )}
              {audit && rows.length > 0 && rows.length % 50 === 0 && (
                <button
                  disabled={busy}
                  onClick={() =>
                    act(async () => {
                      const more = await api(
                        "audit?before=" + rows.at(-1).cursor,
                      );
                      if (!more.length) err("No earlier entries.");
                      else list([...rows, ...more]);
                    })
                  }
                >
                  Show earlier entries
                </button>
              )}
            </section>
          )}{" "}
        </article>
      )}
      {detail && !detail.checkout && (
        <div className="shade">
          <dialog
            className="modal"
            aria-labelledby="dialog-heading"
            ref={(el) => {
              if (el && !el.open) el.showModal();
            }}
            onCancel={(e) => {
              e.preventDefault();
              closeDetail();
            }}
          >
            <h2 id="dialog-heading">
              {detail.type ||
                (detail.ref
                  ? "Consultation details"
                  : staff
                    ? detail.blocked
                      ? "Unblock time?"
                      : "Block time?"
                    : "Confirm appointment")}
            </h2>
            {detail.type ? (
              <>
                <p>{date(detail.date)}</p>
                {detail.body}
              </>
            ) : (
              <>
                <h3>{detail.doctor}</h3>
                <p>{detail.specialty}</p>
                <p>
                  {date(detail.start)} · {time(detail.start)} UTC
                </p>
                <p>{detail.location}</p>
                {!staff && (
                  <p>
                    <b>Consultation fee · {money(detail.fee)}</b>{" "}
                    {detail.receipt ? " · Paid (demo)" : ""}
                  </p>
                )}
                {desk && (
                  <p>{people.find((x) => x.pid === Number(pid))?.name}</p>
                )}{" "}
                {detail.ref && (
                  <strong>
                    {detail.ref} · {detail.status}
                  </strong>
                )}
              </>
            )}
            {error && <div role="alert">{error}</div>}
            {patient && detail.ref && (
              <button
                className="primary"
                onClick={() => open({ ...detail, checkout: true })}
              >
                {detail.receipt ? "View receipt" : "Pay consultation fee"}
              </button>
            )}
            {detail.slot && (
              <button
                className="primary"
                disabled={busy}
                onClick={() => act(save)}
              >
                {staff
                  ? detail.blocked
                    ? "Unblock"
                    : "Block time"
                  : "Confirm booking"}
              </button>
            )}
            <button disabled={busy} onClick={closeDetail}>
              {detail.slot ? "Go back" : "Done"}
            </button>
          </dialog>
        </div>
      )}
    </div>
  );
}
function App() {
  const [user, set] = state(undefined);
  async function refresh() {
    set(await api("me"));
  }
  effect(() => {
    const clear = () => {
      saveSession("");
      set(null);
    };
    window.addEventListener("expired", clear);
    refresh().catch(clear);
    setInterval(() => {
      if (Date.now() - last >= 900000) clear();
    }, 1000);
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) location.reload();
    });
  }, []);
  if (user === undefined)
    return (
      <p className="loading">
        <LoaderCircle className="spin" />
        Loading portal…
      </p>
    );
  return user ? (
    <Portal
      user={user}
      logout={async () => {
        await api("logout", {});
        set(null);
      }}
    />
  ) : (
    <Login refresh={refresh} />
  );
}
createRoot(document.querySelector("#root")).render(<App />);
