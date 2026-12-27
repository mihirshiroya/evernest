const { plan, low, day } = require("./wellness");
const test = require("node:test"),
  assert = require("node:assert/strict");
test("localized daily cards, supported senior routine and local date", () => {
  for (const g of [0, 1, 2])
    for (const m of [2, 5, 15]) {
      const cards = plan("senior", g, m);
      assert.equal(cards.length, 3);
      assert.match(cards[1][0], /Seated/);
      for (const s of cards.flat()) assert.equal(s.split("|").length, 3);
    }
  assert.equal(day(new Date(2026, 0, 1)), "2026-01-01");
});
test("low mood support", () => {
  for (const [a, want] of [
    [[1], true],
    [[2], false],
    [[2, 2], true],
    [[1, 4], false],
  ])
    assert.equal(low(a.map((score) => ({ score }))), want);
});
test("local reminder times and Monday rest reset", () => {
  const { clock, restCount } = require("./wellness");
  assert.deepEqual(clock("00:01"), { hour: 0, minute: 1 });
  assert.equal(clock("24:00"), null);
  const log = { "2026-01-02": 1, "2026-01-03": 1 };
  assert.equal(restCount(log, "2026-01-04"), 2);
  assert.equal(restCount(log, "2026-01-05"), 0);
});
test("guided activities and crisis cues in three languages", () => {
  const { risk, routines, ground } = require("./library");
  for (const text of [...routines.flat(), ...ground])
    assert.equal(text.split("|").filter(Boolean).length, 3);
  for (const cue of ["hurt myself", "आत्महत्या", "આપઘાત"]) assert.ok(risk(cue));
  assert.ok(!risk("a pleasant day"));
});
test("medicine grace period crosses midnight and respects creation and manual logs", () => {
  const { recent, streak } = require("./wellness");
  const item = {
    type: 3,
    time: "23:30",
    created: +new Date(2026, 0, 1),
    log: {},
  };
  assert.deepEqual(recent(item, new Date(2026, 0, 2, 0, 29)), {});
  assert.deepEqual(recent(item, new Date(2026, 0, 2, 0, 30)), {
    "2026-01-01": 4,
  });
  item.log["2026-01-01"] = 3;
  assert.deepEqual(recent(item, new Date(2026, 0, 2, 0, 31)), item.log);
  assert.equal(
    streak({ "2026-01-01": 0, "2026-01-02": 1, "2026-01-03": 0 }, "2026-01-04"),
    2,
  );
});
test("step adapters request read-only access, respect denial and use local midnight", async () => {
  const steps = require("./steps");
  const now = new Date(2026, 0, 8, 13);
  const android = {
    initialize: async () => true,
    requestPermission: async () => [],
    aggregateRecord: async ({ timeRangeFilter: r }) => {
      assert.equal(r.startTime, new Date(2026, 0, 8).toISOString());
      return { COUNT_TOTAL: 200 };
    },
  };
  await assert.rejects(steps("android", android), /permission/);
  android.requestPermission = async (p) => p;
  assert.equal(await steps("android", android, now), 200);
  const ios = {
    Constants: { Permissions: { Steps: "Steps" } },
    initHealthKit: ({ permissions: p }, cb) => {
      assert.deepEqual(p, { read: ["Steps"], write: [] });
      cb();
    },
    getStepCount: (o, cb) => cb(null, { value: 98 }),
  };
  assert.equal(await steps("ios", ios, now), 98);
});
