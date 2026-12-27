import React from "react";
import { Alert } from "react-native";
import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
export function Settings({ user, exit, t, title, btn }) {
  const remove = "Delete account|खाता हटाएँ|ખાતું કાઢો";
  return (
    <>
      {title("My account|मेरा खाता|મારું ખાતું")}
      {btn(
        "Share private export|निजी डेटा साझा करें|ખાનગી માહિતી શેર કરો",
        async () => {
          const file = new File(Paths.cache, "kinwell.json");
          try {
            file.write(
              JSON.stringify({ band: user.band, data: user.data }, null, 2),
            );
            await shareAsync(file.uri);
          } catch {
            Alert.alert(t("Export failed|निर्यात असफल|નિકાસ નિષ્ફળ"));
          } finally {
            if (file.exists) file.delete();
          }
        },
      )}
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
    </>
  );
}
export default Settings;
