import { Panel } from "./Visual";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import React, { useState, useEffect } from "react";
import { Text, View, Linking, Alert } from "react-native";
export default function Family({
  user: { data },
  api,
  run,
  reconnect,
  save,
  t,
  btn,
  title,
  txt,
  input,
  card,
  date,
}) {
  const [members, M] = useState(null),
    [code, C] = useState(""),
    [invite, I] = useState(""),
    [phone, P] = useState(data.phone || "");
  const [name, S] = useState(""),
    [time, T] = useState("08:00");
  const me = members?.find((m) => m.self);
  const refresh = async () =>
    M((await api("family", { action: "list" })).members);
  useEffect(() => {
    run(refresh);
  }, []);
  const act = (action, args = {}) =>
    run(async () => {
      const result = await api("family", { action, ...args });
      I(result.code || "");
      C("");
      await refresh();
    });
  return (
    <>
      {title("Family|परिवार|પરિવાર")}
      <Panel
        icon="heart"
        label={t("Daily check-in|दैनिक चेक-इन|દૈનિક નોંધ")}
        tone="#e1efdb"
      >
        {txt(
          "No emergency monitoring. Check-ins are due by 8 pm India time. A helper can add reminders but cannot read your medicines.|आपात निगरानी नहीं। रात 8 बजे तक चेक-इन करें (भारत)। सहायक रिमाइंडर जोड़ सकता है, दवाएँ देख नहीं सकता।|કટોકટી દેખરેખ નથી. રાત્રે 8 સુધી નોંધ કરો (ભારત). સહાયક યાદ ઉમેરી શકે પણ દવાઓ જોઈ શકતા નથી.",
        )}
        {btn(
          data.ok === date ? "✓  " + date : "I’m OK|मैं ठीक हूँ|હું ઠીક છું",
          () => save({ ok: date }, refresh),
          true,
        )}
      </Panel>
      {btn("Refresh|ताज़ा करें|ફરી જુઓ", () =>
        run(async () => {
          await refresh();
          await reconnect();
        }),
      )}
      {members?.some((m) => m.check) &&
        btn(
          "Enable missed check-in alerts|चेक-इन छूटने पर सूचना|નોંધ ચૂકે તો સૂચના",
          () =>
            run(async () => {
              if (Platform.OS === "android")
                await Notifications.setNotificationChannelAsync("default", {
                  name: "Kinwell",
                  importance: 4,
                });
              if (!(await Notifications.requestPermissionsAsync()).granted)
                throw Error();
              const token = (
                await Notifications.getExpoPushTokenAsync({
                  projectId: process.env.EXPO_PUBLIC_PROJECT_ID,
                })
              ).data;
              await api("alerts", {
                token,
                body: t(
                  "Check your family updates|परिवार के अपडेट देखें|પરિવારની માહિતી જુઓ",
                ),
              });
              Alert.alert(
                t("Enabled for this session|इस सत्र में चालू|આ સત્રમાં ચાલુ"),
              );
            }),
        )}
      {btn("Disable family alerts|परिवार सूचना बंद|પરિવાર સૂચના બંધ", () =>
        run(async () => {
          await api("alerts", { disable: true });
          Alert.alert(t("Disabled|बंद|બંધ"));
        }),
      )}
      {members?.map((m) => (
        <Panel
          key={m.handle}
          icon={m.self ? "user" : "users"}
          label={t(
            m.self
              ? "My permissions|मेरी अनुमतियाँ|મારી પરવાનગીઓ"
              : m.owner
                ? "Family owner|परिवार प्रमुख|પરિવારના વડા"
                : "Member|सदस्य|સભ્ય",
          )}
        >
          <Text selectable>
            {m.self ? t("You|आप|તમે") + " · " : ""}
            {m.handle}
          </Text>
          {txt(m.shared || m.check ? m.ok || "—" : "Private|निजी|ખાનગી")}
          {m.late &&
            txt(
              "Check-in overdue · reach out directly|चेक-इन बाकी है · संपर्क करें|નોંધ બાકી છે · સંપર્ક કરો",
            )}
          {!m.self && (
            <>
              {btn(
                m.monitor
                  ? "Revoke check-in access|चेक-इन अनुमति हटाएँ|નોંધ પરવાનગી કાઢો"
                  : "Allow check-in alerts|चेक-इन सूचना दें|નોંધ સૂચના આપો",
                () =>
                  act("grant", {
                    kind: "check",
                    handle: m.handle,
                    enabled: !m.monitor,
                  }),
                m.monitor,
              )}
              {btn(
                m.manage
                  ? "Revoke reminder access|रिमाइंडर अनुमति हटाएँ|યાદ પરવાનગી કાઢો"
                  : "Allow adding medicine reminders|दवा रिमाइंडर जोड़ने दें|દવા યાદ ઉમેરવા દો",
                () =>
                  act("grant", {
                    kind: "medicine",
                    handle: m.handle,
                    enabled: !m.manage,
                  }),
                m.manage,
              )}
              {m.canAdd && (
                <>
                  {input("Medicine name|दवा का नाम|દવાનું નામ", name, S, {
                    maxLength: 60,
                  })}
                  {input("HH:MM", time, T)}
                  {btn(
                    "Send reminder for device activation|सक्रिय करने के लिए भेजें|સક્રિય કરવા મોકલો",
                    () => act("medicine", { handle: m.handle, name, time }),
                  )}
                </>
              )}
            </>
          )}
          {m.self &&
            btn(
              m.shared
                ? "Stop sharing|साझा करना रोकें|શેર બંધ કરો"
                : "Share date|तारीख साझा करें|તારીખ શેર કરો",
              () => act("share", { enabled: !m.shared }),
            )}
          {!m.self &&
            me.owner &&
            btn("Remove|हटाएँ|કાઢો", () => act("remove", { handle: m.handle }))}
        </Panel>
      ))}
      {members &&
        (!me || me.owner) &&
        members.length < 6 &&
        btn("Invite · 15 min|निमंत्रण · 15 मिनट|આમંત્રણ · 15 મિનિટ", () =>
          act("invite"),
        )}
      {!!invite && <Text selectable>{invite}</Text>}
      {members && !me && (
        <>
          {input("Invite code|कोड|કોડ", code, C, { autoCapitalize: "none" })}
          {btn("Join|जुड़ें|જોડાઓ", () => act("join", { code: code.trim() }))}
        </>
      )}
      {me &&
        btn(
          me.owner ? "Disband family|समूह मिटाएँ|જૂથ કાઢો" : "Leave|छोड़ें|છોડો",
          () =>
            Alert.alert(t("Confirm?|पुष्टि करें?|ખાતરી છે?"), "", [
              { text: t("Cancel|रद्द|રદ") },
              { text: "OK", onPress: () => act("leave") },
            ]),
        )}
      <Panel icon="phone" label={t("Trusted contact|भरोसेमंद संपर्क|વિશ્વાસુ સંપર્ક")}>
        {input("Trusted phone|भरोसेमंद नंबर|વિશ્વાસુ નંબર", phone, P, {
          keyboardType: "phone-pad",
        })}
        {btn("Save contact|नंबर सहेजें|નંબર સાચવો", () =>
          /^\+?\d{7,15}$/.test(phone) || !phone
            ? save({ phone })
            : Alert.alert(t("Check number|नंबर जाँचें|નંબર તપાસો")),
        )}
        {data.phone &&
          btn(
            "Call|कॉल करें|ફોન કરો",
            () => Linking.openURL("tel:" + data.phone),
            true,
          )}
      </Panel>
    </>
  );
}
