import { Panel } from "./Visual";
import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
export default function Review({ api, run, btn, title, txt, input, card, t }) {
  const [premium, set] = useState(false),
    [queue, Q] = useState({ items: [] }),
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
  if (!queue.role)
    return queue.ref ? <Text selectable>ID · {queue.ref}</Text> : null;
  return (
    <Panel
      icon="edit-3"
      label={t(
        queue.role === "author"
          ? "Content studio|सामग्री|સામગ્રી"
          : "Expert review|समीक्षा|સમીક્ષા",
      )}
      tone="#e5efe2"
    >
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
          {btn("Premium", () => set(!premium), premium, "tier", false, premium)}
          {btn("Submit for review|समीक्षा के लिए भेजें|સમીક્ષા માટે મોકલો", () =>
            load({
              action: "submit",
              premium,
              heading: fields.slice(0, 3).join("|"),
              guide: fields.slice(3).join("|"),
            }),
          )}
        </>
      )}
      {queue.items.map(
        ({ id, premium, heading, guide, status, reviewer, reviewed }) => (
          <View key={id} style={card}>
            {title(heading)}
            {!!premium && txt("Premium")}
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
              txt(
                {
                  pending: "Pending|लंबित|બાકી",
                  withdrawn: "Withdrawn|हटाया गया|પાછું લીધું",
                  rejected: "Rejected|अस्वीकृत|નકાર્યું",
                }[status] || status,
              )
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
        ),
      )}
    </Panel>
  );
}
