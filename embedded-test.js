const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const http = require("node:http");
const host = http
  .createServer((req, res) => {
    res.setHeader("Content-Type", "text/html");
    res.end(
      '<iframe style="width:100%;height:95vh;border:none" src="http://localhost:3000/"></iframe>',
    );
  })
  .listen(0, "127.0.0.1");
(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox", "--test-third-party-cookie-phaseout"],
  });
  try {
    const p = await browser.newPage({ reducedMotion: "reduce" });
    const f = p.frameLocator("iframe");
    p.setDefaultTimeout(35000);
    const click = (t) =>
      f.getByText(t, { exact: true }).filter({ visible: true }).first().click();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto("http://127.0.0.1:" + host.address().port);
    const statuses = [];
    p.on("response", (r) => {
      if (r.url().endsWith("/api/me") || r.url().endsWith("/api/login"))
        statuses.push([new URL(r.url()).pathname, r.status()]);
    });
    for (const [name, title] of [
      ["Maya · Patient", "Next appointment"],
      ["Sam · Patient", "Next appointment"],
      ["Reception", "Book appointment"],
      ["Scheduling", "Schedule"],
      ["Privacy", "Access history"],
    ]) {
      await click("Demo accounts");
      await click(name);
      const me = p.waitForResponse((r) => r.url().endsWith("/api/me"));
      await click("Sign in");
      const res = await me;
      console.log(name, statuses.splice(0));
      assert.equal(res.status(), 200, "Session missing after login");
      const dashboard = f.getByRole("heading", { name: title, exact: true });
      await dashboard.waitFor();
      await p.reload();
      await dashboard.waitFor();
      if (name.startsWith("Maya")) {
        await click("Reports");
        await click("Complete blood count");
        await click("Done");
        await click("Book appointment");
        await f.locator(".grid button").first().click();
        await click("Go back");
      }
      await click("Sign out");
      await f.getByRole("button", { name: "Sign in", exact: true }).waitFor();
      await p.reload();
      await f.getByRole("button", { name: "Sign in", exact: true }).waitFor();
      await p.setViewportSize({ width: 390, height: 844 });
      console.log("reload and logout passed");
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    host.close();
  }
})();
