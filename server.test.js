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
  const snapshot = await post("export");
  assert.deepEqual(snapshot.data, data);
  for (const sensitive of [session, creds.password, creds.birth])
    assert.ok(!JSON.stringify(snapshot).includes(sensitive));
  await post("delete");
  await post("export", {}, 401);
  await post("login", creds, 401);
});
test("family shares only opted-in status and revokes immediately", async (t) => {
  const app = await start(require("node:fs").mkdtempSync("/tmp/fam-"));
  await app.listen(0, "127.0.0.1");
  t.after(() => app.close());
  async function req(session, body, status = 200, path = "family") {
    const r = await fetch((await app.getUrl()) + "/api/" + path, {
      method: "POST",
      headers: {
        authorization: "Bearer " + session,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
    assert.equal(r.status, status);
    return r.json();
  }
  const register = async (email) =>
    (
      await req(
        "",
        { email, birth: "1950-01-01", password: "testpassword" },
        200,
        "register",
      )
    ).session;
  const a = await register("a@example.org"),
    b = await register("b@example.org");
  await req(
    a,
    { data: { ok: "2026-01-02", journal: "secret" }, rev: 0 },
    200,
    "save",
  );
  const audio = Buffer.from("a private recording").toString("base64");
  const {
    notes: [stamp],
  } = await req(a, { action: "add", audio }, 200, "voices");
  assert.ok(stamp);
  await req(b, { action: "get", stamp }, 404, "voices");
  assert.equal(
    (await req(a, { action: "get", stamp }, 200, "voices")).audio,
    audio,
  );
  await req(a, { action: "delete", stamp }, 200, "voices");
  await req(a, { action: "get", stamp }, 404, "voices");
  const { code } = await req(a, { action: "invite" });
  await req(b, { action: "join", code });
  const list = async () => (await req(b, { action: "list" })).members;
  assert.equal((await list()).find((m) => m.owner).ok, null);
  const owner = (await list()).find((m) => m.owner).handle,
    helper = (await list()).find((m) => m.self).handle;
  const add = {
    action: "medicine",
    handle: owner,
    name: "test",
    time: "12:30",
  };
  await req(b, add, 403);
  const grant = (kind, enabled) =>
    req(a, { action: "grant", kind, handle: helper, enabled });
  await grant("check", true);
  assert.equal((await list()).find((m) => m.owner).ok, "2026-01-02");
  await req(b, add, 403);
  await grant("medicine", true);
  await req(b, add);
  assert.equal((await req(a, {}, 200, "me")).data.items[0].name, "test");
  const own = await req(a, {}, 200, "export");
  assert.equal(own.permissions.length, 2);
  assert.equal(own.data.items[0].name, "test");
  assert.ok(
    !JSON.stringify(await req(b, {}, 200, "export")).includes("secret"),
  );
  await grant("check", false);
  await grant("medicine", false);
  await req(b, add, 403);
  await req(b, { action: "invite" }, 403);
  await req(a, { action: "share", enabled: true });
  const members = await list();
  assert.equal(members.find((m) => m.owner).ok, "2026-01-02");
  assert.ok(!JSON.stringify(members).includes("secret"));
  await req(a, { action: "share", enabled: false });
  assert.equal((await list()).find((m) => m.owner).ok, null);
  await req(a, {
    action: "remove",
    handle: members.find((m) => m.self).handle,
  });
  assert.deepEqual(await list(), []);
  await req(b, { action: "join", code }, 403);
  for (let i = 0; i < 6; i++) {
    const member = await register("m" + i + "@example.org");
    const invite = await req(a, { action: "invite" });
    await req(
      member,
      { action: "join", code: invite.code },
      i === 5 ? 403 : 200,
    );
  }
  assert.equal((await req(a, { action: "list" })).members.length, 6);
});
test("India check-in cutoff", () => {
  const { missed } = require("./care");
  assert.equal(missed(null, new Date("2026-01-01T14:29Z")), false);
  assert.equal(missed(null, new Date("2026-01-01T14:30Z")), true);
  assert.equal(missed("2026-01-01", new Date("2026-01-01T14:30Z")), false);
});
test("check-in notifications use live grants, omit identifying content and deduplicate", async () => {
  const db = new (require("node:sqlite").DatabaseSync)(":memory:");
  db.exec(`CREATE TABLE sessions(sid TEXT PRIMARY KEY,id TEXT,expiry INTEGER); CREATE TABLE users(id TEXT,data TEXT);CREATE TABLE grants(subject TEXT,helper TEXT,kind TEXT);
 INSERT INTO sessions VALUES('device','helper',9999999999999);
 INSERT INTO users VALUES('subject','{}');INSERT INTO grants VALUES('subject','helper','check')`);
  const messages = [];
  const a = require("./alerts")(
    db,
    (_, s) => JSON.parse(s),
    async (token, body) => messages.push(body),
  );
  a.register(
    "device",
    { token: "ExpoPushToken[abcdefghijklm]" },
    { json: () => {} },
  );
  await a.tick(new Date("2026-01-01T14:29Z"));
  assert.equal(messages.length, 0);
  await a.tick(new Date("2026-01-01T14:30Z"));
  await a.tick(new Date("2026-01-01T15:00Z"));
  db.exec("DELETE FROM grants");
  await a.tick(new Date("2026-01-02T15:00Z"));
  assert.deepEqual(messages, ["Check your family updates"]);
});
test("content needs a distinct expert, three languages and an audit trail", () => {
  const db = new (require("node:sqlite").DatabaseSync)(":memory:");
  db.exec(
    "CREATE TABLE users(id TEXT PRIMARY KEY);INSERT INTO users VALUES('a'),('b'),('c')",
  );
  const staff = {},
    service = require("./content")(db, staff);
  function call(id, b = {}) {
    return service(id, b, {
      json: (x) => x,
      status: (s) => ({ json: () => s }),
    });
  }
  const author = call("a").ref,
    expert = call("b").ref;
  const draft = { action: "submit", heading: "A|B|C", guide: "1|2|3" };
  assert.equal(call("c", draft), 403);
  staff[author] = { role: "author" };
  assert.equal(call("a", { ...draft, guide: "missing" }), 403);
  const { id } = call("a", draft).items[0];
  assert.equal(call("c").items.length, 0);
  staff[author] = staff[expert] = { role: "expert", name: "Reviewer" };
  assert.equal(call("a", { id, action: "approve" }), 403);
  call("b", { id, action: "approve" });
  assert.equal(call("c").items[0].reviewer, "Reviewer");
  call("b", { id, action: "withdraw" });
  assert.equal(call("c").items.length, 0);
  assert.equal(db.prepare("SELECT count(*) n FROM audit").get().n, 3);
});
test("provider sign-in checks age before verification, validates issuer response and deletes linked accounts", async (t) => {
  const uid = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
  let calls = 0,
    deleted = false;
  const provider = require("./identity")(
    {
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_PUBLISHABLE_KEY: "test",
      SUPABASE_SERVICE_ROLE_KEY: "test",
    },
    async (url, opts) => {
      calls++;
      if (opts.method === "DELETE") {
        deleted = url.endsWith(uid);
        return { ok: true };
      }
      assert.equal(url, "https://example.supabase.co/auth/v1/user");
      const method = opts.headers.Authorization.split(" ")[1];
      return {
        ok: true,
        json: async () => ({
          id: uid,
          app_metadata: { provider: method },
          phone_confirmed_at: "today",
          email_confirmed_at: "today",
        }),
      };
    },
  );
  const app = await start(
    require("node:fs").mkdtempSync("/tmp/auth-"),
    provider,
  );
  await app.listen(0, "127.0.0.1");
  t.after(() => app.close());
  async function post(
    accessToken,
    birth = "1990-01-01",
    path = "external",
    session = "",
  ) {
    return fetch((await app.getUrl()) + "/api/" + path, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: "Bearer " + session,
      },
      body: JSON.stringify({ birth, accessToken }),
    });
  }
  assert.equal((await post("phone", "2020-01-01")).status, 403);
  assert.equal(calls, 0);
  assert.equal((await post("anonymous")).status, 401);
  let session;
  for (const p of ["google", "apple", "phone"]) {
    session = (await (await post(p)).json()).session;
    assert.ok(session);
  }
  assert.equal((await post("", null, "delete", session)).status, 200);
  assert.ok(deleted);
  assert.equal((await post("", null, "me", session)).status, 401);
});
test("verified family subscription expires and cannot follow a removed member", async () => {
  const db = new (require("node:sqlite").DatabaseSync)(":memory:");
  db.exec(
    "CREATE TABLE users(id TEXT PRIMARY KEY);CREATE TABLE members(id TEXT,owner TEXT);INSERT INTO users VALUES('a'),('b');INSERT INTO members VALUES('a','a'),('b','a')",
  );
  let customer,
    expiry = "2099-01-01";
  const check = require("./billing")(db, "test", async (url) => ({
    ok: true,
    json: async () => ({
      subscriber: {
        entitlements: url.endsWith(customer)
          ? { family: { expires_date: expiry } }
          : {},
      },
    }),
  }));
  customer = (await check("a")).customer;
  assert.equal((await check("a")).plan, "family");
  assert.equal((await check("b")).shared, true);
  expiry = "2020-01-01";
  assert.equal((await check("b")).plan, "free");
  expiry = "2099-01-01";
  await check("a");
  db.exec("DELETE FROM members WHERE id='b'");
  assert.equal((await check("b")).plan, "free");
});
test("only backend entitlements unlock paid activity content", () => {
  const db = new (require("node:sqlite").DatabaseSync)(":memory:");
  db.exec(
    "CREATE TABLE users(id TEXT PRIMARY KEY);INSERT INTO users VALUES('a'),('b'),('c')",
  );
  const roles = {},
    content = require("./content")(db, roles);
  const read = (id, b = {}, plan) => content(id, b, { json: (x) => x }, plan);
  roles[read("a").ref] = { role: "author" };
  roles[read("b").ref] = { role: "expert", name: "Test" };
  for (const premium of [false, true]) {
    const item = read("a", {
      action: "submit",
      heading: "a|b|c",
      guide: "1|2|3",
      premium,
    }).items[0];
    read("b", { id: item.id, action: "approve" });
  }
  assert.equal(read("c", { plan: "family", premium: true }).items.length, 1);
  for (const plan of ["premium", "family"])
    assert.equal(read("c", {}, plan).items.length, 2);
});
