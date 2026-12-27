async function steps(platform, health, now = new Date()) {
  let total;
  if (platform === "android") {
    if (!(await health.initialize())) throw Error("unavailable");
    const access = await health.requestPermission([
      { accessType: "read", recordType: "Steps" },
    ]);
    if (
      !access.some((p) => p.recordType === "Steps" && p.accessType === "read")
    )
      throw Error("permission");
    const midnight = new Date(now);
    midnight.setHours(0, 0, 0, 0);
    const result = await health.aggregateRecord({
      recordType: "Steps",
      timeRangeFilter: {
        operator: "between",
        startTime: midnight.toISOString(),
        endTime: now.toISOString(),
      },
    });
    total = result.COUNT_TOTAL;
  } else if (platform === "ios") {
    const call = (method, options) =>
      new Promise((resolve, reject) =>
        health[method](options, (err, value) =>
          err ? reject(err) : resolve(value),
        ),
      );
    await call("initHealthKit", {
      permissions: { read: [health.Constants.Permissions.Steps], write: [] },
    });
    total = (
      await call("getStepCount", {
        date: now.toISOString(),
        includeManuallyAdded: false,
      })
    ).value;
  }
  if (!Number.isSafeInteger(total) || total < 0) throw Error("no data");
  return total;
}
module.exports = steps;
