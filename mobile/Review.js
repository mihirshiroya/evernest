import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
export default function Review({ api, run, btn, title, txt, input, card }) {
  const [queue, Q] = useState({ items: [] }),
    [fields, F] = useState(Array(6).fill(""));
  function load(body = {}) {
    run(async () => {
      Q(await api("content", body));
      if (body.action === "submit") F(Array(6).fill(""));
    });
  }
  useEffect(() => {
    load();
  }, []);
  return (
    <>
      {btn("Refresh activities|गतिविधियाँ ताज़ा करें|પ્રવૃત્તિ ફરી જુઓ", () => load())}
      {!!queue.ref && <Text selectable>ID · {queue.ref}</Text>}
      {queue.role === "author" && (
        <>
          {["Title", "शीर्षक", "શીર્ષક", "Guide", "निर्देश", "માર્ગદર્શન"].map(
            (s, i) => (
              <View key={s}>
                {input(
                  s,
                  fields[i],
                  (v) => F(fields.map((x, j) => (j === i ? v : x))),
                  { multiline: i >= 3, maxLength: i >= 3 ? 1500 : 90 },
                )}
              </View>
            ),
          )}
          {btn("Submit for review|समीक्षा के लिए भेजें|સમીક્ષા માટે મોકલો", () =>
            load({
              action: "submit",
              heading: fields.slice(0, 3).join("|"),
              guide: fields.slice(3).join("|"),
            }),
          )}
        </>
      )}
      {queue.items.map(({ id, heading, guide, status, reviewer, reviewed }) => (
        <View key={id} style={card}>
          {title(heading)}
          {txt(guide)}
          {queue.role === "expert" && status === "pending" && (
            <Text>
              {heading.split("|").join("\n")}
              {"\n"}
              {guide.split("|").join("\n")}
            </Text>
          )}
          {status === "published" ? (
            <Text>
              {reviewer} · {reviewed} UTC
            </Text>
          ) : (
            txt(status)
          )}
          {queue.role === "expert" && status === "pending" && (
            <>
              {btn(
                "Approve|स्वीकार|મંજૂર",
                () => load({ action: "approve", id }),
                true,
              )}
              {btn("Reject|अस्वीकार|નકારો", () =>
                load({ action: "reject", id }),
              )}
            </>
          )}
          {queue.role === "expert" &&
            status === "published" &&
            btn("Withdraw|हटाएँ|કાઢો", () => load({ action: "withdraw", id }))}
        </View>
      ))}
    </>
  );
}
