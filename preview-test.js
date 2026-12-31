const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    p.setDefaultTimeout(30000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const click = (t) => p.getByText(t, { exact: true }).first().click();
    const see = (t) =>
      p
        .getByText(t, { exact: true })
        .filter({ visible: true })
        .first()
        .waitFor();
    const shot = async (n) => {
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({
        path: "/tmp/" + n + ".png",
        fullPage: true,
        animations: "disabled",
      });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    };
    await p.goto("http://localhost:3000/");
    await see("Sign in");
    await p.getByLabel("Next slide").click();
    await p.getByText("on your terms.").waitFor();
    await p.getByLabel("Previous slide").click();
    await shot("signin");
    await p.locator("#email").fill("maya@example.test");
    await p.locator("#pw").fill("invalid-password");
    await click("Sign in");
    await p.getByRole("alert").waitFor();
    console.log("Invalid login rejected");
    await p.reload();
    for (const [name, heading] of [
      ["Maya · Patient", "Next appointment"],
      ["Sam · Patient", "Next appointment"],
      ["Scheduling", "Schedule"],
      ["Reception", "Book appointment"],
      ["Privacy", "Access history"],
    ]) {
      await click("Demo accounts");
      await click(name);
      await click("Sign in");
      await see(heading);
      await p.reload();
      await see(heading);
      await p.locator(".panel").first().waitFor();
      if (name.startsWith("Maya")) {
        await shot("overview");
        await p.getByLabel("Next week").click();
        await click("Today");
        await p.locator(".days button").first().click();
        await click("Done");
        await click("Consultation details");
        await see("Done");
        await click("Done");
        await click("Reports");
        await click("Complete blood count");
        await click("Done");
        await click("Book appointment");
        await p.locator(".grid button").first().click();
        await see("Confirm booking");
        await click("Go back");
      } else if (name.startsWith("Sam")) {
        await click("Reports");
        await see("Blood glucose");
        assert.equal(await p.getByText("Complete blood count").count(), 0);
      } else if (name === "Reception") {
        await p.locator("select").first().selectOption("1");
        await p.locator(".grid button").first().click();
        await click("Go back");
      } else if (name === "Scheduling") {
        await p.locator(".grid button").first().click();
        await click("Go back");
      } else await p.locator(".entry").first().waitFor();
      await click("Sign out");
      await see("Sign in");
      assert.equal(
        (await p.request.get("http://localhost:3000/api/me")).status(),
        401,
      );
      console.log(name, "passed");
      await p.setViewportSize({ width: 390, height: 844 });
    }
    await shot("phone");
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
