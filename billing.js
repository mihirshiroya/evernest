const { randomUUID } = require("node:crypto");
function active(entitlements, now = Date.now()) {
  for (const plan of ["family", "premium"]) {
    const e = entitlements?.[plan];
    if (
      e &&
      (e.expires_date === null ||
        Date.parse(e.expires_date) > now ||
        Date.parse(e.grace_period_expires_date) > now)
    )
      return plan;
  }
  return "free";
}
module.exports = function billing(
  db,
  key = process.env.REVENUECAT_SECRET,
  request = fetch,
) {
  db.exec(
    `CREATE TABLE IF NOT EXISTS subscriptions(id TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE, customer TEXT UNIQUE,plan TEXT DEFAULT 'free',checked INTEGER DEFAULT 0)`,
  );
  const sql = (s) => db.prepare(s);
  function shared(id) {
    return sql(
      "SELECT customer FROM subscriptions JOIN members USING(id) WHERE owner=(SELECT owner FROM members WHERE id=?) AND id<>? AND plan='family'",
    ).all(id, id);
  }
  async function refresh(customer) {
    const r = await request(
      "https://api.revenuecat.com/v1/subscribers/" + customer,
      {
        headers: { Authorization: "Bearer " + key },
        signal: AbortSignal.timeout(7000),
      },
    );
    if (!r.ok) throw Error("billing unavailable");
    const plan = active((await r.json()).subscriber.entitlements);
    sql("UPDATE subscriptions SET plan=?,checked=? WHERE customer=?").run(
      plan,
      Date.now(),
      customer,
    );
    return plan;
  }
  return async (id) => {
    if (!key) return { plan: "free" };
    sql("INSERT OR IGNORE INTO subscriptions(id,customer) VALUES(?,?)").run(
      id,
      randomUUID(),
    );
    const { customer } = sql(
      "SELECT customer FROM subscriptions WHERE id=?",
    ).get(id);
    const own = await refresh(customer);
    if (own !== "free") return { customer, plan: own };
    for (const row of shared(id)) {
      if (
        (await refresh(row.customer)) === "family" &&
        shared(id).some((m) => m.customer === row.customer)
      )
        return { customer, plan: "family", shared: true };
    }
    return { customer, plan: own };
  };
};
module.exports.active = active;
