function day(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function low(entries) {
  return (
    entries.at(-1)?.score === 1 ||
    (entries.length >= 2 && entries.slice(-2).every((m) => m.score <= 2))
  );
}
function plan(band, goal, minutes) {
  const mind = [
    [
      "Easy breathing|सहज साँस|સહજ શ્વાસ",
      "Notice each natural breath. Relax your shoulders.|हर साँस पर ध्यान दें। कंधे ढीले रखें।|દરેક શ્વાસ પર ધ્યાન આપો. ખભા ઢીલા રાખો.",
    ],
    [
      "Wind down|आराम करें|આરામ કરો",
      "Dim the lights. Notice sounds around you.|रोशनी कम करें। आसपास की आवाज़ें सुनें।|પ્રકાશ ઓછો કરો. આસપાસના અવાજ સાંભળો.",
    ],
    [
      "Find focus|एकाग्रता|એકાગ્રતા",
      "Choose one small next step. Picture starting it.|एक छोटा कदम चुनें। उसे शुरू करने की कल्पना करें।|એક નાનું પગલું પસંદ કરો. શરૂઆતની કલ્પના કરો.",
    ],
  ];
  const chair = [
    "Seated movement|कुर्सी पर व्यायाम|બેઠા બેઠા હલનચલન",
    "Sit supported. Gently lift and lower your heels. Stop if uncomfortable.|सहारा लेकर बैठें। एड़ियाँ धीरे उठाएँ और रखें। असुविधा हो तो रुकें।|ટેકો લઈને બેસો. એડી ધીમે ઊંચી અને નીચી કરો. તકલીફ થાય તો રોકાઓ.",
  ];
  const walk = [
    "Gentle walk|हल्की सैर|હળવી ચાલ",
    "Walk slowly on level ground. Rest as needed.|समतल जगह पर धीरे चलें। ज़रूरत पर आराम करें।|સપાટ જગ્યાએ ધીમે ચાલો. જરૂર પડે ત્યારે આરામ કરો.",
  ];
  return [
    mind[goal],
    band === "senior" || minutes === 2 ? chair : walk,
    goal === 1
      ? [
          "Bedtime ritual|सोने की तैयारी|સૂવાની તૈયારી",
          "Put screens aside and settle into bed.|स्क्रीन हटाकर आराम करें।|સ્ક્રીન દૂર રાખીને આરામ કરો.",
        ]
      : [
          "Water break|पानी का समय|પાણીનો વિરામ",
          "Pause. Have a sip if thirsty.|रुकें। प्यास हो तो पानी पिएँ।|વિરામ લો. તરસ લાગે તો પાણી પીઓ.",
        ],
  ];
}
module.exports = { day, low, plan };
function clock(time) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const [hour, minute] = time.split(":").map(Number);
  return { hour, minute };
}
function restCount(log, date) {
  const monday = new Date(date);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return Object.entries(log).filter(
    ([d, v]) => d >= monday.toISOString().slice(0, 10) && d < date && v === 1,
  ).length;
}
module.exports.clock = clock;
module.exports.restCount = restCount;
// Traverse local calendar days, including days across a DST change.
function recent(item, now = new Date()) {
  const result = { ...item.log };
  if (item.type !== 3 || !clock(item.time)) return result;
  const { hour, minute } = clock(item.time);
  const created = item.created ?? Number(item.id.replace("kin-", ""));
  for (let i = 0; i < 7; i++) {
    const due = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - i,
      hour,
      minute,
    );
    if (due >= created && now - due >= 3600000) result[day(due)] ??= 4;
  }
  return result;
}
function streak(log, date) {
  let count = 0;
  const d = new Date(date);
  for (let i = 0; i <= Object.keys(log).length; i++) {
    const value = log[d.toISOString().slice(0, 10)];
    if (value === 0) count++;
    else if (i && value !== 1) break;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return count;
}
module.exports.recent = recent;
module.exports.streak = streak;
