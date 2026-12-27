const { missed } = require("./care");
async function send(to, body) {
  const response = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + process.env.EXPO_ACCESS_TOKEN,
    },
    body: JSON.stringify({ to, body, title: "Kinwell", ttl: 3600 }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok || (await response.json()).data?.status !== "ok")
    throw Error("Push rejected");
}
module.exports = function alerts(db, read, deliver = send) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS devices(sid TEXT PRIMARY KEY REFERENCES sessions ON DELETE CASCADE,token TEXT UNIQUE,body TEXT,last TEXT)",
  );
  const sql = (q) => db.prepare(q);
  function register(sid, b, res) {
    if (b.disable) {
      sql("DELETE FROM devices WHERE sid=?").run(sid);
      return res.json({ ok: true });
    }
    if (!process.env.EXPO_ACCESS_TOKEN && deliver === send)
      return res.status(503).json({ error: 503 });
    if (
      typeof b.token !== "string" ||
      !/^Expo(nent)?PushToken\[[A-Za-z0-9_-]{10,180}\]$/.test(b.token)
    )
      return res.status(400).json({ error: 400 });
    const body = [
      "Check your family updates",
      "परिवार के अपडेट देखें",
      "પરિવારની માહિતી જુઓ",
    ].find((x) => x === b.body);
    sql("INSERT OR REPLACE INTO devices VALUES(?,?,?,NULL)").run(
      sid,
      b.token,
      body || "Check your family updates",
    );
    return res.json({ ok: true });
  }
  async function tick(now = new Date()) {
    if (!missed(null, now)) return;
    const day = new Date(+now + 19800000).toISOString().slice(0, 10);
    for (const { sid } of sql(
      "SELECT sid FROM devices WHERE last IS NOT ?",
    ).all(day)) {
      const rows =
        sql(`SELECT devices.*,subject,data FROM devices JOIN sessions USING(sid)
 JOIN grants ON helper=sessions.id JOIN users ON users.id=subject
 WHERE kind='check' AND expiry>? AND devices.sid=?`).all(+now, sid);
      if (!rows.some((r) => missed(read(r.subject, r.data).ok, now))) continue;
      const { token, body } = rows[0];
      await deliver(token, body);
      sql("UPDATE devices SET last=? WHERE sid=? AND token=?").run(
        day,
        sid,
        token,
      );
    }
  }
  return { tick, register };
};
