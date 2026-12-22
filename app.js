let currentType = "supplier"; // supplier or customer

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
