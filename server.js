require("reflect-metadata");
const { NestFactory } = require("@nestjs/core");
const { Module } = require("@nestjs/common");
const { DatabaseSync } = require("node:sqlite");
const {
  randomBytes,
  createHash,
  scrypt,
  timingSafeEqual,
  createCipheriv,
  createDecipheriv,
} = require("node:crypto");
const derive = require("node:util").promisify(scrypt);
const fs = require("node:fs");
const token = () => randomBytes(32).toString("hex");
const hash = (s) => createHash("sha256").update(s).digest("hex");
function band(date, now = new Date()) {
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d\d-\d\d$/.test(date) ||
    isNaN(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    return;
  const today = new Date(+now + 19800000).toISOString();
  const age =
    +today.slice(0, 4) -
    Number(date.slice(0, 4)) -
    (today.slice(5, 10) < date.slice(5));
  if (age >= 18 && age <= 120)
    return age >= 60 ? "senior" : age <= 25 ? "young" : "adult";
}
class App {}
Module({})(App);
async function start(dir = ".data") {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const file = dir + "/key";
  if (!fs.existsSync(file))
    fs.writeFileSync(file, randomBytes(32), { flag: "wx", mode: 0o600 });
  const key = fs.readFileSync(file);
  function seal(id, data) {
    const iv = randomBytes(12),
      c = createCipheriv("aes-256-gcm", key, iv);
    c.setAAD(Buffer.from(id));
    return Buffer.concat([
      iv,
      c.update(JSON.stringify(data)),
      c.final(),
      c.getAuthTag(),
    ]).toString("base64");
  }
  function open(id, value) {
    const b = Buffer.from(value, "base64"),
      c = createDecipheriv("aes-256-gcm", key, b.subarray(0, 12));
    c.setAAD(Buffer.from(id));
    c.setAuthTag(b.subarray(-16));
    return JSON.parse(
      Buffer.concat([c.update(b.subarray(12, -16)), c.final()]),
    );
  }
  const db = new DatabaseSync(dir + "/app.db");
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON;
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,salt TEXT,password BLOB,band TEXT,data TEXT,rev INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS sessions(sid TEXT PRIMARY KEY,id TEXT REFERENCES users ON DELETE CASCADE,expiry INTEGER);`);
  const sql = (s) => db.prepare(s);
  const app = await NestFactory.create(App, {
    logger: false,
    bodyParser: false,
  });
  const express = require("express");
  app.use((req, res, next) => {
    res.set(
      "Content-Security-Policy",
      "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    );
    next();
  });
  app.use("/api", express.json({ limit: "256kb" }), async (req, res) => {
    res.set("Cache-Control", "no-store");
    const fail = (status = 400) => res.status(status).json({ error: status });
    if (
      req.method !== "POST" ||
      !req.is("application/json") ||
      !req.body ||
      req.headers["sec-fetch-site"] === "cross-site"
    )
      return fail();
    const sid = hash(
      req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1] ||
        req.headers.cookie?.match(/(?:^|; )kin=([a-f0-9]{64})(?:;|$)/)?.[1] ||
        "",
    );
    const cookie = (value) =>
      res.cookie("kin", value, {
        httpOnly: true,
        sameSite: "strict",
        secure: req.secure || req.headers["x-forwarded-proto"] === "https",
        path: "/",
      });
    const b = req.body;
    if (["/register", "/login"].includes(req.path)) {
      const reg = req.path === "/register",
        group = band(b.birth);
      if (reg && !group) {
        cookie("blocked");
        return fail(403);
      }
      if (req.headers.cookie?.includes("kin=blocked")) return fail(403);
      if (
        typeof b.email !== "string" ||
        !/^\S+@\S+\.\S+$/.test(b.email) ||
        typeof b.password !== "string" ||
        b.password.length < 10 ||
        b.password.length > 256
      )
        return fail();
      const id = hash(b.email.trim().toLowerCase());
      const user = sql("SELECT * FROM users WHERE id=?").get(id);
      const salt = user?.salt || token(),
        pw = await derive(b.password, salt, 64);
      if (reg) {
        if (
          !sql("INSERT OR IGNORE INTO users VALUES(?,?,?,?,?,0)").run(
            id,
            salt,
            pw,
            group,
            seal(id, {}),
          ).changes
        )
          return fail(409);
      } else if (!user || !timingSafeEqual(pw, user.password)) return fail(401);
      const session = token();
      sql("DELETE FROM sessions WHERE expiry<=? OR sid=?").run(Date.now(), sid);
      if (
        !sql(
          "INSERT INTO sessions SELECT ?,id,? FROM users WHERE id=? AND password=?",
        ).run(hash(session), Date.now() + 86400000, id, pw).changes
      )
        return fail(401);
      return res.json({ session });
    }
    const u = sql(
      "SELECT users.* FROM sessions JOIN users USING(id) WHERE sid=? AND expiry>?",
    ).get(sid, Date.now());
    if (!u) return fail(401);
    switch (req.path) {
      case "/me":
        return res.json({ band: u.band, data: open(u.id, u.data), rev: u.rev });
      case "/save":
        if (!b.data || typeof b.data !== "object" || Array.isArray(b.data))
          return fail();
        if (
          !sql("UPDATE users SET data=?,rev=rev+1 WHERE id=? AND rev=?").run(
            seal(u.id, b.data),
            u.id,
            b.rev,
          ).changes
        )
          return fail(409);
        return res.json({ rev: u.rev + 1 });
      case "/delete":
        sql("DELETE FROM users WHERE id=?").run(u.id);
        break;
      case "/logout":
        sql("DELETE FROM sessions WHERE sid=?").run(sid);
        break;
      default:
        return fail(404);
    }
    res.clearCookie("kin");
    res.json({ ok: true });
  });
  return app;
}
module.exports = { start, band };
if (require.main === module)
  start().then((app) =>
    app.listen(
      Number(process.env.PORT || 3000),
      process.env.HOST || "127.0.0.1",
    ),
  );
