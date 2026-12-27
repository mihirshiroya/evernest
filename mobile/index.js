import { Panel } from "./Visual";
import { useFonts } from "expo-font";
import { colors as c, geometry as g } from "./design.json";
import { Dock, Banner } from "./Visual";
import Providers from "./Providers";
import { ground } from "./library";
import * as Notifications from "expo-notifications";
import { registerRootComponent } from "expo";
import React, { useState, useEffect } from "react";
import {
  StatusBar,
  Platform,
  View,
  ScrollView,
  Text,
  Pressable,
  TextInput,
  Linking,
  Alert,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import * as Secure from "expo-secure-store";
import band from "./age";
import Home from "./Home";
const base =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === "android"
    ? "http://10.0.2.2:3000"
    : "http://127.0.0.1:3000");
const pine = c.ink,
  paper = c.paper;
let blocked = false;
export function App() {
  const [loaded] = useFonts({
    DM: require("@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf"),
    DMBold: require("@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.ttf"),
  });
  const [tab, setTab] = useState(0);
  const [contrast, C] = useState(false),
    [large, G] = useState(false),
    [lang, L] = useState(0),
    [page, P] = useState("loading"),
    [dob, D] = useState(""),
    [email, E] = useState(""),
    [password, W] = useState(""),
    [user, U] = useState(null),
    [busy, B] = useState(false),
    [help, H] = useState(false);
  const t = (s) => s.split("|")[lang] || s.split("|")[0];
  const styled = loaded && lang === 0;
  const senior = user?.band === "senior";
  const fontSize = large ? 24 : senior ? 21 : 17;
  const language = ["en-IN", "hi-IN", "gu-IN"][lang];
  const txt = (s, style) => (
    <Text
      accessibilityLanguage={language}
      style={[
        { color: pine, fontSize },
        style,
        styled && {
          fontFamily: style?.fontWeight ? "DMBold" : "DM",
          fontWeight: "normal",
        },
        contrast && {
          color: ["white", "#cee4cd"].includes(style?.color)
            ? "white"
            : "black",
        },
      ]}
    >
      {t(s)}
    </Text>
  );
  const title = (s) => (
    <Text
      accessibilityRole="header"
      accessibilityLanguage={language}
      style={{
        color: contrast ? "black" : pine,
        fontSize: senior || large ? 36 : 31,
        fontFamily: styled ? "DMBold" : undefined,
        fontWeight: styled ? "normal" : "700",
        letterSpacing: lang === 0 ? -1.1 : 0,
      }}
    >
      {t(s)}
    </Text>
  );
  const btn = (
    s,
    press,
    active = false,
    key = s,
    immediate = false,
    selected,
  ) => (
    <Pressable
      key={key}
      accessibilityRole="button"
      accessibilityLanguage={language}
      accessibilityState={{ disabled: busy && !immediate, selected }}
      disabled={busy && !immediate}
      onPress={press}
      style={({ pressed }) => ({
        backgroundColor: contrast
          ? active
            ? "black"
            : "white"
          : active
            ? c.green
            : c.surface,
        borderRadius: g.control,
        maxWidth: "100%",
        borderWidth: contrast ? 2 : 0,
        minHeight: senior ? 60 : g.touch,
        justifyContent: "center",
        paddingHorizontal: 15,
        paddingVertical: 9,
        opacity: pressed || (busy && !immediate) ? 0.6 : 1,
      })}
    >
      {txt(s, {
        fontWeight: "600",
        color: active ? "white" : pine,
        textAlign: "center",
      })}
    </Pressable>
  );
  const input = (s, value, onChangeText, props = {}) => (
    <TextInput
      accessibilityLabel={t(s)}
      placeholder={t(s)}
      placeholderTextColor="#516b64"
      {...{ value, onChangeText }}
      style={{
        borderRadius: g.control,
        borderWidth: 1,
        borderColor: "#c6bead",
        backgroundColor: c.surface,
        padding: 15,
        fontSize,
        color: pine,
        minHeight: 55,
      }}
      {...props}
    />
  );
  const row = {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    alignItems: "center",
  };
  const card = {
    padding: 20,
    gap: 14,
    borderRadius: g.panel,
    backgroundColor: c.surface,
  };
  async function api(path, body = {}) {
    const token = await Secure.getItemAsync("session");
    const res = await fetch(base + "/api/" + path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + (token || ""),
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      if (res.status === 401 && token) {
        await Secure.deleteItemAsync("session");
        await Secure.deleteItemAsync("plan");
        await Notifications.cancelAllScheduledNotificationsAsync().catch(
          () => {},
        );
        U(null);
        P("login");
      }
      if (res.status === 409 && path === "save") U(await api("me"));
      throw Error(String(res.status));
    }
    return res.json();
  }
  async function run(fn) {
    B(true);
    try {
      await fn();
    } catch (err) {
      Alert.alert(
        t("Could not finish|पूरा नहीं हुआ|પૂર્ણ થયું નથી"),
        t(
          err.message === "409"
            ? "Conflict. Check current details.|विवरण जाँचें|વિગતો તપાસો"
            : "Check details and connection, then retry.|जानकारी और कनेक्शन जाँचें|વિગતો અને જોડાણ તપાસો",
        ),
      );
      if (page === "loading") P("login");
    } finally {
      B(false);
    }
  }
  async function cachePlan({ band, data }) {
    const { goal, minutes } = data;
    await Secure.setItemAsync(
      "plan",
      JSON.stringify({ band, data: { goal, minutes } }),
    ).catch(() => {});
  }
  async function load() {
    const u = await api("me");
    await cachePlan(u);
    U(u);
    P("home");
    W("");
    D("");
    E("");
  }
  useEffect(() => {
    run(async () => {
      C((await Secure.getItemAsync("contrast")) === "1");
      G((await Secure.getItemAsync("large")) === "1");
      L(Number(await Secure.getItemAsync("lang")));
      if (await Secure.getItemAsync("session")) {
        try {
          await load();
        } catch (err) {
          const cached = await Secure.getItemAsync("plan");
          if (!cached || !(await Secure.getItemAsync("session"))) throw err;
          U({ ...JSON.parse(cached), offline: true });
          P("home");
        }
      } else P("age");
    });
  }, []);
  function auth() {
    run(async () => {
      const { session } = await api(page, {
        email,
        password,
        birth: page === "register" ? dob : undefined,
      });
      await Secure.deleteItemAsync("plan");
      await Secure.setItemAsync("session", session);
      await load();
    });
  }
  function save(patch, after) {
    if (user.offline) {
      U({ ...user, data: { ...user.data, ...patch } });
      after?.();
      return;
    }
    return run(async () => {
      const data = { ...user.data, ...patch };
      const { rev } = await api("save", { data, rev: user.rev });
      await cachePlan({ ...user, data });
      U({ ...user, data, rev });
      await after?.();
    });
  }
  function exit(path) {
    run(async () => {
      await api(path);
      await Secure.deleteItemAsync("session");
      await Secure.deleteItemAsync("plan");
      await Notifications.cancelAllScheduledNotificationsAsync().catch(
        () => {},
      );
      U(null);
      P("login");
    });
  }
  const urgent = (s, fn, active = false) => btn(s, fn, active, s, true);
  const scroll = React.useRef(null);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [page, help, tab]);
  useEffect(() => {
    if (page !== "home") setTab(0);
  }, [page]);
  const login = "Sign in|साइन इन|સાઇન ઇન",
    join = "Create account|खाता बनाएँ|ખાતું બનાવો";
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
        <StatusBar barStyle="dark-content" />
        <View style={{ flex: 1 }}>
          <ScrollView
            style={{ flex: 1 }}
            ref={scroll}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              padding: g.gutter,
              paddingTop: 10,
              paddingBottom: 110,
              gap: 16,
              maxWidth: 650,
              width: "100%",
              alignSelf: "center",
            }}
          >
            <View style={{ ...row, justifyContent: "space-between" }}>
              {txt("Kinwell", {
                fontSize: 26,
                fontWeight: "800",
                letterSpacing: -1,
              })}
              {urgent(help ? "Back|वापस|પાછા" : "Help|मदद|મદદ", () => H(!help))}
            </View>
            {!help && (page !== "home" || tab === 5 || senior) && (
              <>
                {" "}
                <View style={row}>
                  {["English", "हिन्दी", "ગુજરાતી"].map((s, i) =>
                    btn(
                      s,
                      () =>
                        run(async () => {
                          await Secure.setItemAsync("lang", String(i));
                          L(i);
                        }),
                      i === lang,
                      s,
                      false,
                      i === lang,
                    ),
                  )}
                </View>
                <View style={row}>
                  {btn(
                    "A+ · Large|बड़ा पाठ|મોટું લખાણ",
                    () =>
                      run(async () => {
                        await Secure.setItemAsync("large", large ? "0" : "1");
                        G(!large);
                      }),
                    large,
                    "size",
                    false,
                    large,
                  )}
                  {btn(
                    "Contrast|कंट्रास्ट|કોન્ટ્રાસ્ટ",
                    () =>
                      run(async () => {
                        await Secure.setItemAsync(
                          "contrast",
                          contrast ? "0" : "1",
                        );
                        C(!contrast);
                      }),
                    contrast,
                    "contrast",
                    false,
                    contrast,
                  )}
                </View>
              </>
            )}
            {help ? (
              <View style={{ ...card, backgroundColor: c.peach }}>
                {title("Support in India|भारत में सहायता|ભારતમાં મદદ")}
                {urgent(
                  "Tele-MANAS · 14416",
                  () => Linking.openURL("tel:14416"),
                  true,
                )}
                {urgent("Emergency · 112|आपातकाल · 112|કટોકટી · 112", () =>
                  Linking.openURL("tel:112"),
                )}
                {!!user?.data.phone &&
                  urgent("Trusted contact|भरोसेमंद संपर्क|વિશ્વાસુ સંપર્ક", () =>
                    Linking.openURL("tel:" + user.data.phone),
                  )}
                {title("Grounding|मन शांत करें|મન શાંત કરો")}
                {ground.map((s, i) => (
                  <View key={i}>{txt(s)}</View>
                ))}
              </View>
            ) : page === "home" ? (
              <Home
                {...{
                  user,
                  tab,
                  setTab,
                  large,
                  contrast,
                  scrollTop: () =>
                    scroll.current?.scrollTo({ y: 0, animated: false }),
                  reconnect: () => run(load),
                  api,
                  run,
                  save,
                  exit,
                  t,
                  txt,
                  title,
                  btn,
                  input,
                  row,
                  card,
                  urgent,
                  help: () => H(true),
                }}
              />
            ) : page === "age" ? (
              <>
                <Banner>
                  {title("A moment for you.|अपने लिए एक पल।|તમારા માટે એક પળ.")}
                  {txt(
                    "Small steps for mind and body.|मन और शरीर के लिए छोटे कदम।|મન અને શરીર માટે નાનાં પગલાં.",
                  )}
                </Banner>
                {txt("Date of birth|जन्म तिथि|જન્મ તારીખ")}
                {input("YYYY-MM-DD", dob, D, { maxLength: 10 })}
                {btn(
                  "Continue|आगे|આગળ",
                  () => {
                    if (
                      !/^\d{4}-\d\d-\d\d$/.test(dob) ||
                      isNaN(Date.parse(dob)) ||
                      new Date(dob).toISOString().slice(0, 10) !== dob ||
                      Date.parse(dob) > Date.now() + 19800000
                    )
                      return Alert.alert("YYYY-MM-DD");
                    blocked = !band(dob);
                    if (blocked) D("");
                    P(blocked ? "blocked" : "register");
                  },
                  true,
                )}
                {btn(login, () => P("login"))}
              </>
            ) : page === "blocked" ? (
              title(
                "Unavailable for this age|इस आयु के लिए उपलब्ध नहीं|આ ઉંમર માટે ઉપલબ્ધ નથી",
              )
            ) : page !== "loading" ? (
              <>
                <Panel
                  icon="user"
                  label={t(page === "login" ? login : join)}
                  tone={c.peach}
                >
                  {page === "register" && (
                    <Providers
                      {...{ run, t, txt, btn, input }}
                      finish={async ({ access_token }) => {
                        const { session } = await api("external", {
                          birth: dob,
                          accessToken: access_token,
                        });
                        await Secure.deleteItemAsync("plan");
                        await Secure.setItemAsync("session", session);
                        await load();
                      }}
                    />
                  )}
                  {input("Email|ईमेल|ઇમેઇલ", email, E, {
                    keyboardType: "email-address",
                    autoCapitalize: "none",
                  })}
                  {input(
                    "Password (10+)|पासवर्ड (10+)|પાસવર્ડ (10+)",
                    password,
                    W,
                    {
                      secureTextEntry: true,
                    },
                  )}
                  {btn(page === "login" ? login : join, auth, true)}
                  {btn(page === "login" ? join : login, () =>
                    P(page === "login" ? "age" : "login"),
                  )}
                </Panel>
              </>
            ) : null}
            {busy && txt("…")}
          </ScrollView>
          {page === "home" && !help && !senior && !user?.offline && (
            <View
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                paddingBottom: 9,
              }}
            >
              <Dock {...{ tab, setTab, t, large, disabled: busy }} />
            </View>
          )}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
registerRootComponent(App);
