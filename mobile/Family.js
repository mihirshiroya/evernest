import React, { useState, useEffect } from "react";
import { Text, View, Linking, Alert } from "react-native";
export default function Family({
  user: { data },
  api,
  run,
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
      {txt(
        "No emergency monitoring. Only your last check-in date can be shared with all members.|आपात निगरानी नहीं। केवल पिछली चेक-इन तारीख सबके साथ साझा होती है।|કટોકટી દેખરેખ નથી. ફક્ત છેલ્લી નોંધની તારીખ બધા સાથે શેર કરી શકાય છે.",
      )}
      {btn(
        data.ok === date ? "✓  " + date : "I’m OK|मैं ठीक हूँ|હું ઠીક છું",
        () => save({ ok: date }, refresh),
        true,
      )}
      {btn("Refresh|ताज़ा करें|ફરી જુઓ", () => run(refresh))}
      {members?.map((m) => (
        <View key={m.handle} style={card}>
          <Text selectable>
            {m.self ? t("You|आप|તમે") + " · " : ""}
            {m.handle}
          </Text>
          {txt(m.shared ? m.ok || "—" : "Private|निजी|ખાનગી")}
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
        </View>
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
    </>
  );
}
