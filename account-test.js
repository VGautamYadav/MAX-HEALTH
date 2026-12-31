const { chromium } = require("playwright");
process.env.PORTAL_DB = ":memory:";
const server = require("./server").app.listen(0);
(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    p.setDefaultTimeout(25000);
    const click = (t) => p.getByText(t, { exact: true }).first().click();
    await p.goto("http://localhost:" + server.address().port);
    const submit = () => p.locator("form .primary").click();
    const assert = require("node:assert/strict");
    await click("Create account");
    await p.locator("#name").waitFor();
    assert.equal(new URL(p.url()).pathname, "/register");
    assert.equal(await p.locator("#code").count(), 0);
    await p.screenshot({
      path: "/tmp/register-mobile.png",
      fullPage: true,
      animations: "disabled",
    });
    await p.setViewportSize({ width: 1366, height: 820 });
    await p.screenshot({
      path: "/tmp/register-desktop.png",
      fullPage: true,
      animations: "disabled",
    });
    await p.locator("#name").fill("Alex Lane");
    await p.locator("#email").fill("alex@example.test");
    await p.locator("#pw").fill("SyntheticExample!23");
    await p.locator("#confirm").fill("WrongExample!23");
    await submit();
    await p.getByText("Passwords do not match.").waitFor();
    await p.locator("#confirm").fill("SyntheticExample!23");
    await submit();
    await p.getByText("Account created. Sign in with your password.").waitFor();
    assert.equal(await p.locator("#email").inputValue(), "alex@example.test");
    await p.locator("#pw").fill("SyntheticExample!23");
    await submit();
    await p.getByText("No upcoming appointments.").waitFor();
    await click("Book appointment");
    await p.locator(".grid button").first().click();
    await click("Confirm booking");
    await click("Pay later");
    await p.reload();
    await p.getByText("Consultation details", { exact: true }).waitFor();
    await click("Sign out");
    console.log("Code-free registration, login, booking and refresh passed");
    for (const [mode, email, code] of [
      ["Forgot password?", "maya@example.test", "726104"],
    ]) {
      await click(mode);
      await p.locator("#email").fill(email);
      await p.locator("#pw").fill("SyntheticExample!23");
      await p.locator("#code").fill("123456");
      await submit();
      await p.getByRole("alert").waitFor();
      await p.locator("#code").fill(code);
      await submit();
      await p.getByText("Sign in", { exact: true }).waitFor();
      await p.locator("#email").fill(email);
      await p.locator("#pw").fill("SyntheticExample!23");
      await submit();
      await p.getByText("Next appointment", { exact: true }).waitFor();
      await click("Sign out");
      console.log(
        mode,
        "rejected bad proof and accepted valid proof, new credentials worked",
      );
    }
  } finally {
    await browser.close();
    server.close();
  }
})();
