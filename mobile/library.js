const routines = [
  [
    "Breathe|साँस लें|શ્વાસ લો",
    "Let your breath move at its own pace. Notice the air at your nose. Return gently when distracted.|साँस सहज रखें। नाक पर हवा महसूस करें। ध्यान भटके तो धीरे लौटें।|શ્વાસ સહજ રાખો. નાક પાસે હવા અનુભવો. ધ્યાન ભટકે તો હળવેથી પાછા આવો.",
  ],
  [
    "Desk stretch|डेस्क पर खिंचाव|ડેસ્ક પર કસરત",
    "Sit tall. Relax your jaw and roll your shoulders slowly.|सीधे बैठें। जबड़ा ढीला रखें और कंधे धीरे घुमाएँ।|સીધા બેસો. જડબું ઢીલું રાખો અને ખભા ધીમે ફેરવો.",
  ],
  [
    "Chair yoga|कुर्सी योग|ખુરશી યોગ",
    "Sit on a stable chair, feet flat. Rest hands on thighs. Gently lengthen your back and relax.|स्थिर कुर्सी पर पैर ज़मीन पर रखें। हाथ जाँघों पर रखें। पीठ सहज सीधी करें और आराम करें।|સ્થિર ખુરશી પર પગ જમીન પર રાખો. હાથ સાથળ પર રાખો. પીઠ હળવેથી સીધી કરો અને આરામ કરો.",
  ],
  [
    "Home movement|घर पर व्यायाम|ઘરે કસરત",
    "Sit supported. Slowly straighten one knee, lower and switch sides. Rest between turns.|सहारा लेकर बैठें। एक घुटना धीरे सीधा करें और नीचे रखें। आराम करके पैर बदलें।|ટેકો લઈને બેસો. એક ઘૂંટણ ધીમે સીધો કરીને નીચે મૂકો. આરામ પછી પગ બદલો.",
  ],
  [
    "Seated balance|बैठकर संतुलन|બેઠા સંતુલન",
    "Keep both feet down and hold the chair arms. Shift slightly left, return to centre, then right.|पैर ज़मीन पर रखें और कुर्सी के हत्थे पकड़ें। थोड़ा बाएँ झुकें, बीच में लौटें, फिर दाएँ।|પગ જમીન પર રાખી ખુરશીના હાથા પકડો. સહેજ ડાબે નમો, મધ્યમાં આવો, પછી જમણે.",
  ],
  [
    "Bedtime story|सोने की कहानी|સૂવાની વાર્તા",
    "A small boat rested by a quiet bank. One by one the lights across the river went out. The moon left a little silver path on the water. The boat rocked gently until the river was still.|शांत किनारे एक नाव थी। नदी पार एक एक कर दीप बुझे। चाँद ने पानी पर चाँदी की राह बनाई। नाव धीरे झूली और नदी शांत हो गई।|શાંત કિનારે એક હોડી હતી. નદી પાર એક પછી એક દીવા બુઝાયા. ચાંદે પાણી પર રૂપેરી કેડી બનાવી. હોડી હળવેથી ઝૂલી અને નદી શાંત થઈ.",
  ],
];
const ground = [
  "Feel your feet on the floor.|पैरों के नीचे ज़मीन महसूस करें।|પગ નીચે જમીન અનુભવો.",
  "Name three things you see.|तीन दिखती चीज़ों के नाम लें।|દેખાતી ત્રણ વસ્તુનાં નામ કહો.",
  "Notice two sounds. Take a comfortable breath.|दो आवाज़ें सुनें। सहज साँस लें।|બે અવાજ સાંભળો. સહજ શ્વાસ લો.",
];
function risk(s) {
  return /suicid|kill myself|end my life|hurt myself|want to die|आत्महत्या|खुदकुशी|मरना चाह|આત્મહત્યા|મરવા માંગ|આપઘાત/iu.test(
    s,
  );
}
module.exports = { routines, ground, risk };
