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
module.exports = band;
