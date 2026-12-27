import { Panel } from "./Visual";
import { Dashboard, Art, Scene } from "./Visual";
import { colors as c } from "./design.json";
import Billing, { configured } from "./Billing";
import Review from "./Review";
import Voice from "./Voice";
import Explore from "./Explore";
import { risk } from "./library";
import Family from "./Family";
import Reminders from "./Reminders";
import React from "react";
import { Alert } from "react-native";
import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
export function Settings({ api, user, exit, t, title, btn, ...rest }) {
  const remove = "Delete account|खाता हटाएँ|ખાતું કાઢો";
  return (
    <>
      {title("My account|मेरा खाता|મારું ખાતું")}
      <Billing {...{ api, t, title, btn, ...rest }} />
      <Panel
        icon="shield"
        label={t("Private data|निजी डेटा|ખાનગી ડેટા")}
        tone={c.peach}
      >
        {rest.txt(
          "Includes journal and audio. Share the unencrypted file only with someone you trust.|डायरी और ऑडियो शामिल हैं। खुली फ़ाइल केवल विश्वसनीय व्यक्ति को भेजें।|ડાયરી અને અવાજ સામેલ છે. ખુલ્લી ફાઇલ ફક્ત વિશ્વાસુ વ્યક્તિને મોકલો.",
        )}
        {btn("Share private export|निजी डेटा साझा करें|ખાનગી માહિતી શેર કરો", () =>
          rest.run(async () => {
            const file = new File(
              Paths.cache,
              "kinwell-" + Date.now() + ".json",
            );
            try {
              if (!(await Lock.authenticateAsync()).success) return;
              const { recordings, ...snapshot } = await api("export");
              const voices = [];
              for (const stamp of recordings)
                voices.push({
                  stamp,
                  format: "audio/mp4;base64",
                  ...(await api("voices", { action: "get", stamp })),
                });
              if (AppState.currentState !== "active") return;
              file.create();
              file.write(JSON.stringify({ ...snapshot, voices }, null, 2));
              await shareAsync(file.uri);
            } catch {
              Alert.alert(t("Export failed|निर्यात असफल|નિકાસ નિષ્ફળ"));
            } finally {
              if (file.exists) file.delete();
            }
          }),
        )}
      </Panel>
      {btn("Sign out|साइन आउट|સાઇન આઉટ", () => exit("logout"))}
      {btn(remove, () =>
        Alert.alert(
          t(remove),
          t(
            "Permanently erase your data?|डेटा हमेशा के लिए मिटाएँ?|કાયમ માટે ડેટા કાઢવો છે?",
          ),
          [
            { text: t("Cancel|रद्द|રદ"), style: "cancel" },
            {
              text: t(remove),
              style: "destructive",
              onPress: () => exit("delete"),
            },
          ],
        ),
      )}
      <Review {...{ api, t, title, btn, ...rest }} />
    </>
  );
}
import { useState, useEffect } from "react";
import { View, Text, AppState } from "react-native";
import * as Lock from "expo-local-authentication";
import { day, plan, low } from "./wellness";
function Player({ minutes, done, btn, title, txt }) {
  const [end, setEnd] = useState(() => Date.now() + minutes * 60000),
    [left, setLeft] = useState(minutes * 60);
  useEffect(() => {
    if (!end) return;
    const id = setInterval(
      () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))),
      250,
    );
    return () => clearInterval(id);
  }, [end]);
  return (
    <>
      <View
        style={{
          alignSelf: "center",
          padding: 19,
          borderRadius: 44,
          backgroundColor: c.surface,
        }}
      >
        {title(
          Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"),
        )}
      </View>
      {left > 0 &&
        btn(end ? "Pause|रोकें|થોભો" : "Resume|जारी रखें|ચાલુ રાખો", () =>
          setEnd(end ? 0 : Date.now() + left * 1000),
        )}
      {btn("Finish|पूरा हुआ|પૂર્ણ", done, true)}
    </>
  );
}
function Today({
  large,
  contrast,
  scrollTop,
  user: { data, band, offline },
  save,
  txt,
  title,
  btn,
  row,
  card,
  date,
  api,
  t,
  run,
}) {
  const [playing, play] = useState(null);
  const [offer, show] = useState(false);
  if (offer)
    return (
      <Billing
        {...{ api, t, run, title, txt, btn }}
        close={() => show(false)}
      />
    );
  const { goal = 0, minutes = 2 } = data;
  const done = data.days?.[date] || {};
  const cards = plan(band, goal, minutes);
  return (
    <>
      {playing === null && (
        <>
          <Dashboard
            {...{ data, date, done, txt, title, t, card, large, contrast }}
          />
          {title("Your daily plan|आज की योजना|આજની યોજના")}
          <View style={row}>
            {["Calm|शांति|શાંતિ", "Sleep|नींद|ઊંઘ", "Energy|ऊर्जा|ઊર્જા"].map(
              (g, i) => btn(g, () => save({ goal: i }), goal === i),
            )}
          </View>
          <View style={row}>
            {[2, 5, 15].map((m) =>
              btn(
                m + " min|" + m + " मिनट|" + m + " મિનિટ",
                () => save({ minutes: m }),
                minutes === m,
              ),
            )}
          </View>
        </>
      )}
      {cards.map(([name, guide], i) =>
        playing !== null && playing !== i ? null : (
          <View
            key={i}
            style={{
              ...card,
              backgroundColor: [c.lilac, c.peach, c.surface][i],
            }}
          >
            <Art index={i} size={playing === i ? 160 : 88} />
            {txt(
              [
                "01   MIND|01   मन|01   મન",
                "02   MOVE|02   गति|02   હલનચલન",
                "03   CARE|03   देखभाल|03   કાળજી",
              ][i],
              { fontWeight: "700", letterSpacing: 2 },
            )}
            {title(name)}
            {playing === i ? (
              <>
                {txt(guide)}
                <Player
                  {...{ minutes, btn, title, txt }}
                  done={() =>
                    save(
                      {
                        durations: {
                          ...data.durations,
                          [date]: { ...data.durations?.[date], [i]: minutes },
                        },
                        days: { ...data.days, [date]: { ...done, [i]: true } },
                      },
                      () => {
                        play(null);
                        scrollTop();
                        if (
                          configured &&
                          !offline &&
                          !Object.keys(data.days || {}).length
                        )
                          show(true);
                      },
                    )
                  }
                />
                {btn("Back|वापस|પાછા", () => play(null))}
              </>
            ) : (
              btn(
                done[i]
                  ? "✓  Repeat|✓  दोहराएँ|✓  ફરી કરો"
                  : "Start  →|शुरू करें  →|શરૂ કરો  →",
                () => {
                  play(i);
                  scrollTop();
                },
                !done[i],
              )
            )}
          </View>
        ),
      )}
    </>
  );
}
function Mind({
  api,
  run,
  user: { data },
  save,
  date,
  title,
  txt,
  btn,
  input,
  row,
  help,
  t,
}) {
  const [focus, select] = useState(0);
  const [score, S] = useState(0),
    [note, N] = useState(""),
    [tag, T] = useState(null),
    [open, O] = useState(false),
    [entry, J] = useState("");
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s !== "active") {
        O(false);
        J("");
      }
    });
    return () => sub.remove();
  }, []);
  const moods = data.moods || [];
  return (
    <>
      {title("Mind & body|मन और शरीर|મન અને શરીર")}
      <View style={row}>
        {["Mind|मन|મન", "Move|गति|હલનચલન", "Rest|आराम|આરામ"].map((label, i) =>
          btn(label, () => select(i), i === focus, label, false, i === focus),
        )}
      </View>
      <Scene index={[0, 1, 3][focus]} size={206} />
      {txt(
        [
          "Pause and notice your mood.|अपना मन देखें।|તમારું મન અનુભવો.",
          "Relax your shoulders.|कंधे ढीले रखें।|ખભા ઢીલા રાખો.",
          "Set aside a quiet moment.|शांति से कुछ पल बिताएँ।|શાંતિથી થોડો સમય વિતાવો.",
        ][focus],
      )}
      {title("How do you feel?|कैसा लग रहा है?|કેમ લાગે છે?")}
      {txt(
        "1 · Very low    5 · Great|1 · बहुत उदास    5 · बहुत अच्छा|1 · ખૂબ ઉદાસ    5 · ખૂબ સારું",
      )}
      <View style={row}>
        {[1, 2, 3, 4, 5].map((i) => btn(String(i), () => S(i), score === i))}
      </View>
      <View style={row}>
        {["Work|काम|કામ", "Home|घर|ઘર", "Health|सेहत|આરોગ્ય"].map((s, i) =>
          btn(s, () => T(i === tag ? null : i), tag === i),
        )}
      </View>
      {input("Optional note|वैकल्पिक नोट|વૈકલ્પિક નોંધ", note, N, {
        maxLength: 400,
      })}
      {score > 0 &&
        btn(
          "Save mood|दर्ज करें|નોંધો",
          () => {
            const next = [...moods, { date, score, tag, note }];
            if (low(next) || risk(note)) help();
            save({ moods: next }, () => {
              S(0);
              N("");
              T(null);
            });
          },
          true,
        )}
      {txt(
        t("Last 7 · |पिछले 7 · |છેલ્લી 7 · ") +
          moods
            .slice(-7)
            .map((m) => m.score)
            .join("   "),
      )}
      <Panel
        icon="lock"
        label={t("Private journal|निजी डायरी|ખાનગી ડાયરી")}
        tone={c.lilac}
      >
        {open ? (
          <>
            {input(
              "What helped today?|आज किससे मदद मिली?|આજે શું મદદરૂપ થયું?",
              entry,
              J,
              { multiline: true, maxLength: 1500 },
            )}
            {btn(
              "Save & lock|सहेजें और लॉक करें|સાચવો અને લૉક કરો",
              () => {
                if (risk(entry)) help();
                return entry.trim()
                  ? save(
                      { journal: [...(data.journal || []), { date, entry }] },
                      () => {
                        O(false);
                        J("");
                      },
                    )
                  : O(false);
              },
              true,
            )}
            <Voice {...{ api, run, btn, txt, t }} />
            {data.journal
              ?.slice()
              .reverse()
              .map((item, i) => (
                <Text key={i} style={{ fontSize: 19 }}>
                  {item.date} — {item.entry}
                </Text>
              ))}
          </>
        ) : (
          btn("Unlock|खोलें|ખોલો", async () => {
            const r = await Lock.authenticateAsync();
            if (r.success) O(true);
            else
              Alert.alert(
                t("Device unlock required|डिवाइस अनलॉक करें|ઉપકરણ અનલૉક કરો"),
              );
          })
        )}
      </Panel>
    </>
  );
}
export default function Home(p) {
  const [more, expand] = useState(false);
  const page = p.tab,
    set = p.setTab;
  const [date, F] = useState(day());
  useEffect(() => {
    const timer = setInterval(() => F(day()), 15000);
    return () => clearInterval(timer);
  }, []);
  if (p.user.offline)
    return (
      <>
        {p.txt(
          "Offline · Changes are temporary|ऑफ़लाइन · बदलाव अस्थायी हैं|ઑફલાઇન · ફેરફાર કામચલાઉ છે",
        )}
        {p.btn("Reconnect|फिर जुड़ें|ફરી જોડાઓ", p.reconnect)}
        <Today {...p} date={date} key={date} />
      </>
    );
  const Page = [Today, Explore, Mind, Reminders, Family, Settings][page];
  return (
    <>
      {p.user.band === "senior" && (
        <View style={{ gap: 8 }}>
          {[
            ["Today|आज|આજે", 0],
            ["Medicines|दवाएँ|દવાઓ", 3],
            ["Family|परिवार|પરિવાર", 4],
          ].map(([name, i]) =>
            p.btn(
              name,
              () => {
                set(i);
                expand(false);
              },
              i === page,
              name,
              false,
              i === page,
            ),
          )}
          {p.urgent("Help now|अभी मदद|હમણાં મદદ", p.help)}
          {p.btn(more ? "Less|कम|ઓછું" : "More|और|વધુ", () => expand(!more))}
        </View>
      )}
      {more && p.user.band === "senior" && (
        <View style={p.row}>
          {[
            "Today|आज|આજે",
            "Explore|खोजें|શોધો",
            "Mind|मन|મન",
            "Track|दर्ज करें|નોંધ",
            "Family|परिवार|પરિવાર",
            "Me|मैं|હું",
          ].map((s, i) =>
            p.btn(s, () => set(i), page === i, s, false, page === i),
          )}
        </View>
      )}
      <Page {...p} date={date} key={date} />
    </>
  );
}
