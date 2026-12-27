import React, { useState } from "react";
import {
  Image,
  View,
  Text,
  Pressable,
  ImageBackground,
  useWindowDimensions,
} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { LinearGradient } from "expo-linear-gradient";
import { colors as c, geometry as g, tabs, stats } from "./design.json";
import { day } from "./wellness";
const runner = require("./art/runner.png");
const sprite = require("./art/botanical.png");
const horizontal = { flexDirection: "row", alignItems: "center", gap: 9 };
const between = { ...horizontal, justifyContent: "space-between" };
const labels = [
  "Today|आज|આજે",
  "Explore|खोजें|શોધો",
  "Mind|मन|મન",
  "Track|दर्ज करें|નોંધ",
  "Family|परिवार|પરિવાર",
  "Me|मैं|હું",
];
export function Dock({ tab, setTab, t, disabled, large }) {
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 370 || fontScale > 1.2 || large;
  return (
    <View
      style={{
        ...between,
        alignSelf: "center",
        width: "95%",
        maxWidth: 580,
        backgroundColor: c.dock,
        borderRadius: 32,
        padding: 8,
        gap: 0,
        marginVertical: 6,
      }}
    >
      {tabs.icons.map((name, index) => {
        const active = tab === index,
          label = t(labels[index]);
        return (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: active, disabled }}
            disabled={disabled}
            onPress={() => setTab(index)}
            style={{
              alignItems: "center",
              justifyContent: "center",
              minHeight: g.touch,
              flex: 1,
              gap: 3,
            }}
          >
            <View
              style={{
                width: 40,
                height: 40,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: active ? c.surface : "transparent",
                borderRadius: 20,
              }}
            >
              <Feather
                name={name}
                size={22}
                color={active ? c.green : "#d2c9bf"}
              />
            </View>
            {!compact && (
              <Text
                style={{
                  color: active ? "white" : "#d2c9bf",
                  fontSize: 11,
                  fontWeight: "600",
                }}
              >
                {label}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
export function Art({ index = 0, size = 105 }) {
  return (
    <View
      accessible={false}
      style={{
        width: size,
        height: size,
        overflow: "hidden",
        alignSelf: "center",
      }}
    >
      <Image
        source={sprite}
        accessible={false}
        resizeMode="stretch"
        style={{
          position: "absolute",
          width: size * 2,
          height: size * 2,
          left: -(index % 2) * size,
          top: -Math.floor(index / 2) * size,
        }}
      />
    </View>
  );
}
export function Scene({ index = 0, size = 180 }) {
  return (
    <LinearGradient
      colors={[c.paper, "#edd4bc", "#d7efcb", c.paper]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ borderRadius: g.panel, padding: 7 }}
    >
      <Art index={index} size={size} />
    </LinearGradient>
  );
}
export function Banner({ children }) {
  return (
    <ImageBackground
      source={runner}
      resizeMode="cover"
      style={{
        overflow: "hidden",
        borderRadius: g.panel,
        backgroundColor: c.peach,
      }}
    >
      <LinearGradient
        colors={[c.peach, "#ffefdaed", "#ffefda00"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ minHeight: 215, padding: 19, justifyContent: "center" }}
      >
        <View style={{ maxWidth: "58%", gap: 9 }}>{children}</View>
      </LinearGradient>
    </ImageBackground>
  );
}
export function Dashboard({
  data,
  date,
  done,
  txt,
  title,
  t,
  card,
  large,
  contrast,
}) {
  const { width, fontScale } = useWindowDimensions();
  const wide = large || fontScale > 1.25;
  const count = Object.values(done).filter(Boolean).length;
  const minutes = Object.values(data.durations?.[date] || {}).reduce(
    (total, x) => total + x,
    0,
  );
  const metrics = {
    steps: [data.steps?.[date] ?? "—", "Steps|कदम|પગલાં"],
    minutes: [minutes || "—", "Minutes|मिनट|મિનિટ"],
    completed: [count + "/3", "Activities|गतिविधियाँ|પ્રવૃત્તિઓ"],
  };
  const pictureWidth = Math.min(width, 650);
  return (
    <View style={{ marginHorizontal: -g.gutter, marginTop: -6 }}>
      <ImageBackground
        source={runner}
        style={{ height: pictureWidth * 1.48, backgroundColor: c.peach }}
        resizeMode="cover"
      >
        <View
          style={{
            padding: g.gutter,
            alignSelf: "flex-start",
            borderBottomRightRadius: g.panel,
            backgroundColor: wide || contrast ? c.surface : "transparent",
            gap: 4,
          }}
        >
          {title("Hello there|नमस्ते|નમસ્તે")}
          {txt(date, { fontSize: 17 })}
        </View>
      </ImageBackground>
      <View
        style={{
          ...card,
          marginHorizontal: g.gutter,
          backgroundColor: c.peach,
          marginTop: -91,
        }}
      >
        <View style={horizontal}>
          <Feather name="zap" size={22} color={c.green} />
          {txt("Active stats|आज के आँकड़े|આજના આંકડા", {
            fontWeight: "700",
            fontSize: 21,
          })}
        </View>
        <View style={wide ? { gap: 10 } : between}>
          {stats.items.map((key) => (
            <View key={key} style={wide ? { gap: 2 } : { flex: 1 }}>
              {txt(String(metrics[key][0]), {
                fontSize: width < 365 ? 21 : 26,
                fontWeight: "600",
                letterSpacing: -1,
              })}
              {txt(metrics[key][1], { fontSize: wide ? 18 : 13 })}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
export function Week({ data, date, txt, title, btn, card, t }) {
  const [weekly, show] = useState(true),
    [selected, select] = useState(6);
  const points = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(date + "T12:00:00");
    d.setDate(d.getDate() + i - 6);
    const key = day(d);
    return {
      key,
      value: data.steps?.[key],
      label: d.toLocaleDateString(t("en-IN|hi-IN|gu-IN"), { weekday: "short" }),
    };
  });
  const max = Math.max(1, ...points.map((x) => x.value ?? 0));
  const active = points[selected];
  return (
    <>
      {title("Activity summary|गतिविधि सारांश|પ્રવૃત્તિ સારાંશ")}
      <View style={card}>
        <View style={{ ...between, flexWrap: "wrap" }}>
          <View style={horizontal}>
            <Feather name="activity" size={22} color={c.green} />
            {txt("Steps|कदम|પગલાં", { fontWeight: "700" })}
          </View>
          {btn(weekly ? "Day|दिन|દિવસ" : "Week|सप्ताह|અઠવાડિયું", () =>
            show(!weekly),
          )}
        </View>
        {weekly && (
          <View style={{ ...horizontal, alignItems: "flex-end", gap: 5 }}>
            {points.map(({ key, value, label }, i) => (
              <Pressable
                key={key}
                accessibilityLabel={key + " · " + (value ?? "—")}
                accessibilityRole="button"
                accessibilityState={{ selected: i === selected }}
                onPress={() => select(i)}
                style={{
                  flex: 1,
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: 5,
                  minHeight: 120,
                }}
              >
                <View
                  style={{
                    width: "92%",
                    borderRadius: 12,
                    height: value == null ? 80 : 12 + (value / max) * 90,
                    backgroundColor:
                      value == null
                        ? "#eee9e0"
                        : i === selected
                          ? c.orange
                          : c.green,
                    borderTopWidth: i === selected ? 4 : 0,
                    borderColor: c.ink,
                  }}
                />
                {txt(label, { fontSize: 11 })}
              </Pressable>
            ))}
          </View>
        )}
        {txt(
          active.key +
            "  ·  " +
            (active.value ?? t("Not imported|आयात नहीं हुआ|આયાત નથી")),
          { fontWeight: "600" },
        )}
      </View>
      <View style={{ ...horizontal, alignItems: "stretch" }}>
        {[
          [
            1,
            "Activities|गतिविधियाँ|પ્રવૃત્તિઓ",
            Object.values(data.days?.[date] || {}).filter(Boolean).length +
              "/3",
          ],
          [
            2,
            "Water|पानी|પાણી",
            (data.items || []).filter((x) => x.type === 1 && x.log[date] === 0)
              .length,
          ],
        ].map(([i, label, v]) => (
          <View
            key={i}
            style={{
              ...card,
              padding: 14,
              flex: 1,
              gap: 7,
              backgroundColor: i === 1 ? c.peach : c.surface,
            }}
          >
            <Art size={72} index={i} />
            {txt(label)}
            {txt(String(v), { fontSize: 29, fontWeight: "600" })}
          </View>
        ))}
      </View>
    </>
  );
}

// Consistent section heading and tap targets for account and care actions.
export function Panel({ icon, label, children, tone = c.surface }) {
  return (
    <View
      style={{
        padding: 18,
        gap: 14,
        backgroundColor: tone,
        borderRadius: g.panel,
      }}
    >
      <View style={horizontal}>
        <View
          style={{
            width: 42,
            height: 42,
            borderRadius: 22,
            backgroundColor: c.mint,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Feather name={icon} size={21} color={c.green} />
        </View>
        <Text
          accessibilityRole="header"
          style={{
            fontSize: 20,
            letterSpacing: -0.4,
            color: c.ink,
            fontWeight: "700",
            flex: 1,
          }}
        >
          {label}
        </Text>
      </View>
      {children}
    </View>
  );
}
