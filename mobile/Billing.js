import { Panel } from "./Visual";
import React, { useState, useEffect } from "react";
import { View, Platform, Linking, Alert } from "react-native";
import * as N from "expo-notifications";
export const configured =
  Platform.OS === "ios"
    ? process.env.EXPO_PUBLIC_RC_IOS
    : process.env.EXPO_PUBLIC_RC_ANDROID;
const products = ["$rc_monthly", "$rc_annual", "family_annual"];
async function trial(info, t) {
  const trial = Object.values(info.entitlements.active).find(
    (x) => x.periodType === "TRIAL" && x.expirationDate,
  );
  if (!trial) return;
  const date = new Date(Date.parse(trial.expirationDate) - 86400000);
  if (date <= new Date()) return;
  try {
    if (Platform.OS === "android")
      await N.setNotificationChannelAsync("default", {
        name: "Kinwell",
        importance: 4,
      });
    if (!(await N.requestPermissionsAsync()).granted) throw Error();
    await N.scheduleNotificationAsync({
      identifier: "trial",
      content: {
        title: "Kinwell",
        body: t(
          "Trial ends tomorrow. Review your subscription.|ट्रायल कल समाप्त होगा। सदस्यता जाँचें।|ટ્રાયલ કાલે પૂરું થશે. સભ્યપદ તપાસો.",
        ),
      },
      trigger: { type: N.SchedulableTriggerInputTypes.DATE, date },
    });
  } catch {
    Alert.alert(
      t("Set your own trial reminder|ट्रायल का अलार्म रखें|ટ્રાયલનું એલાર્મ રાખો"),
    );
  }
}
export default function Billing({ api, btn, txt, title, t, run, close }) {
  const [store, S] = useState(null);
  async function refresh() {
    const account = await api("billing");
    if (!account.customer) throw Error();
    const sdk = require("react-native-purchases").default;
    if (!(await sdk.isConfigured()))
      sdk.configure({ apiKey: configured, appUserID: account.customer });
    else if ((await sdk.getAppUserID()) !== account.customer)
      await sdk.logIn(account.customer);
    const packages =
      (await sdk.getOfferings()).current?.availablePackages || [];
    S({ account, sdk, packages });
  }
  useEffect(() => {
    if (configured) run(refresh);
  }, []);
  if (!configured) return null;
  return (
    <Panel icon="award" label={t("Membership|सदस्यता|સભ્યપદ")} tone="#ffefda">
      {close && btn("Close|बंद करें|બંધ કરો", close)}
      {txt(
        "Premium unlocks subscriber activities. Family covers up to six members.|प्रीमियम गतिविधियाँ खोलें। परिवार में छह सदस्य तक।|પ્રીમિયમ પ્રવૃત્તિઓ ખોલો. પરિવારમાં છ સભ્યો સુધી.",
      )}
      {store && (
        <>
          {txt(
            {
              free: "Free|मुफ़्त|મફત",
              family: "Family|परिवार|પરિવાર",
              premium: "Premium",
            }[store.account.plan],
          )}
          {txt(
            "Auto-renews until cancelled. Manage in your store. Deleting Kinwell does not cancel billing.|रद्द करने तक नवीनीकरण। स्टोर से रद्द करें। खाता हटाने से भुगतान बंद नहीं होता।|રદ કરો ત્યાં સુધી નવીકરણ. સ્ટોરમાંથી રદ કરો. ખાતું કાઢવાથી ચુકવણી બંધ થતી નથી.",
          )}
          {store.account.plan === "free" &&
            store.packages
              .filter(
                (p) =>
                  products.includes(p.identifier) &&
                  ["P1M", "P1Y"].includes(p.product.subscriptionPeriod),
              )
              .map((p) => {
                const label = t(
                  p.identifier === "family_annual"
                    ? "Family|परिवार|પરિવાર"
                    : "Premium",
                );
                const period = t(
                  p.product.subscriptionPeriod === "P1Y"
                    ? "year|वर्ष|વર્ષ"
                    : "month|महीना|મહિનો",
                );
                return btn(
                  label + " · " + p.product.priceString + " / " + period,
                  () =>
                    run(async () => {
                      try {
                        const result = await store.sdk.purchasePackage(p);
                        await trial(result.customerInfo, t);
                        await refresh();
                      } catch (e) {
                        if (!e.userCancelled) throw e;
                      }
                    }),
                  true,
                  p.identifier,
                );
              })}
          {btn("Restore purchases|खरीद बहाल करें|ખરીદી પાછી મેળવો", () =>
            run(async () => {
              await store.sdk.restorePurchases();
              await refresh();
            }),
          )}
          {btn("Manage or cancel|रद्द करें|રદ કરો", () =>
            Linking.openURL(
              Platform.OS === "ios"
                ? "https://apps.apple.com/account/subscriptions"
                : "https://play.google.com/store/account/subscriptions",
            ),
          )}
        </>
      )}
      {btn("Refresh membership|सदस्यता जाँचें|સભ્યપદ તપાસો", () => run(refresh))}
    </Panel>
  );
}
