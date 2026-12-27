import { Panel } from "./Visual";
import React, { useState, useEffect, useRef } from "react";
import { View, Alert } from "react-native";
import { File, Paths } from "expo-file-system";
import {
  useAudioRecorder,
  RecordingPresets,
  AudioModule,
  setAudioModeAsync,
  useAudioPlayer,
} from "expo-audio";
export default function Voice({ api, run, btn, txt, t }) {
  const recorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    bitRate: 48000,
    numberOfChannels: 1,
  });
  const player = useAudioPlayer();
  const [notes, set] = useState([]),
    [active, A] = useState(false);
  const alive = useRef(true),
    timer = useRef(null),
    playing = useRef(null);
  async function update(body) {
    const result = await api("voices", body);
    if (alive.current) set(result.notes);
  }
  function clear() {
    const f = playing.current;
    if (f?.exists) f.delete();
    playing.current = null;
  }
  async function finish(save) {
    clearTimeout(timer.current);
    if (alive.current) A(false);
    try {
      if (recorder.isRecording) await recorder.stop();
      if (!recorder.uri) return;
      const file = new File(recorder.uri);
      try {
        if (save && alive.current && file.exists)
          await update({ action: "add", audio: await file.base64() });
      } finally {
        if (file.exists) file.delete();
      }
    } finally {
      await setAudioModeAsync({ allowsRecording: false });
    }
  }
  useEffect(() => {
    alive.current = true;
    run(() => update({}));
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
      clear();
      if (timer.current) finish(false).catch(() => {});
    };
  }, []);
  async function begin() {
    if (
      !(await AudioModule.requestRecordingPermissionsAsync()).granted ||
      !alive.current
    )
      return Alert.alert(
        t("Microphone unavailable|माइक उपलब्ध नहीं|માઇક ઉપલબ્ધ નથી"),
      );
    player.pause();
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    if (!alive.current) return finish(false);
    recorder.record();
    A(true);
    timer.current = setTimeout(() => run(() => finish(true)), 18000);
  }
  async function play(stamp) {
    const { audio } = await api("voices", { action: "get", stamp });
    if (!alive.current) return;
    player.pause();
    clear();
    const file = new File(Paths.cache, "journal-" + stamp + ".m4a");
    playing.current = file;
    file.create({ overwrite: true });
    file.write(audio, { encoding: "base64" });
    player.replace(file.uri);
    player.play();
  }
  return (
    <>
      {btn(
        active
          ? "Stop & save|रोकें और सहेजें|રોકો અને સાચવો"
          : "Voice note · 18 s|आवाज़ · 18 सेकंड|અવાજ · 18 સેકંડ",
        () => run(active ? () => finish(true) : begin),
        true,
      )}
      {!active &&
        notes.map((stamp) => (
          <Panel key={stamp} label={t("Voice note|आवाज़|અવાજ")} icon="mic">
            {txt(new Date(stamp).toLocaleString())}
            {btn("Play|सुनें|સાંભળો", () => run(() => play(stamp)))}
            {btn("Stop|रोकें|રોકો", () => player.pause())}
            {btn("Delete recording|रिकॉर्डिंग हटाएँ|રેકોર્ડિંગ કાઢો", () =>
              run(async () => {
                player.pause();
                clear();
                await update({ action: "delete", stamp });
              }),
            )}
          </Panel>
        ))}
    </>
  );
}
