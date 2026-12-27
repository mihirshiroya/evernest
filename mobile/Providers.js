import { Panel } from "./Visual";
import React, { useState } from "react";
import * as Browser from "expo-web-browser";
import * as Crypto from "expo-crypto";
import { Alert } from "react-native";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const redirect = "com.evernest.kinwell://signin";
async function post(path, body) {
  const r = await fetch(url + "/auth/v1/" + path, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw Error();
  return r.json();
}
async function social(provider, finish) {
  const verifier = Array.from(await Crypto.getRandomBytesAsync(32), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  const digest = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    verifier,
    { encoding: Crypto.CryptoEncoding.BASE64 },
  );
  const challenge = digest
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  const auth =
    url +
    "/auth/v1/authorize?provider=" +
    provider +
    "&redirect_to=" +
    encodeURIComponent(redirect) +
    "&code_challenge_method=s256&code_challenge=" +
    challenge;
  const r = await Browser.openAuthSessionAsync(auth, redirect);
  if (r.type !== "success") return;
  if (!r.url.startsWith(redirect + "?")) throw Error();
  const auth_code = new URL(r.url).searchParams.get("code");
  if (!auth_code) throw Error();
  await finish(
    await post("token?grant_type=pkce", { auth_code, code_verifier: verifier }),
  );
}
export default function Providers({ run, finish, t, txt, btn, input }) {
  const [phone, P] = useState("+91"),
    [sent, S] = useState(""),
    [token, T] = useState("");
  if (!key || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) return null;
  return (
    <Panel
      icon="smartphone"
      label={t("More ways to join|अन्य विकल्प|અન્ય વિકલ્પો")}
      tone="#e3efdf"
    >
      {txt("Or sign in or join|या लॉग इन करें या जुड़ें|અથવા પ્રવેશ કરો કે જોડાઓ")}
      {["google", "apple"].map((p) =>
        btn(p === "google" ? "Google" : "Apple", () =>
          run(() => social(p, finish)),
        ),
      )}
      {input(
        "Phone|फ़ोन|ફોન",
        phone,
        (v) => {
          P(v);
          S("");
          T("");
        },
        { keyboardType: "phone-pad", maxLength: 16 },
      )}
      {btn("Send SMS code|कोड भेजें|કોડ મોકલો", () =>
        run(async () => {
          if (!/^\+[1-9]\d{7,14}$/.test(phone))
            return Alert.alert(t("Check number|नंबर जाँचें|નંબર તપાસો"));
          await post("otp", { phone, channel: "sms", create_user: true });
          S(phone);
        }),
      )}
      {!!sent && (
        <>
          {input("SMS code|कोड|કોડ", token, T, {
            keyboardType: "number-pad",
            maxLength: 10,
          })}
          {btn(
            "Verify|जाँचें|ચકાસો",
            () =>
              run(async () =>
                finish(
                  await post("verify", { phone: sent, token, type: "sms" }),
                ),
              ),
            true,
          )}
        </>
      )}
    </Panel>
  );
}
