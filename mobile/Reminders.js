import { Week } from "./Visual";
import Explore from "./Explore";
import steps from "./steps";
import React, { useState } from "react";
import { View, Text, Alert, Platform } from "react-native";
import * as N from "expo-notifications";
import { clock, restCount, recent, streak } from "./wellness";
N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});
const types = [
  "Habit|आदत|ટેવ",
  "Water|पानी|પાણી",
  "Sleep|नींद|ઊંઘ",
  "Medicine|दवा|દવા",
];
const statuses = [
  "Done|पूरा|પૂર્ણ",
  "Rest|आराम|આરામ",
  "Taken|ली|લીધી",
  "Skipped|छोड़ी|છોડી",
  "Missed · no log after 1 hour|एक घंटे तक दर्ज नहीं|એક કલાક સુધી નોંધ નથી",
];
async function schedule(item, t) {
  if (Platform.OS === "android")
    await N.setNotificationChannelAsync("daily", {
      name: "Kinwell",
      importance: N.AndroidImportance.HIGH,
    });
  if (!(await N.requestPermissionsAsync()).granted) throw Error();
  await N.scheduleNotificationAsync({
    identifier: item.id,
    content: {
      title: "Kinwell",
      body:
        item.type === 2
          ? t("Time to wind down|आराम का समय|આરામનો સમય")
          : t("Time for your routine|दिनचर्या का समय|દિનચર્યાનો સમય"),
      sound: "default",
    },
    trigger: {
      type: N.SchedulableTriggerInputTypes.DAILY,
      ...clock(item.time),
      channelId: "daily",
    },
  });
}
export default function Reminders({
  user: { data, band },
  date,
  save,
  t,
  btn,
  txt,
  title,
  input,
  row,
  card,
}) {
  const [sleep, wind] = useState(null);
  const [type, T] = useState(band === "senior" ? 3 : 0),
    [name, S] = useState(""),
    [time, M] = useState("08:00");
  const items = data.items || [];
  const [now, tick] = useState(new Date());
  React.useEffect(() => {
    const timer = setInterval(() => tick(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  async function enable(item) {
    try {
      await schedule(item, t);
      Alert.alert(t("Scheduled on this device|समय तय हुआ|સમય નક્કી થયો"));
    } catch {
      Alert.alert(
        t(
          "No alert scheduled. Check permissions.|अलर्ट चालू नहीं है। अनुमति जाँचें।|એલર્ટ ચાલુ નથી. પરવાનગી તપાસો.",
        ),
      );
    }
  }
  if (sleep)
    return (
      <>
        {btn("Back|वापस|પાછા", () => wind(null))}
        <Explore
          {...{ t, title, txt, btn, row, card }}
          windDown
          finish={() =>
            sleep === true
              ? wind(null)
              : save(
                  {
                    items: items.map((x) =>
                      x.id === sleep
                        ? { ...x, log: { ...x.log, [date]: 0 } }
                        : x,
                    ),
                  },
                  () => wind(null),
                )
          }
        />
      </>
    );
  return (
    <>
      {band !== "senior" && (
        <Week {...{ data, date, txt, title, btn, card, t }} />
      )}
      {title("Daily reminders|दैनिक याद|દૈનિક યાદ")}
      {txt(
        "Alerts can be delayed. Use a backup for medicines.|सूचना में देरी हो सकती है। दवा के लिए दूसरा अलार्म रखें।|સૂચના મોડી આવી શકે. દવા માટે બીજું એલાર્મ રાખો.",
      )}
      {[...items]
        .sort((a, b) =>
          band === "senior" ? Number(b.type === 3) - Number(a.type === 3) : 0,
        )
        .map((item) => {
          const mark = (i) =>
            save({
              items: items.map((x) =>
                x.id === item.id ? { ...x, log: { ...x.log, [date]: i } } : x,
              ),
            });
          const medicine = item.type === 3;
          const history = recent(item, now);
          return (
            <View key={item.id} style={card}>
              {txt(types[item.type])}
              {item.type === 2 &&
                btn("Start wind-down|आराम शुरू करें|આરામ શરૂ કરો", () =>
                  wind(item.id),
                )}
              {item.from &&
                txt(
                  "From caregiver · enable on device|सहायक से · अलर्ट चालू करें|સહાયક તરફથી · એલર્ટ ચાલુ કરો",
                )}
              {item.type === 0 &&
                txt(
                  t("Active days · |सक्रिय दिन · |સક્રિય દિવસ · ") +
                    streak(item.log, date),
                )}
              <Text style={{ fontSize: 22 }}>
                {item.name} {item.time}
              </Text>
              <View style={row}>
                {(medicine
                  ? [2, 3]
                  : item.type === 0 && restCount(item.log, date) < 2
                    ? [0, 1]
                    : [0]
                ).map((i) =>
                  btn(statuses[i], () => mark(i), item.log[date] === i),
                )}
              </View>
              {Object.keys(history)
                .sort()
                .slice(-7)
                .map((d) => (
                  <Text key={d}>
                    {d} · {t(statuses[history[d]])}
                  </Text>
                ))}
              {btn("Enable on device|अलर्ट चालू करें|એલર્ટ ચાલુ કરો", () =>
                enable(item),
              )}
              {btn("Remove|हटाएँ|કાઢો", () =>
                save({ items: items.filter((x) => x.id !== item.id) }, () =>
                  N.cancelScheduledNotificationAsync(item.id),
                ),
              )}
            </View>
          );
        })}
      <View style={row}>
        {types.map((s, i) =>
          btn(
            s,
            () => {
              T(i);
              if (i === 2) M("22:00");
              else if (type === 2) M("08:00");
              S("");
            },
            type === i,
            s,
            false,
            type === i,
          ),
        )}
      </View>
      {(type === 0 || type === 3) &&
        input("Name|नाम|નામ", name, S, { maxLength: 60 })}
      {type === 2 &&
        btn("Try wind-down|आराम आज़माएँ|આરામ અજમાવો", () => wind(true))}
      {input("HH:MM", time, M, { maxLength: 5 })}
      {btn(
        "Add daily alert|अलर्ट जोड़ें|એલર્ટ ઉમેરો",
        () => {
          if (!clock(time) || ((type === 0 || type === 3) && !name.trim()))
            return Alert.alert(
              t("Check name and time (HH:MM)|नाम और समय जाँचें|નામ અને સમય તપાસો"),
            );
          const item = {
            id: "kin-" + Date.now(),
            created: Date.now(),
            name: name.trim(),
            type,
            time,
            log: {},
          };
          save({ items: [...items, item] }, () => {
            S("");
            return enable(item);
          });
        },
        true,
      )}
      {txt(
        "Import today’s steps into your private profile. Zero may mean no access.|आज के कदम निजी प्रोफ़ाइल में जोड़ें। शून्य का मतलब अनुमति नहीं भी हो सकता है।|આજનાં પગલાં ખાનગી પ્રોફાઇલમાં ઉમેરો. શૂન્યનો અર્થ પરવાનગી નથી પણ હોઈ શકે.",
      )}
      {btn("Import steps|कदम जोड़ें|પગલાં ઉમેરો", async () => {
        try {
          const count = await steps(
            Platform.OS,
            Platform.OS === "ios"
              ? require("react-native-health")
              : require("react-native-health-connect"),
          );
          save({ steps: { ...data.steps, [date]: count } });
        } catch {
          Alert.alert(
            t(
              "Check health access and device support|स्वास्थ्य अनुमति जाँचें|આરોગ્ય પરવાનગી તપાસો",
            ),
          );
        }
      })}
      {data.steps?.[date] != null && txt(String(data.steps[date]))}
    </>
  );
}
