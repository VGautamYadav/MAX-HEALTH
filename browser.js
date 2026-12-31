const { chromium } = require("playwright");
process.env.PORTAL_DB = ":memory:";
const server = require("./server").app.listen(0);
(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await browser.newPage({ reducedMotion: "reduce" });
    p.setDefaultTimeout(20000);
    p.on("pageerror", console.error);
    const click = (s) => p.getByText(s, { exact: true }).first().click();
    await p.goto("http://localhost:" + server.address().port);
    await p.screenshot({ path: "/tmp/full.png", fullPage: true });
    await click("Forgot password?");
    await click("Back to sign in");
    await click("Create account");
    await click("Back to sign in");
    await p.setViewportSize({ width: 320, height: 660 });
    require("node:assert/strict").ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.setViewportSize({ width: 1366, height: 768 });
    for (const role of [
      "Maya · Patient",
      "Scheduling",
      "Reception",
      "Privacy",
    ]) {
      await click("Demo accounts");
      await click(role);
      await click("Sign in");
      if (role.startsWith("Maya")) {
        await p.getByText("Next appointment").waitFor();
        await p.getByText("Recent reports").waitFor();
        await p.getByText("Consultation details", { exact: true }).click();
        await p.keyboard.press("Escape");
        await p.locator("dialog").waitFor({ state: "detached" });
        await click("Reports");
        await click("Complete blood count");
        await click("Done");
        await click("Book appointment");
        await click("09:00");
        await click("Confirm booking");
        await click("Booking confirmed");
        await p.screenshot({
          path: "/tmp/pay-page.png",
          animations: "disabled",
          fullPage: true,
        });
        await click("Pay later");
        await p.locator(".row").first().click();
        await click("Pay consultation fee");
        await click("Simulate payment · ₹500");
        await p.getByText("Demo payment complete").waitFor();
        await p.reload();
        await click("Appointments");
        await p.locator(".row").first().click();
        await click("View receipt");
        await p.getByText("Payment receipt").waitFor();
        await click("Done");
        await click("SH-1024");
        await click("Done");
        await p.setViewportSize({ width: 390, height: 844 });
      } else if (role === "Scheduling") {
        await p
          .getByLabel("Doctor", { exact: true })
          .selectOption("Dr. Lena Morris");
        await click("09:30");
        await click("Block time");
        await click("09:30 · Blocked");
        await click("Unblock");
      } else if (role === "Reception") {
        await p
          .getByLabel("Doctor", { exact: true })
          .selectOption("Dr. Noah Patel");
        await p.locator("select").first().selectOption("1");
        await click("10:00");
        await click("Confirm booking");
        await click("Simulate payment · ₹1,200");
        await p.getByText("Demo payment complete").waitFor();
        await click("Done");
      } else await p.getByRole("heading", { name: "Access history" }).waitFor();
      await click("Sign out");
      await p.locator("form").waitFor();
      console.log(role, "passed");
    }
    await p.screenshot({ path: "/tmp/mobile.png", fullPage: true });
  } finally {
    await browser.close();
    server.close();
  }
})();
