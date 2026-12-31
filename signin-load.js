process.env.PORTAL_DB = ":memory:";
const server = require("./server").app.listen(0);
const start = Date.now();
Promise.all(
  Array.from({ length: 100 }, async () => {
    const response = await fetch(
      "http://localhost:" + server.address().port + "/api/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "maya@example.test",
          password: "Garden!2026",
        }),
      },
    );
    require("node:assert/strict").equal(response.status, 200);
    await response.json();
    return Date.now() - start;
  }),
)
  .then((times) =>
    console.log(
      "100 logins completed, p95 ms",
      times.sort((a, b) => a - b)[94],
    ),
  )
  .finally(() => server.close());
