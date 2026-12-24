// ========== التسجيل الصوتي ==========
let recognition = null;
let currentType = "supplier"; // supplier or customer

let voiceSession = null;
const SILENCE_MS = 8000;

function startVoice() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert("المتصفح لا يدعم التسجيل الصوتي. استخدم Chrome على الموبايل أو الكمبيوتر.");
    return;
  }

  if (voiceSession) {
    voiceSession.finish();
    return;
  }

  const status = document.getElementById("voice-status");
  const btn = document.getElementById("voice-btn");
  const session = {
    stopped: false,
    buffer: "",
    recognition: null,
    timer: null,
    restartTimer: null,
    finish: function () {}
  };
  voiceSession = session;

  function liveText(extra) {
    return (session.buffer + " " + (extra || "")).replace(/\s+/g, " ").trim();
  }

  function showLive(extra) {
    const text = liveText(extra);
    status.textContent = text
      ? text + " — كمل كلامك. هيقفل بعد ٨ ثواني سكوت، أو اضغط الزر لما تخلّص"
      : "جاري الاستماع... تقدر تسكت وتكمل";
  }

  function armSilence() {
    clearTimeout(session.timer);
    session.timer = setTimeout(function () { session.finish(); }, SILENCE_MS);
  }

  session.finish = function () {
    if (session.stopped) return;
    session.stopped = true;
    clearTimeout(session.timer);
    clearTimeout(session.restartTimer);
    try { if (session.recognition) session.recognition.abort(); } catch (e) {}
    voiceSession = null;
    recognition = null;
    btn.textContent = "🎤 اضغط وتكلم (تسجيل صوتي)";
    const text = session.buffer.replace(/\s+/g, " ").trim();
    if (text) {
      status.textContent = "تم التعرف: " + text;
      parseVoiceText(text);
    } else {
      status.textContent = "ما اتعرفش كلام. جرب تاني واتكلم بعد الضغط على الزر.";
    }
  };

  function listen() {
    if (session.stopped) return;
    const rec = new SpeechRecognition();
    session.recognition = rec;
    recognition = rec;
    rec.lang = "ar-EG";
    rec.continuous = true;
    rec.interimResults = true;
    rec.onstart = function () {
      btn.textContent = "⏹️ خلّصت الكلام، اضغط هنا";
      showLive();
      armSilence();
    };
    rec.onresult = function (event) {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript || "";
        if (event.results[i].isFinal) {
          session.buffer = (session.buffer + " " + piece).replace(/\s+/g, " ").trim();
        } else {
          interim += piece + " ";
        }
      }
      showLive(interim);
      armSilence();
    };
    rec.onerror = function (event) {
      if (event.error === "no-speech" || event.error === "aborted") return;
      if (event.error === "not-allowed") {
        session.stopped = true;
        clearTimeout(session.timer);
        voiceSession = null;
        recognition = null;
        btn.textContent = "🎤 اضغط وتكلم (تسجيل صوتي)";
        status.textContent = "اسمح باستخدام الميكروفون من إعدادات المتصفح.";
      }
    };
    rec.onend = function () {
      if (session.stopped) return;
      session.restartTimer = setTimeout(listen, 300);
    };
    try {
      rec.start();
    } catch (e) {
      session.restartTimer = setTimeout(listen, 400);
    }
  }

  listen();
}

function parseVoiceText(text) {
  const original = String(text || "").replace(/،/g, " ").replace(/\s+/g, " ").trim();
  const withoutDate = original.replace(/\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4}/g, " ");

  let amount = "";
  const numMatch = withoutDate.match(/(\d{1,3}(?:[,،]\d{3})+|\d+)/);
  if (numMatch) {
    let num = parseInt(numMatch[1].replace(/[,،]/g, ""), 10);
    const tail = withoutDate.slice(numMatch.index, numMatch.index + numMatch[0].length + 12);
    if (num < 10000 && /الف|ألف|الاف|آلاف/.test(tail)) num *= 1000;
    amount = String(num);
  } else if (/ميتين|مائتين/.test(withoutDate) && /الف|ألف/.test(withoutDate)) {
    amount = "200000";
  } else if (/مية وخمسين|مائة وخمسين/.test(withoutDate)) {
    amount = "150000";
  } else if (/خمسين/.test(withoutDate) && /الف|ألف/.test(withoutDate)) {
    amount = "50000";
  } else if (/مية|مائة/.test(withoutDate) && /الف|ألف/.test(withoutDate)) {
    amount = "100000";
  }
  if (amount) document.getElementById("amount").value = amount;

  let dateFilled = false;
  const dateMatch = original.match(/(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})/);
  if (dateMatch) {
    let year = dateMatch[3];
    if (year.length === 2) year = "20" + year;
    document.getElementById("date").value =
      dateMatch[1].padStart(2, "0") + "/" + dateMatch[2].padStart(2, "0") + "/" + year;
    dateFilled = true;
  } else if (/اليوم|النهاردة|النهارده/.test(original)) {
    const today = new Date();
    document.getElementById("date").value =
      String(today.getDate()).padStart(2, "0") + "/" +
      String(today.getMonth() + 1).padStart(2, "0") + "/" +
      today.getFullYear();
    dateFilled = true;
  }

  let bank = "";
  if (/تحويل|بنك/.test(original)) {
    if (/بنك\s*مصر|(?:^|\s)مصر(?:\s|$)/.test(original)) bank = "مصر";
    else if (/الأهلي|الاهلي/.test(original)) bank = "الأهلي";
    else if (/القاهرة/.test(original)) bank = "القاهرة";
    else if (/الإسكندرية|الاسكندرية/.test(original)) bank = "الإسكندرية";
  }
  if (bank) document.getElementById("bank").value = bank;

  const typeSelect = document.getElementById("type");
  const isTransfer = /تحويل|حولت|حوالة/.test(original);
  typeSelect.value = currentType === "customer"
    ? (isTransfer ? "تحويل بنكي وارد" : "تحصيل نقدي")
    : (isTransfer ? "تحويل بنكي" : "سداد نقدي");

  const stop = new Set([
    "تم","عمل","سداد","سددت","دفعت","حولت","استلمت","تحويل","بنكي","بنكى","حوالة",
    "كاش","نقدي","نقدا","جنيه","جنية","مبلغ","بمبلغ","الف","ألف","آلاف","الاف",
    "بتاريخ","تاريخ","يوم","اليوم","النهاردة","النهارده",
    "للمورد","للموارد","لمورد","للعميل","لعميل","بنك","من","في","الى","إلى",
    "مصر","الأهلي","الاهلي","القاهرة","الإسكندرية","الاسكندرية","ب",
    "ميتين","مائتين","مية","مائة","خمسين","وخمسين"
  ]);
  const keepLam = new Set(["لؤي","لطفي","ليلى","لمياء","لميس","لينا","لبنى"]);
  const words = original
    .replace(/\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4}/g, " ")
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word && !/^[\d,،]+$/.test(word) && !stop.has(word));
  for (let i = 0; i < words.length; i++) {
    if (words[i].startsWith("ل") && !keepLam.has(words[i])) {
      const rest = words[i].slice(1);
      if (rest.length >= 2) words[i] = rest;
    }
  }
  const name = words.join(" ");
  if (name) document.getElementById("name").value = name;

  document.getElementById("notes").value = original;
  const issues = [];
  if (!name) issues.push("الاسم");
  if (!amount) issues.push("المبلغ");
  if (!dateFilled) issues.push("التاريخ");
  const msg = issues.length
    ? "تم التعرف. راجع: " + issues.join(" و ")
    : "تم ملء البيانات. راجع الاسم ثم احفظ";
  document.getElementById("message").innerHTML = '<div class="success">' + msg + "</div>";
}

// ========== باقي الكود السابق ==========

const storageKey = {
  supplier: "suppliers_data",
  customer: "customers_data"
};

function showForm(type) {
  currentType = type;
  document.getElementById("main-menu").classList.add("hidden");
  document.getElementById("form-section").classList.remove("hidden");

  const title = document.getElementById("form-title");
  const nameLabel = document.getElementById("name-label");
  const typeSelect = document.getElementById("type");
  const saveBtn = document.getElementById("save-btn");

  typeSelect.innerHTML = "";

  if (type === "supplier") {
    title.textContent = "سداد موردين";
    title.style.color = "#2b6cb0";
    nameLabel.textContent = "اسم المورد";
    saveBtn.style.background = "#2b6cb0";
    ["سداد نقدي", "تحويل بنكي"].forEach(opt => {
      const o = document.createElement("option");
      o.value = opt;
      o.textContent = opt;
      typeSelect.appendChild(o);
    });
  } else {
    title.textContent = "تحصيل من العملاء";
    title.style.color = "#2f855a";
    nameLabel.textContent = "اسم العميل";
    saveBtn.style.background = "#2f855a";
    ["تحصيل نقدي", "تحويل بنكي وارد"].forEach(opt => {
      const o = document.createElement("option");
      o.value = opt;
      o.textContent = opt;
      typeSelect.appendChild(o);
    });
  }

  // مسح الحقول
  document.getElementById("name").value = "";
  document.getElementById("amount").value = "";
  document.getElementById("bank").value = "";
  document.getElementById("date").value = "";
  document.getElementById("notes").value = "";
  document.getElementById("records-list").innerHTML = "";
  document.getElementById("message").innerHTML = "";
}

function backToMenu() {
  document.getElementById("form-section").classList.add("hidden");
  document.getElementById("main-menu").classList.remove("hidden");
}

function getData() {
  const raw = localStorage.getItem(storageKey[currentType]) || "{}";
  return JSON.parse(raw);
}

function saveData(data) {
  localStorage.setItem(storageKey[currentType], JSON.stringify(data));
}

function saveRecord() {
  const name = document.getElementById("name").value.trim();
  const amount = document.getElementById("amount").value.trim();
  const type = document.getElementById("type").value;
  const bank = document.getElementById("bank").value.trim() || "-";
  const date = document.getElementById("date").value.trim();
  const notes = document.getElementById("notes").value.trim() || "-";

  if (!name) {
    alert("يرجى إدخال الاسم");
    return;
  }
  if (!amount || isNaN(amount)) {
    alert("يرجى إدخال مبلغ صحيح");
    return;
  }
  if (!date) {
    alert("يرجى إدخال التاريخ بصيغة يوم/شهر/سنة");
    return;
  }

  const record = {
    date,
    amount: parseFloat(amount),
    currency: "جنيه مصري",
    type,
    name,
    bank,
    notes,
    timestamp: new Date().toLocaleString("ar-EG")
  };

  const data = getData();
  if (!data[name]) data[name] = [];
  data[name].push(record);
  saveData(data);

  document.getElementById("message").innerHTML = '<div class="success">تم حفظ العملية بنجاح</div>';

  // مسح الحقول ما عدا الاسم (اختياري)
  document.getElementById("amount").value = "";
  document.getElementById("bank").value = "";
  document.getElementById("date").value = "";
  document.getElementById("notes").value = "";

  setTimeout(() => {
    document.getElementById("message").innerHTML = "";
  }, 2500);
}

function showRecords() {
  const name = document.getElementById("name").value.trim();
  const listDiv = document.getElementById("records-list");
  listDiv.innerHTML = "";

  if (!name) {
    alert("اكتب الاسم أولاً ثم اضغط عرض");
    return;
  }

  const data = getData();
  const records = data[name] || [];

  if (records.length === 0) {
    listDiv.innerHTML = "<p style='text-align:center;color:#718096;'>لا توجد عمليات مسجلة لهذا الاسم</p>";
    return;
  }

  records.forEach((rec, index) => {
    const div = document.createElement("div");
    div.className = "record-item";
    div.innerHTML = `
      <strong>${rec.date}</strong> — ${rec.amount} جنيه<br>
      النوع: ${rec.type} | البنك: ${rec.bank}<br>
      ملاحظات: ${rec.notes}
      <button onclick="deleteRecord('${name}', ${index})">حذف</button>
      <div style="clear:both;"></div>
    `;
    listDiv.appendChild(div);
  });

  // زر تحميل إكسل
  const excelBtn = document.createElement("button");
  excelBtn.className = "btn-secondary";
  excelBtn.style.background = "#2b6cb0";
  excelBtn.textContent = "تحميل ملف إكسل لهذا الشخص";
  excelBtn.onclick = () => downloadExcel(name, records);
  listDiv.appendChild(excelBtn);
}

function deleteRecord(name, index) {
  if (!confirm("هل أنت متأكد من حذف هذه العملية؟")) return;

  const data = getData();
  data[name].splice(index, 1);
  if (data[name].length === 0) delete data[name];
  saveData(data);
  showRecords();
}

function downloadExcel(name, records) {
  const wsData = records.map(r => ({
    "التاريخ": r.date,
    "المبلغ": r.amount,
    "العملة": r.currency,
    "نوع العملية": r.type,
    "الاسم": r.name,
    "البنك": r.bank,
    "ملاحظات": r.notes,
    "وقت التسجيل": r.timestamp
  }));

  const ws = XLSX.utils.json_to_sheet(wsData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "العمليات");
  XLSX.writeFile(wb, `${name}.xlsx`);
}

// تسجيل Service Worker بسيط للـ PWA
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
