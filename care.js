const { randomUUID } = require("node:crypto");
const { clock } = require("./mobile/wellness");
function missed(last, now = new Date()) {
  const local = new Date(+now + 19800000);
  return local.getUTCHours() >= 20 && last !== local.toISOString().slice(0, 10);
}
function care(db, read, seal) {
  db.exec(
    `CREATE TABLE IF NOT EXISTS grants(subject TEXT REFERENCES members ON DELETE CASCADE,helper TEXT REFERENCES members ON DELETE CASCADE,kind TEXT CHECK(kind IN ('check','medicine')),PRIMARY KEY(subject,helper,kind))`,
  );
  const sql = (s) => db.prepare(s);
  const has = (subject, helper, kind) =>
    !!sql("SELECT 1 FROM grants WHERE subject=? AND helper=? AND kind=?").get(
      subject,
      helper,
      kind,
    );
  function summary(me, m, data) {
    const check = has(m.id, me.id, "check");
    return {
      canAdd: has(m.id, me.id, "medicine"),
      check,
      monitor: has(me.id, m.id, "check"),
      manage: has(me.id, m.id, "medicine"),
      late: check && missed(data.ok),
      ok:
        (m.share || check) && /^\d{4}-\d\d-\d\d$/.test(data.ok)
          ? data.ok
          : null,
    };
  }
  function act(me, b, res) {
    const deny = () => res.status(403).json({ error: 403 });
    if (!me || typeof b.handle !== "string") return deny();
    const other = sql(
      "SELECT * FROM members WHERE owner=? AND handle=? AND id<>?",
    ).get(me.owner, b.handle, me.id);
    if (!other) return deny();
    if (b.action === "grant") {
      if (!["check", "medicine"].includes(b.kind)) return deny();
      sql(
        b.enabled === true
          ? "INSERT OR IGNORE INTO grants VALUES(?,?,?)"
          : "DELETE FROM grants WHERE subject=? AND helper=? AND kind=?",
      ).run(me.id, other.id, b.kind);
    } else {
      if (
        !has(other.id, me.id, "medicine") ||
        typeof b.name !== "string" ||
        !b.name.trim() ||
        b.name.length > 60 ||
        typeof b.time !== "string" ||
        !clock(b.time)
      )
        return deny();
      const user = sql("SELECT data FROM users WHERE id=?").get(other.id);
      const data = read(other.id, user.data);
      const items = data.items ?? [];
      if (!Array.isArray(items) || items.length >= 50) return deny();
      data.items = [
        ...items,
        {
          id: "kin-" + randomUUID(),
          created: Date.now(),
          name: b.name.trim(),
          time: b.time,
          type: 3,
          log: {},
          from: me.handle,
        },
      ];
      if (Buffer.byteLength(JSON.stringify(data)) > 255000) return deny();
      sql("UPDATE users SET data=?,rev=rev+1 WHERE id=?").run(
        seal(other.id, data),
        other.id,
      );
    }
    return res.json({ success: true });
  }
  return { summary, act };
}
module.exports = { care, missed };
