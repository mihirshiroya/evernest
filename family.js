const { randomBytes, createHash } = require("node:crypto");
module.exports = function family(db, read, seal) {
  db.exec(`CREATE TABLE IF NOT EXISTS members(id TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE, owner TEXT REFERENCES users ON DELETE CASCADE, handle TEXT UNIQUE, share INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS invites(owner TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE,code TEXT UNIQUE,expires INTEGER)`);
  const care = require("./care").care(db, read, seal);
  const sql = (q) => db.prepare(q);
  const hash = (s) => createHash("sha256").update(s).digest("hex");
  const add = (id, owner) =>
    sql("INSERT INTO members(id,owner,handle) VALUES(?,?,?)").run(
      id,
      owner,
      randomBytes(6).toString("hex"),
    );
  return (id, b, res) => {
    const me = sql("SELECT * FROM members WHERE id=?").get(id);
    const deny = () => res.status(403).json({ error: 403 });
    switch (b.action) {
      case "grant":
      case "medicine":
        return care.act(me, b, res);
      case "invite": {
        if (me && me.owner !== id) return deny();
        if (!me) add(id, id);
        const code = randomBytes(12).toString("hex");
        sql("INSERT OR REPLACE INTO invites VALUES(?,?,?)").run(
          id,
          hash(code),
          Date.now() + 900000,
        );
        return res.json({ code });
      }
      case "join": {
        if (me || typeof b.code !== "string") return deny();
        const row = sql(
          "SELECT owner FROM invites WHERE code=? AND expires>?",
        ).get(hash(b.code), Date.now());
        if (
          !row ||
          sql("SELECT count(*) n FROM members WHERE owner=?").get(row.owner)
            .n >= 6
        )
          return deny();
        add(id, row.owner);
        sql("DELETE FROM invites WHERE owner=?").run(row.owner);
        break;
      }
      case "share":
        if (!me) return deny();
        sql("UPDATE members SET share=? WHERE id=?").run(
          b.enabled === true ? 1 : 0,
          id,
        );
        break;
      case "remove":
        if (
          !me ||
          me.owner !== id ||
          b.handle === me.handle ||
          typeof b.handle !== "string"
        )
          return deny();
        sql("DELETE FROM members WHERE owner=? AND handle=?").run(id, b.handle);
        sql("DELETE FROM invites WHERE owner=?").run(id);
        break;
      case "leave":
        if (!me) return deny();
        sql("DELETE FROM members WHERE id=? OR owner=?").run(id, id);
        sql("DELETE FROM invites WHERE owner=?").run(id);
        break;
      case "list": {
        if (!me) return res.json({ members: [] });
        const members = sql(
          "SELECT members.*,users.data FROM members JOIN users USING(id) WHERE owner=?",
        )
          .all(me.owner)
          .map((m) => {
            const data = read(m.id, m.data);
            return {
              handle: m.handle,
              self: m.id === id,
              owner: m.id === m.owner,
              shared: !!m.share,
              ...care.summary(me, m, data),
            };
          });
        return res.json({ members });
      }
      default:
        return deny();
    }
    return res.json({ success: true });
  };
};
