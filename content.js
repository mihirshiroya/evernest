const { randomUUID } = require("node:crypto");
module.exports = function content(
  db,
  staff = JSON.parse(process.env.KINWELL_STAFF || "{}"),
) {
  db.exec(`CREATE TABLE IF NOT EXISTS identities(id TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE,ref TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS activities(id INTEGER PRIMARY KEY,author TEXT,heading TEXT,guide TEXT,status TEXT DEFAULT 'pending',reviewer TEXT,reviewed TEXT);
CREATE TABLE IF NOT EXISTS audit(activity INTEGER,actor TEXT,event TEXT,stamp TEXT);
CREATE TRIGGER IF NOT EXISTS submit_log AFTER INSERT ON activities BEGIN INSERT INTO audit VALUES(NEW.id,NEW.author,'submit',datetime('now'));END;`);
  const q = (s) => db.prepare(s);
  if (
    !q("PRAGMA table_info(activities)")
      .all()
      .some((column) => column.name === "premium")
  )
    db.exec(
      "ALTER TABLE activities ADD COLUMN premium INTEGER NOT NULL DEFAULT 0",
    );
  return (id, b, res, plan = "free") => {
    q("INSERT OR IGNORE INTO identities VALUES(?,?)").run(id, randomUUID());
    const { ref } = q("SELECT ref FROM identities WHERE id=?").get(id);
    const { role, name } = staff[ref] || {};
    const fail = () => res.status(403).json({ error: 403 });
    const valid = (s, n) =>
      typeof s === "string" &&
      s.split("|").length === 3 &&
      s.split("|").every((v) => v.trim() && v.length <= n);
    if (b.action === "submit") {
      if (role !== "author" || !valid(b.heading, 90) || !valid(b.guide, 1500))
        return fail();
      q(
        "INSERT INTO activities(author,heading,guide,premium) VALUES(?,?,?,?)",
      ).run(ref, b.heading, b.guide, b.premium === true ? 1 : 0);
    } else if (b.action) {
      if (
        role !== "expert" ||
        !name ||
        !["approve", "reject", "withdraw"].includes(b.action) ||
        !Number.isSafeInteger(b.id)
      )
        return fail();
      const next = {
        approve: "published",
        reject: "rejected",
        withdraw: "withdrawn",
      }[b.action];
      db.exec("BEGIN");
      try {
        const result = q(
          "UPDATE activities SET status=?, reviewer=?, reviewed=datetime('now') WHERE id=? AND status=? AND author<>?",
        ).run(
          next,
          name,
          b.id,
          b.action === "withdraw" ? "published" : "pending",
          ref,
        );
        if (!result.changes) {
          db.exec("ROLLBACK");
          return fail();
        }
        q("INSERT INTO audit VALUES(?,?,?,datetime('now'))").run(
          b.id,
          ref,
          b.action,
        );
        db.exec("COMMIT");
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    }
    const items = q(
      "SELECT id,heading,guide,status,reviewer,reviewed,premium FROM activities WHERE (status='published' AND (premium=0 OR ?=1)) OR ?='expert' OR author=? ORDER BY id DESC",
    ).all(["premium", "family"].includes(plan) ? 1 : 0, role || "", ref);
    return res.json({ ref, role, items });
  };
};
