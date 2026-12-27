import React, { useEffect, useState } from "react";
import { View, Alert } from "react-native";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import * as Speech from "expo-speech";
import { routines as defaults } from "./library";
export default function Explore({ api, t, title, txt, btn, row, card }) {
  const [i, set] = useState(0);
  const [published, update] = useState([]);
  useEffect(() => {
    api("content")
      .then(({ items }) =>
        update(items.filter((x) => x.status === "published")),
      )
      .catch(() => {});
  }, []);
  const routines = [...defaults, ...published.map((x) => [x.heading, x.guide])];
  const sound = useAudioPlayer(require("./shore.wav"));
  const { playing } = useAudioPlayerStatus(sound);
  useEffect(
    () => () => {
      Speech.stop();
    },
    [i],
  );
  useEffect(() => {
    if (playing) {
      const id = setTimeout(() => sound.pause(), 900000);
      return () => clearTimeout(id);
    }
  }, [playing]);
  return (
    <>
      {title("Explore|खोजें|શોધો")}
      <View style={row}>
        {routines.map(([name], n) => btn(name, () => set(n), i === n, n))}
      </View>
      <View style={card}>
        {title(routines[i][0])}
        {txt(routines[i][1])}
        {i >= defaults.length &&
          txt(
            published[i - defaults.length].reviewer +
              " · " +
              published[i - defaults.length].reviewed +
              " UTC",
          )}
        {i > 0 &&
          i < 5 &&
          txt(
            "Stop if uncomfortable or dizzy.|असुविधा या चक्कर हो तो रुकें।|તકલીફ થાય કે ચક્કર આવે તો રોકાઓ.",
          )}
        {btn(
          "Listen|सुनें|સાંભળો",
          async () => {
            sound.pause();
            await Speech.stop();
            Speech.speak(t(routines[i][1]), {
              rate: 0.82,
              language: t("en-IN|hi-IN|gu-IN"),
              onError: () =>
                Alert.alert(
                  t("Voice unavailable|आवाज़ उपलब्ध नहीं|અવાજ ઉપલબ્ધ નથી"),
                ),
            });
          },
          true,
        )}
        {btn("Stop narration|वाचन रोकें|વાંચન રોકો", () => Speech.stop())}
      </View>
      {btn(
        playing
          ? "Pause waves|लहरें रोकें|મોજાં રોકો"
          : "Ocean waves · 15 min|लहरें · 15 मिनट|મોજાં · 15 મિનિટ",
        () => {
          if (playing) sound.pause();
          else {
            Speech.stop();
            sound.loop = true;
            sound.play();
          }
        },
      )}
    </>
  );
}
