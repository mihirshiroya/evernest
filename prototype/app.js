const $ = (q) => document.querySelector(q);
const groups = {
  "Daily wellness":
    "Today:house|Daily plan:list-filter|Activity player:timer|Activity complete:circle-check|Offline mode:cloud-off",
  "Getting started":
    "Welcome:sunrise|Age check:calendar-days|Age restriction:lock|Sign in:mail|Create account:user-round|Phone verification:smartphone|Enter code:key-round",
  "Explore & sleep":
    "Explore:compass|Guided breathing:wind|Movement library:activity|Chair yoga:armchair|Sleep sounds:headphones|Bedtime story:book-open|Wind down:moon",
  "Mind & journal":
    "Mind:heart|Mood saved:circle-check|Journal lock:lock|Journal:notebook-pen|New entry:pen-line|Voice note:mic|Support:hand-heart",
  Tracking:
    "Track:chart-no-axes-column|Habit builder:calendar-days|Water reminders:droplets|Bedtime reminder:alarm-clock|Step import:footprints|Medicines:pill|Add medicine:plus|Medicine log:clock-3",
  "Family & care":
    "Family:users|Invite family:plus|Join family:mail|Caregiver access:shield-check|Missed check-in:bell|Trusted contact:phone|Senior home:house|Daily check-in:heart-pulse",
  Account:
    "Me:circle-user-round|Accessibility:accessibility|Membership:wallet-cards|Subscription:badge-check|Export data:download|Delete account:trash-2",
  Staff:
    "Content studio:pen-line|Submit activity:file-check-2|Expert review:badge-check|Published:circle-check",
};
const screens = Object.entries(groups).flatMap(([group, s]) =>
  s.split("|").map((pair) => {
    const [name, icon] = pair.split(":");
    return { name, icon, group, id: name.toLowerCase().replaceAll(" ", "-") };
  }),
);
const lookup = (name) => screens.find((s) => s.name === name);
const icon = (name) =>
  `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const logo = `<svg viewBox="0 0 42 42"><path fill="#196650" d="M20 39C8 39 1 32 1 18c13 0 19 7 19 21Z"/><path fill="#83ac76" d="M22 39c0-14 6-21 19-21 0 14-7 21-19 21Z"/><circle cx="21" cy="10" r="8" fill="#ed9556"/></svg>Kinwell`;
const art = (name) => '<i class="art ' + name + '" aria-hidden="true"></i>';
const lotus = art("heart"),
  move = art("yoga"),
  water = art("water"),
  night = art("moon");
const landscape = '<div class="panorama"></div>';
let current,
  timer,
  timeout,
  folded = new Set(),
  state = {};
function reset() {
  state = {
    goal: "Calm",
    range: "Week",
    day: 6,
    focus: 0,
    min: 5,
    done: [0],
    task: 1,
    mood: 4,
    tag: "Home",
    glass: 4,
    logged: "Pending",
    sharing: true,
    med: false,
    care: false,
    stage: 0,
    steps: 3248,
    days: 4,
    plan: "Family",
    large: false,
    contrast: false,
    lang: "English",
    voice: false,
    playing: false,
    invite: false,
    joined: false,
    ok: false,
    submitted: false,
    published: false,
    entry: false,
    habit: false,
  };
  stop();
}
function stop() {
  clearInterval(timer);
  timer = null;
  state.playing = false;
}
function go(name) {
  const item = lookup(name);
  if (!item) return message("Preview only");
  if (location.hash === "#" + item.id) route();
  else location.hash = item.id;
}
function route() {
  hideGallery();
  stop();
  current = screens.find((s) => s.id === location.hash.slice(1)) || screens[0];
  left =
    current.name === "Voice note"
      ? 18
      : current.name === "Sleep sounds"
        ? 900
        : state.min * 60;
  document.body.classList.remove("open");
  folded.delete(current.group);
  $("#search input").value = "";
  library();
  render();
  $("#scroll").scrollTop = 0;
  $("#library .on")?.scrollIntoView({ block: "nearest" });
  $("#toast").style.display = "none";
}
function message(text) {
  const toast = $("#toast");
  toast.textContent = text;
  toast.style.display = "block";
  clearTimeout(timeout);
  timeout = setTimeout(() => (toast.style.display = "none"), 2600);
}
const btn = (label, to, cls = "", ic = "") =>
  `<button class="button ${cls}" data-action="${to}">${ic ? icon(ic) : ""}${label}</button>`;
const round = (ic, to, cls = "") =>
  `<button aria-label="${to}" class="round ${cls}" data-action="${to}">${icon(ic)}</button>`;
const link = (label, to) =>
  `<button class="link" data-action="${to}">${label}</button>`;
const row = (...els) => `<div class="row">${els.join("")}</div>`;
const line = (...els) => `<div class="line">${els.join("")}</div>`;
const card = (html, color = "") => `<div class="card ${color}">${html}</div>`;
const text = (s) => `<p>${s}</p>`;
const intro = (title, sub = "") =>
  `<div><h1>${title}</h1>${sub ? text(sub) : ""}</div>`;
const field = (title, value = "", type = "text") =>
  `<label class="field">${title}<input type="${type}" value="${value}" autocomplete="off"></label>`;
const heading = (title, label = "", to = "") =>
  line(`<h2>${title}</h2>`, label ? link(label, to) : "");
const stack = (...items) => `<div class="stack">${items.join("")}</div>`;
const choice = (
  name,
  sub = "",
  to = name,
  ic = lookup(to)?.icon || "chevron-right",
  color = "mint",
) =>
  `<button class="choice" data-action="${to}"><span class="round ${color}">${icon(ic)}</span><span><b>${name}</b>${sub ? `<small>${sub}</small>` : ""}</span>${icon("chevron-right")}</button>`;
const chips = (items, key) =>
  `<div class="row wrap">${items.map((v) => `<button class="chip ${state[key] == v ? "active" : ""}" data-action="set:${key}:${v}">${v}${key === "min" ? " min" : ""}</button>`).join("")}</div>`;
const tile = (label, title, sub, art, tone, to, done = false) =>
  `<button class="tile ${tone}" data-action="${to}">${art}<span><span class="kicker">${label}</span><b>${title}</b><small>${sub}</small></span><span class="round ${done ? "active" : ""}">${icon(done ? "check" : "arrow-right")}</span></button>`;
const hero = (title, kicker, sub = "", tag = "") =>
  `<div class="hero">${landscape}<div class="kicker">${kicker}</div><h1>${title}</h1>${sub ? text(sub) : ""}${tag ? `<div class="tag">${icon("circle-check")}${tag}</div>` : ""}</div>`;
const figure = (art, color = "mint") =>
  `<div class="figure ${color}">${art}</div>`;
const progress = (v) =>
  `<div class="track"><div style="width:${v}%"></div></div>`;
const toggle = (label, key) =>
  line(
    "<b>" + label + "</b>",
    `<button role="switch" aria-checked="${!!state[key]}" class="chip ${state[key] ? "active" : ""}" data-action="toggle:${key}">${state[key] ? "On" : "Off"}</button>`,
  );
const note = (s) => `<small style="display:block">${s}</small>`;
const demo = (s) => "demo:" + s;
const names = design.tabs.labels;
function library() {
  const q = $("#search input").value.trim().toLowerCase();
  $("#library").innerHTML =
    Object.keys(groups)
      .map((g, i) => {
        const matches = screens.filter(
          (s) => s.group === g && (g + " " + s.name).toLowerCase().includes(q),
        );
        if (!matches.length) return "";
        const hide = !q && folded.has(g);
        return (
          `<button class="group ${hide ? "fold" : ""}" data-action="fold:${i}">${g}${icon("chevron-down")}</button>` +
          (hide
            ? ""
            : matches
                .map(
                  (s) =>
                    `<button class="menuitem ${s === current ? "on" : ""}" data-action="${s.name}">${icon(s.icon)}${s.name}</button>`,
                )
                .join(""))
        );
      })
      .join("") || card("No screens found");
}
function render() {
  const { name: n, group: g } = current,
    i = screens.indexOf(current);
  $("#crumb").innerHTML = `<span>${g}</span>${icon("chevron-right")}${n}`;
  $("footer").innerHTML =
    round("chevron-left", "previous") +
    `<span>${String(i + 1).padStart(2, "0")} &nbsp; / &nbsp; ${screens.length}</span>` +
    round("chevron-right", "next");
  const start = g === "Getting started",
    senior = n === "Senior home" || n === "Daily check-in";
  const active = names[Object.keys(groups).indexOf(g) - 1] || "Today";
  const tab = n === "Medicines" ? "Track" : n === "Support" ? "Mind" : active;
  const root = names.includes(n) || senior || n === "Welcome";
  $("#phone").dataset.screen = current.id;
  const profile = row(
    '<button aria-label="Profile" class="portrait" data-action="Me"></button>',
    link(
      icon("footprints") + " " + state.steps.toLocaleString() + " steps",
      "Step import",
    ),
  );
  const top = root
    ? start
      ? '<div class="appTitle">' + logo + "</div>"
      : profile
    : row(round("chevron-left", "back"), "<b>" + n + "</b>");
  const right =
    n === "Today"
      ? round("zap", "Daily plan")
      : n === "Support"
        ? ""
        : n === "Track"
          ? round("bell", "Missed check-in")
          : link("Help", "Support");
  $("#scroll").innerHTML =
    '<div class="bar">' + top + right + "</div>" + body(n);
  $("#tabs").innerHTML = (
    start || g === "Staff"
      ? []
      : senior
        ? ["Today", "Medicines", "Family", "Support"]
        : names
  )
    .map(
      (name) =>
        `<button data-action="${name}" class="${name === tab || name === n ? "on" : ""}"><span>${icon(lookup(name).icon)}</span>${name === "Support" ? "Help" : name}</button>`,
    )
    .join("");
  $("#scroll").className =
    (state.large || senior ? "big " : "") + (state.contrast ? "high" : "");
}

const tasks = () => [
  [
    "Mind",
    state.goal === "Sleep"
      ? "Wind down"
      : state.goal === "Energy"
        ? "Find your focus"
        : "Easy breathing",
    lotus,
    "lilac",
    "Settle in and notice your natural breath. Gently bring your attention back when it wanders.",
  ],
  [
    "Move",
    state.min === 2 ? "Shoulder rolls" : "Gentle stretch",
    move,
    "sand",
    "Sit tall with your feet on the floor. Slowly roll your shoulders back. Rest whenever you need to.",
  ],
  [
    "Care",
    state.goal === "Sleep" ? "Bedtime ritual" : "Water break",
    water,
    "mint",
    "Take a quiet pause and sip some water if you feel thirsty.",
  ],
];
const player = (label, art, tone, guide) =>
  figure(art, tone) +
  intro(label, guide) +
  `<div class="center clock" id="clock">${time()}</div>` +
  row(
    btn(
      state.playing ? "Pause" : "Start",
      "timer",
      "",
      state.playing ? "pause" : "play",
    ),
    btn("Finish", "finish", "secondary", "check"),
  );
const time = () =>
  Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
const menus = (...list) =>
  stack(...list.map((x) => (Array.isArray(x) ? choice(...x) : choice(x))));
const edit = (label, s) =>
  `<label class="field">${label}<textarea>${s}</textarea></label>`;
const moodNames = ["Very low", "Low", "Okay", "Good", "Great"];
const person = (letter, name, role, to) =>
  `<button class="choice" data-action="${to}"><span class="avatar">${letter}</span><span><b>${name}</b><small>${role}</small></span>${icon("chevron-right")}</button>`;
const checkRow = (s) => row(icon("circle-check"), s);
const staffStory = () =>
  card(
    '<div class="kicker">Movement · 5 minutes</div>' +
      heading("A gentle start") +
      text(
        "Sit comfortably. Let your hands rest on your thighs. Notice your posture and relax your shoulders.",
      ) +
      text("आराम से बैठें। कंधे ढीले रखें।") +
      text("આરામથી બેસો. ખભા ઢીલા રાખો."),
    "sand",
  );

function stats(s) {
  const values = {
    steps: [s.steps.toLocaleString(), "Steps"],
    minutes: [s.done.length * s.min, "Minutes"],
    completed: [s.done.length + "/3", "Activities"],
  };
  return (
    '<div class="stat">' +
    line(
      row(icon("zap"), "<h2>Active stats</h2>"),
      round("arrow-up-right", "Track"),
    ) +
    '<div class="values">' +
    design.stats.items
      .map(
        (id) =>
          '<button data-action="' +
          (id === "steps" ? "Step import" : "Daily plan") +
          '"><strong>' +
          values[id][0] +
          "</strong>" +
          values[id][1] +
          "</button>",
      )
      .join("") +
    "</div></div>"
  );
}
function summary(s) {
  const values = [6302, 8510, 5127, 7233, 4586, 6790, s.steps],
    selected = Number(s.day);
  return (
    intro("Activity summary") +
    card(
      line(
        row(icon("footprints"), "<h3>Walking steps</h3>"),
        chips(["Day", "Week"], "range"),
      ) +
        (s.range === "Day"
          ? '<div class="dayTotal">' +
            values[selected].toLocaleString() +
            " <small>steps · " +
            ["Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon"][selected] +
            "</small></div>" +
            progress(values[selected] / 100)
          : '<div class="bars">' +
            values
              .map(
                (value, i) =>
                  '<button aria-label="' +
                  value +
                  ' steps" class="' +
                  (selected === i ? "current" : "") +
                  '" data-action="set:day:' +
                  i +
                  '"><span style="height:' +
                  Math.round(value / 92 + 15) +
                  'px"><b>' +
                  value.toLocaleString() +
                  "</b></span>" +
                  ["Tu", "We", "Th", "Fr", "Sa", "Su", "Mo"][i] +
                  "</button>",
              )
              .join("") +
            "</div>") +
        line(note("Last 7 days"), link("Import steps", "Step import")),
    ) +
    '<div class="pair">' +
    card(
      row(
        '<i class="round mint">' + icon("droplets") + "</i>",
        "<b>Water</b>",
      ) +
        "<strong>" +
        s.glass +
        "<small> glasses</small></strong>" +
        link("Add a glass", "glass"),
    ) +
    card(
      row('<i class="round sand">' + icon("flame") + "</i>", "<b>Active</b>") +
        "<strong>" +
        s.days +
        "<small> days</small></strong>" +
        link("View habits", "Habit builder"),
    ) +
    "</div>" +
    card(
      line(
        row(icon("trophy"), "<h2>Daily goals</h2>"),
        round("plus", "Habit builder"),
      ) +
        menus(
          ["Water reminders", "Daily", "Water reminders"],
          ["Medicines", "1 scheduled"],
          ["Bedtime reminder", "10:00 PM"],
          ["Step import", s.steps.toLocaleString() + " steps"],
        ),
    ) +
    heading("This week") +
    progress((s.days * 100) / 7)
  );
}
function wellbeing(s) {
  const i = s.focus,
    items = [
      ["Mind & body", lotus],
      ["Rest & sleep", night],
      ["Gentle movement", move],
    ];
  return (
    intro(items[i][0]) +
    '<div class="labels"><span>Mind</span><span>Movement</span><span>Rest</span></div>' +
    '<div class="carousel">' +
    round("chevron-left", "rotate:-1") +
    items[i][1] +
    round("chevron-right", "rotate:1") +
    "</div>" +
    tile("Evening", "Wind down", "Sleep routine", night, "mint", "Wind down") +
    tile("Guided", "Chair yoga", "5 min · Seated", move, "sand", "Chair yoga")
  );
}
function body(n) {
  const s = state,
    a = tasks()[s.task],
    min = s.min + " min",
    d = s.done.length;
  const days = card(
    line(
      "<b>Weekly progress</b>",
      "<small>" + s.days + " active days</small>",
    ) +
      progress((s.days * 100) / 7) +
      note("Two rest days each week. Take one whenever you need it."),
    "mint",
  );
  const meds = card(
    line("<b>Vitamin D</b>", icon("pill")) +
      heading("8:00 AM") +
      note(s.logged === "Pending" ? "No entry yet" : s.logged) +
      row(btn("Taken", "taken"), btn("Skip", "skip", "secondary")),
    "sand",
  );
  const fam = stack(
    person("A", "Asha", "Mum · Senior", "Senior home"),
    person("D", "Dev", "Brother · Caregiver", "Caregiver access"),
  );
  const tabs = chips(["Calm", "Energy", "Sleep"], "goal");
  const timer = field("Time", "08:00", "time");
  const privacy = note(
    "Fictional data only. This prototype does not save information to an account.",
  );
  switch (n) {
    case "Today":
    case "Offline mode":
      return (
        (n === "Offline mode"
          ? card(
              row(icon("cloud-off"), "Offline · Changes are temporary") +
                link("Reconnect", "Today"),
              "sand",
            )
          : "") +
        (n === "Today"
          ? '<div class="welcome">' +
            intro("Hey, Mira", "Monday, 14 July") +
            row(
              text("A little time for you."),
              link(icon("flame") + " " + s.days + " days", "Track"),
            ) +
            "</div>" +
            stats(s)
          : intro("Your saved activities")) +
        line(
          "<h2>Your daily plan</h2>",
          link(icon("list-filter") + " " + s.goal, "Daily plan"),
        ) +
        chips([2, 5, 15], "min") +
        stack(
          ...tasks().map(([label, title, art, tone], i) =>
            tile(
              label,
              title,
              s.done.includes(i) ? "Completed · " + min : min,
              art,
              tone,
              "task:" + i,
              s.done.includes(i),
            ),
          ),
        ) +
        choice("How are you feeling?", "Check in with yourself", "Mind")
      );
    case "Daily plan":
      return (
        intro("Make it yours", "Choose what you need most today.") +
        figure(lotus, "lilac") +
        heading("My focus") +
        tabs +
        heading("Time per activity") +
        chips([2, 5, 15], "min") +
        card(
          tasks()
            .map((t) => checkRow(t[1]))
            .join(""),
        ) +
        btn("View my day", "Today")
      );
    case "Activity player":
      return player(a[1], a[2], a[3], a[4]);
    case "Activity complete":
      return (
        hero(
          "Nicely done!",
          "Activity complete",
          "",
          Math.max(1, d) + " of 3 complete",
        ) +
        intro(
          "A little time for you",
          "Every small step counts. Take a moment to notice how you feel.",
        ) +
        btn("Check my mood", "Mind") +
        btn("Back to today", "Today", "secondary")
      );
    case "Welcome":
      return (
        hero(
          "Room to<br>feel well",
          "Welcome to Kinwell",
          "",
          "Mind, body & family",
        ) +
        intro(
          "A moment for you",
          "Build a daily rhythm with small, gentle activities.",
        ) +
        chips(["English", "हिन्दी", "ગુજરાતી"], "lang") +
        btn(
          s.lang === "English"
            ? "Get started"
            : s.lang === "हिन्दी"
              ? "शुरू करें"
              : "શરૂ કરો",
          "Age check",
        ) +
        btn("Sign in", "Sign in", "secondary") +
        choice("Accessibility", "", "Accessibility")
      );
    case "Age check":
      return (
        figure(lotus, "lilac") +
        intro(
          "When were you born?",
          "Your date of birth helps us choose the right experience.",
        ) +
        field("Date of birth", "1997-06-17", "date") +
        btn("Continue", "age") +
        privacy
      );
    case "Age restriction":
      return (
        figure(water) +
        intro(
          "Thanks for visiting",
          "Kinwell isn’t available for this age yet. You can still access support.",
        ) +
        btn("Find support", "Support") +
        privacy
      );
    case "Sign in":
    case "Create account":
      return (
        intro(
          n === "Sign in" ? "Welcome back" : "Join Kinwell",
          "Use the sample details to explore the app.",
        ) +
        field("Email", "mira@example.test") +
        field("Password", "example-only", "password") +
        btn(n, "Today") +
        row(
          btn("Google", "Today", "secondary"),
          btn("Apple", "Today", "secondary"),
        ) +
        btn(
          "Continue with phone",
          "Phone verification",
          "secondary",
          "smartphone",
        ) +
        link(
          n === "Sign in" ? "Create account" : "Already a member? Sign in",
          n === "Sign in" ? "Age check" : "Sign in",
        ) +
        privacy
      );
    case "Phone verification":
      return (
        intro(
          "Your phone number",
          "Preview verification without sending an SMS.",
        ) +
        field("Mobile number", "+91 00000 00000", "tel") +
        btn("Send code", "Enter code") +
        privacy
      );
    case "Enter code":
      return (
        intro("Enter your code", "Use the sample six-digit code below.") +
        field("SMS code", "123456") +
        btn("Verify & continue", "Today") +
        link("Resend code", demo("Demo code · 123456"))
      );
    case "Explore":
      return (
        intro("Explore", "A little something for every kind of day.") +
        stack(
          tile(
            "Mind",
            "Guided breathing",
            "5 min · Guided",
            lotus,
            "lilac",
            "Guided breathing",
          ),
          tile(
            "Body",
            "Move gently",
            "Chair, desk & home",
            move,
            "sand",
            "Movement library",
          ),
          tile(
            "Sleep",
            "Ocean waves",
            "15 min · Soundscape",
            night,
            "sky",
            "Sleep sounds",
          ),
        ) +
        heading("Evening rituals") +
        menus(
          "Bedtime story",
          "Wind down",
          ...(s.published ? ["Published"] : []),
        )
      );
    case "Guided breathing":
      return player(
        "Easy breathing",
        lotus,
        "lilac",
        "Let your breath move at its own pace. Notice the air at your nose.",
      );
    case "Movement library":
      return (
        intro(
          "Move gently",
          "Find a comfortable position and rest as needed.",
        ) +
        figure(move, "sand") +
        menus(
          ["Chair yoga", "5 min · Seated"],
          ["Desk stretch", "2 min", "task:1", "armchair"],
          ["Home movement", "5 min", "task:1", "dumbbell"],
          ["Seated balance", "5 min", "Chair yoga", "activity"],
        )
      );
    case "Chair yoga":
      return player(
        "Chair yoga",
        move,
        "sand",
        "Place both feet on the floor. Let your hands rest on your thighs. Gently lengthen your back, then relax.",
      );
    case "Sleep sounds":
      return (
        player(
          "Ocean waves",
          night,
          "sky",
          "Imagine a quiet shoreline. Playback is simulated in this demo.",
        ) + choice("Bedtime story")
      );
    case "Bedtime story":
      return (
        figure(night, "sky") +
        intro(
          "The little silver path",
          "A small boat rested by a quiet bank. One by one the lights across the river went out. The moon left a little silver path on the water. The boat rocked gently until the river was still.",
        ) +
        btn(
          s.playing ? "Pause narration" : "Listen · Demo",
          "timer",
          "",
          s.playing ? "pause" : "volume-2",
        ) +
        btn("Wind down", "Wind down", "secondary")
      );
    case "Wind down":
      return (
        progress((s.stage + 1) * 25) +
        note("STEP " + (s.stage + 1) + " OF 4") +
        figure(s.stage === 1 ? lotus : night, "sky") +
        intro(
          ["Dim the lights", "Easy breathing", "Bedtime story", "Good night"][
            s.stage
          ],
          [
            "Set your alarm and silence distractions.",
            "Let your shoulders relax with each breath.",
            "The moon left a silver path on the river. A small boat drifted quietly to sleep.",
            "Put the screen aside and settle comfortably.",
          ][s.stage],
        ) +
        btn(s.stage === 3 ? "Finish routine" : "Next step", "stage") +
        choice("Bedtime reminder")
      );
    case "Mind":
      return (
        wellbeing(s) +
        heading("How do you feel?") +
        card(
          line(
            ...["frown", "meh", "circle-user-round", "smile", "smile-plus"].map(
              (ic, i) =>
                round(
                  ic,
                  "set:mood:" + (i + 1),
                  s.mood === i + 1 ? "active" : "",
                ),
            ),
          ) + `<h2 class="center">${moodNames[s.mood - 1]}</h2>`,
          "lilac",
        ) +
        heading("What’s on your mind?") +
        chips(["Home", "Work", "Health"], "tag") +
        edit("Optional note", "A quiet morning helped.") +
        btn("Save mood", "mood") +
        menus(
          ["Private journal", "Protected with device lock", "Journal lock"],
          ["Calm-down tools", "Grounding & support", "Support"],
        )
      );
    case "Mood saved":
      return (
        figure(lotus, "lilac") +
        intro("Check-in saved", "Thanks for making time to reflect.") +
        card(
          heading("Last seven days") +
            line(
              ...[4, 3, 2, 4, 5, 3, s.mood].map(
                (v, i) =>
                  `<div class="center"><div style="height:${v * 14}px;background:#679d86;border-radius:9px;width:18px"></div><small>${"TWTFSSM"[i]}</small></div>`,
              ),
            ),
        ) +
        btn("Write a reflection", "New entry") +
        btn("Return home", "Today", "secondary")
      );
    case "Journal lock":
      return (
        figure(lotus, "lilac") +
        intro(
          "Just for you",
          "Your journal is private. Preview the unlock step to open your entries.",
        ) +
        btn("Unlock journal", "Journal", "", "lock-keyhole") +
        note("Device authentication is simulated.")
      );
    case "Journal":
      return (
        intro("My journal", "Only you can see these entries.") +
        row(
          btn("Write", "New entry", "", "pen-line"),
          btn("Record", "Voice note", "secondary", "mic"),
        ) +
        card(
          note("MONDAY · 14 JULY") +
            heading("A little calm") +
            text("I made tea, put my phone away and listened to the rain."),
          "lilac",
        ) +
        (s.entry ? card(checkRow("New demo entry saved")) : "") +
        choice("Sunday reflection", "Voice note · 00:18", "Voice note") +
        btn("Lock journal", "Journal lock", "secondary", "lock")
      );
    case "New entry":
      return (
        intro("What helped today?", "Monday, 14 July") +
        edit("Your thoughts", "A walk with Asha made me smile.") +
        btn("Save & lock", "saveEntry") +
        btn("Add a voice note", "Voice note", "secondary", "mic") +
        privacy
      );
    case "Voice note":
      return (
        intro("Voice note", "A short space to speak your thoughts.") +
        card(
          `<div class="center clock" id="clock">${time()}</div><div class="line" style="height:90px;gap:4px">${Array.from({ length: 36 }, (_, i) => `<i style="background:#806da6;height:${10 + Math.abs(Math.sin(i) * Math.cos(i / 4)) * 76}px;flex:1;border-radius:4px"></i>`).join("")}</div>`,
          "lilac",
        ) +
        btn(
          s.playing ? "Stop & save" : "Start recording",
          s.playing ? "saveEntry" : "timer",
          "",
          s.playing ? "square" : "mic",
        ) +
        btn("Cancel", "Journal", "secondary") +
        note("Simulated recording. Your microphone stays off.")
      );
    case "Support":
      return (
        intro(
          "Support in India",
          "If you’re in immediate danger, contact local emergency services.",
        ) +
        btn(
          "Emergency · 112",
          demo("Calls disabled in prototype"),
          "danger",
          "phone",
        ) +
        btn(
          "Tele-MANAS · 14416",
          demo("Calls disabled in prototype"),
          "",
          "phone",
        ) +
        choice(
          "Call trusted contact",
          "Dev · Demo only",
          demo("Calls disabled in prototype"),
          "users",
        ) +
        card(
          heading("Find your footing") +
            text("1. Feel your feet on the floor.") +
            text("2. Name three things you can see.") +
            text("3. Notice two sounds around you."),
          "mint",
        ) +
        link("Try guided breathing", "Guided breathing")
      );

    case "Track":
      return summary(s);
    case "Habit builder":
      return (
        intro("Build a habit", "A small promise to yourself.") +
        field("Habit", "Morning walk") +
        timer +
        days +
        row(btn("Complete", "habit"), btn("Rest day", "rest", "secondary")) +
        btn("Save daily reminder", "Track", "secondary")
      );
    case "Water reminders":
      return (
        figure(water) +
        intro("Water break", "Set a daily reminder for a pause.") +
        timer +
        toggle("Daily reminder", "water") +
        btn("Save reminder", "Track")
      );
    case "Bedtime reminder":
      return (
        figure(night, "sky") +
        intro("Make space for sleep") +
        field("Wind-down time", "22:00", "time") +
        toggle("Daily reminder", "sleep") +
        btn("Save reminder", "Track") +
        btn("Try wind-down", "Wind down", "secondary")
      );
    case "Step import":
      return (
        intro("Today’s steps", "Read only your step total from your device.") +
        card(
          icon("footprints") +
            `<div class="clock">${s.steps.toLocaleString()}</div>` +
            note("Monday · 14 July"),
          "mint",
        ) +
        btn("Import from HealthKit", "sync") +
        btn("Import from Health Connect", "sync", "secondary") +
        note("Sample steps only. No health records are accessed.")
      );
    case "Medicines":
      return (
        intro("My medicines", "Monday · 14 July") +
        meds +
        (s.med
          ? card(heading("Evening reminder") + note("8:00 PM · Scheduled"))
          : "") +
        btn("Add medicine", "Add medicine", "", "plus") +
        choice("Medicine log") +
        note("Reminders can be delayed. Keep a backup alarm for medicines.")
      );
    case "Add medicine":
      return (
        intro("New reminder", "Use a sample name to preview a daily alert.") +
        field("Medicine name", "Evening reminder") +
        field("Local time", "20:00", "time") +
        toggle("Daily alert", "alert") +
        btn("Save medicine", "addmed") +
        privacy
      );
    case "Medicine log":
      return (
        intro("Vitamin D", "Daily · 8:00 AM") +
        card(
          [s.logged, "Taken", "Skipped", "Missed", "Taken"]
            .map((v, i) => line("July " + (14 - i), "<b>" + v + "</b>"))
            .join(""),
        ) +
        note(
          "Missed means there was no entry within an hour of the reminder.",
        ) +
        btn("Back to medicines", "Medicines")
      );
    case "Family":
      return (
        intro("My family", s.joined ? "4 of 6 profiles" : "3 of 6 profiles") +
        card(
          line("<b>Today’s check-in</b>", icon("heart-handshake")) +
            text(
              s.ok
                ? "Checked in at 9:41 AM"
                : "Let your family know how you are.",
            ) +
            btn(s.ok ? "Checked in" : "I’m OK", "ok"),
          "mint",
        ) +
        fam +
        (s.joined ? person("N", "Nia", "New member", "Caregiver access") : "") +
        row(
          btn("Invite", "Invite family", "", "plus"),
          btn("Join", "Join family", "secondary"),
        ) +
        menus("Caregiver access", "Trusted contact", "Missed check-in")
      );
    case "Invite family":
      return (
        intro(
          "Bring family together",
          "Each invite works once and expires after 15 minutes.",
        ) +
        card(
          note("SAMPLE INVITE") +
            "<h2>KW8R · 7H24</h2>" +
            btn("Copy demo code", "copy", "", "copy"),
          "mint",
        ) +
        fam +
        btn("Done", "Family", "secondary")
      );
    case "Join family":
      return (
        intro("Join a family") +
        field("Invitation code", "KW8R7H24") +
        card(
          heading("Mira’s family") +
            text(
              "Your journal, mood and activity are private. Choose what to share after joining.",
            ),
          "mint",
        ) +
        btn("Accept invitation", "join") +
        btn("Decline", "Family", "secondary")
      );
    case "Caregiver access":
      return (
        intro(
          "Sharing with Dev",
          "Choose what Dev can do. You can revoke access at any time.",
        ) +
        card(
          toggle("Share check-in date", "sharing") +
            toggle("Allow missed alerts", "care") +
            toggle("Add medicine reminders", "allowMed"),
        ) +
        note(
          "Caregivers cannot read your medicine list, mood or private journal.",
        ) +
        choice(
          "Set up a reminder",
          "Recipient enables it on their device",
          "Add medicine",
        ) +
        btn("Save permissions", "Family") +
        btn("Revoke all access", "revoke", "danger")
      );
    case "Missed check-in":
      return (
        intro("Family updates") +
        card(
          heading("Asha hasn’t checked in") +
            text(
              "The 8 PM check-in is still pending. You can reach out directly.",
            ) +
            btn(
              "Call Asha · Demo",
              demo("Calls disabled in prototype"),
              "",
              "phone",
            ),
          "sand",
        ) +
        toggle("Check-in alerts", "care") +
        note("This is not an emergency monitoring service.") +
        choice("Caregiver access")
      );
    case "Trusted contact":
      return (
        intro(
          "Someone you trust",
          "Save a number for one-tap access from Help.",
        ) +
        field("Name", "Dev") +
        field("Phone", "+91 00000 00000", "tel") +
        btn("Save contact", "Family") +
        btn(
          "Preview call",
          demo("Calls disabled in prototype"),
          "secondary",
          "phone",
        )
      );
    case "Senior home":
      return (
        hero("Hello, Asha", "Your day", "", "Monday, 14 July") +
        btn("I’m OK", "Daily check-in", "", "heart") +
        btn("Today", "Today", "secondary", "house") +
        btn("Medicines", "Medicines", "secondary", "pill") +
        btn("Family", "Family", "secondary", "users") +
        btn("Help", "Support", "danger", "phone")
      );
    case "Daily check-in":
      return (
        figure(water) +
        intro(
          s.ok ? "You’re checked in" : "How are you today?",
          s.ok
            ? "Your check-in is recorded for today."
            : "Tap below to let your chosen caregiver know you’re okay.",
        ) +
        btn(
          s.ok ? "Back to family" : "I’m OK",
          s.ok ? "Family" : "ok",
          "",
          "heart",
        ) +
        choice(
          "Call trusted contact",
          "Dev",
          demo("Calls disabled in prototype"),
          "phone",
        ) +
        note("No emergency monitoring.")
      );
    case "Me":
      return (
        card(
          row(
            '<span class="avatar">M</span>',
            "<div><h2>Mira Patel</h2><small>mira@example.test</small></div>",
          ),
          "mint",
        ) +
        menus(
          "Daily plan",
          "Accessibility",
          "Membership",
          "Senior home",
          "Export data",
          "Delete account",
          "Content studio",
        ) +
        btn("Sign out", "Welcome", "secondary", "log-out")
      );
    case "Accessibility":
      return (
        intro("Display & language") +
        card(
          toggle("Larger text", "large") + toggle("High contrast", "contrast"),
        ) +
        heading("Language preview") +
        chips(["English", "हिन्दी", "ગુજરાતી"], "lang") +
        card(
          heading(
            ["Good morning, Mira", "सुप्रभात, मीरा", "સુપ્રભાત, મીરા"][
              ["English", "हिन्दी", "ગુજરાતી"].indexOf(s.lang)
            ],
          ) +
            text(
              ["Your daily plan", "आपकी दैनिक योजना", "તમારી દૈનિક યોજના"][
                ["English", "हिन्दी", "ગુજરાતી"].indexOf(s.lang)
              ],
            ),
          "mint",
        ) +
        btn("Done", "Me")
      );
    case "Membership":
      return (
        intro(
          "Choose a plan",
          "The daily plan and support tools are always free.",
        ) +
        chips(["Free", "Premium", "Family"], "plan") +
        card(
          heading(s.plan) +
            heading(
              { Free: "₹0", Premium: "₹1,499 / year", Family: "₹2,499 / year" }[
                s.plan
              ],
            ) +
            checkRow("Daily cards and journal") +
            (s.plan !== "Free" ? checkRow("Full activity library") : "") +
            (s.plan === "Family" ? checkRow("Up to six family members") : "") +
            note("Sample pricing. Paid plans renew annually until cancelled."),
          "mint",
        ) +
        btn(
          s.plan === "Free" ? "Continue free" : "Preview subscription",
          s.plan === "Free" ? "Today" : "Subscription",
        ) +
        btn("Restore purchases", "Subscription", "secondary") +
        link("Close", "Me")
      );
    case "Subscription":
      return (
        intro("Your subscription") +
        card(
          icon("badge-check") +
            heading(s.plan) +
            text("Active · Demo account") +
            note("No store payment or renewal will take place."),
          "mint",
        ) +
        btn("Manage or cancel", demo("Store management simulated")) +
        btn("Compare plans", "Membership", "secondary")
      );
    case "Export data":
      return (
        intro(
          "Export your data",
          "Confirm your device lock to prepare a private copy.",
        ) +
        card(
          checkRow("Personal profile and check-ins") +
            checkRow("Journal and voice notes") +
            checkRow("Reminders and permissions"),
        ) +
        note(
          "The real export contains unencrypted data. Only share it with people you trust.",
        ) +
        btn(
          "Unlock & export",
          demo("Export simulated · No personal file created"),
          "",
          "lock",
        ) +
        btn("Cancel", "Me", "secondary")
      );
    case "Delete account":
      return (
        intro(
          "Delete your account?",
          "This removes your profile, journal and history permanently.",
        ) +
        card(
          text("Deleting your account won’t cancel a store subscription."),
          "rose",
        ) +
        btn("Delete demo account", "resetAccount", "danger", "trash-2") +
        btn("Keep account", "Me", "secondary")
      );
    case "Content studio":
      return (
        intro("Content studio", "Staff preview · Author and expert roles") +
        btn("New activity", "Submit activity", "", "plus") +
        heading("Review queue") +
        staffStory() +
        btn("Review activity", "Expert review", "secondary") +
        choice("Published")
      );
    case "Submit activity":
      return (
        intro("New activity", "Provide all three translations before review.") +
        field("Title", "A gentle start") +
        edit("English", "Sit comfortably and relax your shoulders.") +
        edit("हिन्दी", "आराम से बैठें। कंधे ढीले रखें।") +
        edit("ગુજરાતી", "આરામથી બેસો. ખભા ઢીલા રાખો.") +
        toggle("Premium", "premium") +
        btn("Submit for review", "Expert review")
      );
    case "Expert review":
      return (
        intro("Expert review", "Sample submission · Author Mira") +
        staffStory() +
        btn("Approve & publish", "publish") +
        btn("Reject", "reject", "danger") +
        note("Author and reviewer are separate roles in the app.")
      );
    case "Published":
      return (
        intro("Published activities") +
        staffStory() +
        note("Demo reviewer · 14 July") +
        btn("Withdraw activity", "withdraw", "danger") +
        btn("Content studio", "Content studio", "secondary")
      );
    default:
      return "";
  }
}
let left = 300;
const previous = {
  "Enter code": "Phone verification",
  "Phone verification": "Create account",
  "Age check": "Welcome",
  "Age restriction": "Age check",
  "Create account": "Age check",
  "Sign in": "Welcome",
  "Voice note": "Journal",
  "New entry": "Journal",
  "Medicine log": "Medicines",
  "Add medicine": "Medicines",
  "Expert review": "Content studio",
  "Submit activity": "Content studio",
  Published: "Content studio",
  Subscription: "Membership",
  Support: "Today",
  "Daily check-in": "Senior home",
};
function hideGallery() {
  document.body.classList.remove("all");
  fit();
  $("#gallery").replaceChildren();
  $("#galleryToggle span").textContent = "All screens";
}
function gallery() {
  if (document.body.classList.contains("all")) {
    hideGallery();
    return;
  }
  stop();
  render();
  document.body.classList.add("all");
  $("#galleryToggle span").textContent = "Single screen";
  const selected = current,
    was = left;
  for (const [index, s] of screens.entries()) {
    current = s;
    left =
      s.name === "Voice note"
        ? 18
        : s.name === "Sleep sounds"
          ? 900
          : state.min * 60;
    render();
    const button = document.createElement("button");
    button.className = "thumb";
    button.dataset.action = s.name;
    button.ariaLabel = s.name;
    const snapshot = $("#phone").cloneNode(true);
    snapshot.inert = true;
    snapshot.style.transform = "";
    snapshot.setAttribute("aria-hidden", "true");
    snapshot.querySelectorAll("[id]").forEach((el) => {
      if (el.id === "sky") {
        el.id = "sky" + index;
        el.closest("svg")
          .querySelector("rect")
          .setAttribute("fill", "url(#sky" + index + ")");
      } else {
        el.classList.add("mini-" + el.id);
        el.removeAttribute("id");
      }
    });
    snapshot.removeAttribute("id");
    snapshot.className = "snapshot";
    const box = document.createElement("div");
    box.className = "preview";
    box.append(snapshot);
    button.append(
      box,
      document.createTextNode(
        String(index + 1).padStart(2, "0") + "   " + s.name,
      ),
    );
    $("#gallery").append(button);
  }
  current = selected;
  left = was;
  render();
  $("#crumb").textContent = "All screens";
  $("#gallery").scrollTop = 0;
}
function action(str) {
  const [key, v, value] = str.split(":"),
    s = state,
    idx = screens.indexOf(current);
  switch (key) {
    case "gallery":
      gallery();
      return;
    case "menu":
      document.body.classList.toggle("open");
      return;
    case "previous":
    case "next":
      return go(
        screens[
          (idx + (str === "next" ? 1 : -1) + screens.length) % screens.length
        ].name,
      );
    case "reset":
      reset();
      go("Today");
      return;
    case "resetAccount":
      reset();
      go("Welcome");
      return;
    case "back":
      return go(
        previous[current.name] ||
          screens.find((x) => x.group === current.group).name,
      );
    case "fold": {
      const group = Object.keys(groups)[v];
      folded.has(group) ? folded.delete(group) : folded.add(group);
      library();
      return;
    }
    case "rotate":
      s.focus = (s.focus + Number(v) + 3) % 3;
      break;
    case "set":
      s[v] = ["mood", "min"].includes(v) ? +value : value;
      break;
    case "toggle":
      s[v] = !s[v];
      break;
    case "demo":
      return message(v);
    case "task":
      s.task = +v;
      return go("Activity player");
    case "finish":
      stop();
      if (current.name === "Activity player" && !s.done.includes(s.task))
        s.done.push(s.task);
      return go("Activity complete");
    case "timer":
      if (timer) stop();
      else {
        s.playing = true;
        timer = setInterval(() => {
          left--;
          if (left <= 0) {
            stop();
            action(current.name === "Voice note" ? "saveEntry" : "finish");
          } else $("#clock") && ($("#clock").textContent = time());
        }, 1000);
      }
      break;
    case "stage":
      s.stage = (s.stage + 1) % 4;
      if (!s.stage) return go("Track");
      break;
    case "mood":
      return go(
        s.mood === 1 ||
          /hurt myself|suicid|आत्महत्या|આપઘાત/i.test($("textarea").value)
          ? "Support"
          : "Mood saved",
      );
    case "saveEntry":
      s.entry = true;
      return go("Journal lock");
    case "glass":
      s.glass++;
      break;
    case "sync":
      s.steps = 4892;
      message("Sample steps imported");
      break;
    case "addmed":
      s.med = true;
      return go("Medicines");
    case "taken":
    case "skip":
      s.logged = key === "taken" ? "Taken" : "Skipped";
      message("Medicine log updated");
      break;
    case "habit":
    case "rest":
      s.days = key === "habit" ? 5 : 4;
      message(key === "habit" ? "Habit completed" : "Rest day saved");
      break;
    case "ok":
      s.ok = true;
      return go("Daily check-in");
    case "join":
      s.joined = true;
      return go("Family");
    case "copy":
      navigator.clipboard
        ?.writeText("KW8R7H24")
        .then(() => message("Demo code copied"))
        .catch(() => message("KW8R7H24"));
      if (!navigator.clipboard) message("KW8R7H24");
      return;
    case "revoke":
      s.sharing = s.allowMed = s.care = false;
      message("Access revoked");
      break;
    case "publish":
      s.published = true;
      return go("Published");
    case "reject":
    case "withdraw":
      s.published = false;
      return go("Content studio");
    case "age": {
      const raw = $("[type=date]").value;
      if (!raw) return message("Choose a birth date");
      const date = new Date(raw + "T00:00:00");
      date.setFullYear(date.getFullYear() + 18);
      return go(date > new Date() ? "Age restriction" : "Create account");
    }
    default:
      return go(str);
  }
  render();
}
function fit() {
  if (document.body.classList.contains("all")) return;
  const area = $("#stage"),
    scale = Math.min(
      1,
      (area.clientHeight - 36) / 824,
      (area.clientWidth - 34) / 398,
    );
  $(".frame").style.cssText =
    "width:" + 398 * scale + "px;height:" + 824 * scale + "px";
  $("#phone").style.transform = "scale(" + scale + ")";
}
$("#brand").innerHTML = logo;
$("#count").textContent = screens.length;
$("#menu").innerHTML = icon("menu");
$("#close").innerHTML = icon("x");
$("#search span").innerHTML = icon("search");
$(".tools").innerHTML =
  `<button data-action="reset" aria-label="Reset demo">${icon("rotate-ccw")}<span>Reset</span></button><a href="index.html" download="Kinwell.html" aria-label="Download prototype">${icon("download")}<span>Download</span></a>`;
$("#status").innerHTML =
  '<span style="margin-right:auto">9:41</span>' +
  icon("signal") +
  icon("wifi") +
  icon("battery-full");
$("#search input").oninput = library;
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (el) action(el.dataset.action);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document.body.classList.remove("open");
    hideGallery();
    render();
  }
  if (e.target.matches("input,textarea")) return;
  if (e.key === "ArrowRight") action("next");
  if (e.key === "ArrowLeft") action("previous");
  if (e.key === "/") {
    e.preventDefault();
    document.body.classList.add("open");
    $("#search input").focus();
  }
});
window.addEventListener("resize", fit);
window.addEventListener("hashchange", route);
$(".tools").insertAdjacentHTML(
  "afterbegin",
  '<button id="galleryToggle" aria-label="Toggle gallery" data-action="gallery">' +
    icon("grid-2x2") +
    "<span>All screens</span></button>",
);
$(".tools a").href = location.href.split("#")[0];
reset();
route();
fit();
