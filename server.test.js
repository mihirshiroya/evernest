const test = require("node:test"),
  assert = require("node:assert/strict");
const { band, start } = require("./server");
test("India birthday boundaries", () => {
  const now = new Date("2026-01-01T18:30:00Z");
  for (const [date, want] of [
    ["2008-01-03", undefined],
    ["2008-01-02", "young"],
    ["2000-01-02", "adult"],
    ["1966-01-02", "senior"],
    ["1990-02-30", undefined],
  ])
    assert.equal(band(date, now), want);
});
test("gate, authentication, encrypted storage, conflicts and deletion", async (t) => {
  const fs = require("node:fs"),
    dir = fs.mkdtempSync("/tmp/kin-");
  const app = await start(dir);
  await app.listen(0, "127.0.0.1");
  t.after(() => app.close());
  const creds = {
    email: "test@example.org",
    password: "example only",
    birth: "1990-01-01",
  };
  let session = "",
    cookie = "";
  async function post(path, body = {}, status = 200) {
    const r = await fetch((await app.getUrl()) + "/api/" + path, {
      method: "POST",
      headers: {
        authorization: "Bearer " + session,
        cookie,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
    assert.equal(r.status, status, path);
    cookie = r.headers.get("set-cookie")?.split(";")[0] || "";
    return r.json();
  }
  await post("register", { ...creds, birth: "2020-01-01" }, 403);
  await post("register", creds, 403);
  await post("me", {}, 401);
  session = (await post("register", creds)).session;
  const data = { note: "private sample text" };
  await post("save", { data, rev: 0 });
  await post("save", { data: {}, rev: 0 }, 409);
  assert.ok(!fs.readFileSync(dir + "/app.db").includes(data.note));
  await post("logout");
  await post("me", {}, 401);
  session = (await post("login", creds)).session;
  assert.deepEqual((await post("me")).data, data);
  await post("delete");
  await post("login", creds, 401);
});
