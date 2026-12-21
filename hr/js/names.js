// Arabic name -> English spelling. A table of common Egyptian names first, then a simple
// letter-by-letter fallback. It is a first draft: the portal lets you edit every result.
const norm = (s) => String(s || "").replace(/[ً-ْـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/\s+/g, " ").trim();

const RAW = {
  محمد: "Mohamed", احمد: "Ahmed", محمود: "Mahmoud", مصطفى: "Mostafa", علي: "Ali", عمر: "Omar", عمرو: "Amr", خالد: "Khaled",
  حسن: "Hassan", حسين: "Hussein", ابراهيم: "Ibrahim", اسماعيل: "Ismail", يوسف: "Youssef", كريم: "Karim", طارق: "Tarek",
  هشام: "Hisham", وليد: "Walid", ايمن: "Ayman", ايهاب: "Ihab", شريف: "Sherif", عادل: "Adel", سامح: "Sameh", سامي: "Sami",
  سمير: "Samir", سعيد: "Said", صلاح: "Salah", ياسر: "Yasser", زياد: "Ziad", تامر: "Tamer", هاني: "Hany",
  ماجد: "Maged", مجدي: "Magdy", ماهر: "Maher", مدحت: "Medhat", نبيل: "Nabil", نادر: "Nader", ناصر: "Nasser", رامي: "Ramy",
  رمضان: "Ramadan", رضا: "Reda", رشدي: "Roshdy", ربيع: "Rabie", سيف: "Seif", شادي: "Shady", شعبان: "Shaaban", طه: "Taha",
  عاطف: "Atef", عاصم: "Assem", عثمان: "Osman", عصام: "Essam", علاء: "Alaa", عماد: "Emad", عمار: "Ammar", فارس: "Fares",
  فتحي: "Fathy", فادي: "Fady", فريد: "Farid", فؤاد: "Fouad", قاسم: "Kassem", كمال: "Kamal", مؤمن: "Moamen", مازن: "Mazen",
  مالك: "Malek", مراد: "Mourad", مروان: "Marwan", منصور: "Mansour", منير: "Mounir", مهند: "Mohannad", مينا: "Mina",
  نور: "Nour", هيثم: "Haitham", وائل: "Wael", يحيى: "Yehia", يونس: "Younis", جمال: "Gamal", جلال: "Galal", حازم: "Hazem",
  حاتم: "Hatem", حمدي: "Hamdy", حمزة: "Hamza", خليل: "Khalil", رؤوف: "Raouf", زكريا: "Zakaria", سعد: "Saad", سلطان: "Sultan",
  سليمان: "Soliman", شاكر: "Shaker", صبري: "Sabry", صفوت: "Safwat", ضياء: "Diaa", عبدالله: "Abdallah", عزت: "Ezzat",
  عطية: "Atia", فاروق: "Farouk", فهمي: "Fahmy", لطفي: "Lotfy", مجدى: "Magdy", مختار: "Mokhtar", ممدوح: "Mamdouh",
  منتصر: "Montaser", نصر: "Nasr", نعمان: "Noaman", هلال: "Helal", ياسين: "Yassin", السيد: "El Sayed", الشريف: "El Sherif",
  فاطمة: "Fatma", عائشة: "Aisha", مريم: "Mariam", سارة: "Sara", سلمى: "Salma", هدى: "Hoda", هبة: "Heba", ايمان: "Eman",
  اسماء: "Asmaa", اميرة: "Amira", امل: "Amal", الاء: "Alaa", ايه: "Aya", اية: "Aya", دينا: "Dina", دعاء: "Doaa", رنا: "Rana",
  رانيا: "Rania", ريهام: "Reham", ريم: "Reem", زينب: "Zeinab", شيماء: "Shaimaa", شهد: "Shahd", ضحى: "Doha", عبير: "Abeer",
  غادة: "Ghada", فرح: "Farah", لبنى: "Lobna", ليلى: "Layla", لمياء: "Lamia", منى: "Mona", منار: "Manar", منة: "Menna",
  مها: "Maha", ميرنا: "Mirna", نادين: "Nadine", نادية: "Nadia", نجلاء: "Naglaa", نهى: "Noha", نسمة: "Nesma", نرمين: "Nermeen",
  هاجر: "Hagar", هند: "Hend", هالة: "Hala", وفاء: "Wafaa", ياسمين: "Yasmin", يسرا: "Yosra", سمر: "Samar", سمية: "Somaya",
  سحر: "Sahar", سهير: "Soheir", صفاء: "Safaa", رحمة: "Rahma", رضوى: "Radwa", روان: "Rawan", رهف: "Rahaf", اسراء: "Esraa",
  بسمة: "Basma", بسنت: "Bassant", تسنيم: "Tasneem", جميلة: "Gamila", جيهان: "Gihan", حنان: "Hanan", حبيبة: "Habiba",
  خديجة: "Khadija", دلال: "Dalal", ولاء: "Walaa", ملك: "Malak", ميار: "Mayar", مي: "Mai", ميرفت: "Mervat", نورهان: "Nourhan",
  آلاء: "Alaa", ابتسام: "Ebtesam", انجي: "Engy", ندى: "Nada", نيرة: "Nayra", هناء: "Hanaa", ريما: "Rima", لينا: "Lina",
  رحمن: "Rahman", عزيز: "Aziz", حكيم: "Hakim", رحيم: "Rahim", الدين: "Eldin", بكر: "Bakr", صديق: "Sedik", غندور: "Ghandour", جنى: "Jana", جودي: "Judy", كوثر: "Kawthar", سلوى: "Salwa", سناء: "Sanaa", شروق: "Shorouk", علياء: "Aliaa", عزة: "Ezza",
};
const DICT = Object.fromEntries(Object.entries(RAW).map(([k, v]) => [norm(k), v]));

const L = { ا: "a", ب: "b", ت: "t", ث: "th", ج: "g", ح: "h", خ: "kh", د: "d", ذ: "z", ر: "r", ز: "z", س: "s", ش: "sh", ص: "s", ض: "d", ط: "t", ظ: "z", ع: "a", غ: "gh", ف: "f", ق: "k", ك: "k", ل: "l", م: "m", ن: "n", ه: "h", و: "o", ي: "y", ء: "a" };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const VOW = /[aeiouy]/;

function letters(w) {
  let out = "";
  for (const ch of w) {
    let m = L[ch]; if (m == null) { out += ch; continue; }
    if (ch === "ي" && w.indexOf(ch) !== w.length - 1) m = "i";
    // two consonants side by side get a vowel between them so the name stays readable
    if (out && !VOW.test(out.slice(-1)) && !VOW.test(m[0]) && /[بتثجحخدذرزسشصضطظعغفقكلمنهء]/.test(ch)) out += "a";
    out += m;
  }
  return cap(out);
}

function word(w) {
  if (DICT[w]) return DICT[w];
  if (w.startsWith("عبد") && w.length > 4) { const r = w.slice(3).replace(/^ال/, ""); return r === "له" || r === "ه" ? "Abdallah" : "Abdel" + (DICT[r] || letters(r)).toLowerCase(); }
  if (w.startsWith("ال") && w.length > 3) return "El " + word(w.slice(2));
  return letters(w);
}

export function toEnglish(arabic) {
  const ws = norm(arabic).split(" ").filter(Boolean), out = [];
  for (let i = 0; i < ws.length; i++) {
    if (ws[i] === "عبد" && ws[i + 1]) { const nx = ws[++i].replace(/^ال/, ""); out.push(nx === "له" ? "Abdallah" : "Abdel" + (DICT[nx] || letters(nx)).toLowerCase()); continue; }
    if (ws[i] === "ابو" && ws[i + 1]) { out.push("Abou " + word(ws[++i])); continue; }
    if (ws[i] === "ابن" && ws[i + 1]) { out.push("Ibn " + word(ws[++i])); continue; }
    out.push(word(ws[i]));
  }
  return out.join(" ");
}
