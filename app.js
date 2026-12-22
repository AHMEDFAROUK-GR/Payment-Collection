// ========== التسجيل الصوتي ==========
let recognition = null;
let currentType = "supplier"; // supplier or customer

function startVoice() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert("المتصفح لا يدعم التسجيل الصوتي. استخدم Chrome على الموبايل أو الكمبيوتر.");
    return;
  }

  if (recognition) {
    recognition.stop();
    recognition = null;
    document.getElementById("voice-btn").textContent = "🎤 اضغط وتكلم (تسجيل صوتي)";
    document.getElementById("voice-status").textContent = "";
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "ar-EG";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  const status = document.getElementById("voice-status");
  const btn = document.getElementById("voice-btn");

  recognition.onstart = () => {
    btn.textContent = "⏹️ إيقاف التسجيل";
    status.textContent = "جاري الاستماع... تكلم الآن";
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    status.textContent = "تم التعرف: " + transcript;
    parseVoiceText(transcript);
  };

  recognition.onerror = (event) => {
    status.textContent = "خطأ في التسجيل: " + event.error;
    btn.textContent = "🎤 اضغط وتكلم (تسجيل صوتي)";
    recognition = null;
  };

  recognition.onend = () => {
    btn.textContent = "🎤 اضغط وتكلم (تسجيل صوتي)";
    recognition = null;
  };

  recognition.start();
}

function parseVoiceText(text) {
  text = text.replace(/،/g, " ").replace(/\s+/g, " ").trim();

  // استخراج المبلغ
  const amountMatch = text.match(/(\d[\d,]*)/);
  if (amountMatch) {
    const amount = amountMatch[1].replace(/,/g, "");
    document.getElementById("amount").value = amount;
  }

  // استخراج الاسم (بعد "لـ" أو "الى" أو قبل "اليوم")
  let name = "";
  const nameMatch1 = text.match(/(?:ل|الى|إلى|لـ)\s*([^\dاليومتحويلسداد]+?)(?:\s+اليوم|\s+تحويل|\s+سداد|$)/);
  const nameMatch2 = text.match(/مبلغ\s+\d+\s+(?:جنيه|جنية)?\s*([^\dاليوم]+?)(?:\s+اليوم|$)/);
  if (nameMatch1) name = nameMatch1[1].trim();
  else if (nameMatch2) name = nameMatch2[1].trim();

  if (name) {
    document.getElementById("name").value = name;
  }

  // نوع العملية
  const typeSelect = document.getElementById("type");
  if (text.includes("تحويل")) {
    typeSelect.value = currentType === "supplier" ? "تحويل بنكي" : "تحويل بنكي وارد";
  } else {
    typeSelect.value = currentType === "supplier" ? "سداد نقدي" : "تحصيل نقدي";
  }

  // البنك
  const bankMatch = text.match(/(?:بنك|تحويل)\s+([^\s]+(?:\s+[^\s]+)?)/);
  if (bankMatch && text.includes("تحويل")) {
    document.getElementById("bank").value = bankMatch[1].trim();
  }

  // التاريخ لو ذكر "اليوم"
  if (text.includes("اليوم")) {
    const today = new Date();
    const d = String(today.getDate()).padStart(2, "0");
    const m = String(today.getMonth() + 1).padStart(2, "0");
    const y = today.getFullYear();
    document.getElementById("date").value = `${d}/${m}/${y}`;
  }

  // الملاحظات = النص الأصلي
  document.getElementById("notes").value = text;

  document.getElementById("message").innerHTML = '<div class="success">تم ملء البيانات من التسجيل الصوتي. راجعها ثم اضغط حفظ</div>';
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
