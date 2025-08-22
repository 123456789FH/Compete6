
document.addEventListener("DOMContentLoaded", () => {
  // Progress bars on index
  document.querySelectorAll("[data-progress-bar]").forEach(bar => {
    const total = parseFloat(bar.getAttribute("data-total") || "100") || 100;
    const done = parseFloat(bar.getAttribute("data-done") || "0") || 0;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    bar.style.width = pct + "%";
    const label = bar.querySelector("[data-progress-percent]");
    if (label) label.textContent = pct + "%";
    const doneEl = document.querySelector("[data-progress-done]");
    if (doneEl) doneEl.textContent = String(done);
  });

  // Manual analytics calculation
  const calcBtn = document.getElementById("btn-calc");
  if (calcBtn) {
    calcBtn.addEventListener("click", () => {
      const adv = +document.getElementById("lvl-advanced").value || 0;
      const inter = +document.getElementById("lvl-intermediate").value || 0;
      const near = +document.getElementById("lvl-near").value || 0;
      const low = +document.getElementById("lvl-low").value || 0;
      updateAnalytics({adv, inter, near, low});
    });
  }

  // CSV upload (optional)
  const csvInput = document.getElementById("csv-file");
  if (csvInput) {
    csvInput.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const text = await file.text();
      const rows = text.split(/\r?\n/).map(r => r.trim()).filter(Boolean);
      if (rows.length < 2) return;
      const header = rows[0].split(",").map(h => h.trim().toLowerCase());
      const lvlIdx = header.findIndex(h => ["level","المستوى"].includes(h));
      if (lvlIdx === -1) {
        alert("الملف يجب أن يحتوي عمود level أو المستوى");
        return;
      }
      const vals = rows.slice(1).map(r => r.split(",")[lvlIdx]?.trim().toLowerCase());
      let adv=0, inter=0, near=0, low=0;
      for (const v of vals) {
        if (!v) continue;
        if (["advanced","متقدم","متقدّم"].includes(v)) adv++;
        else if (["intermediate","متوسط","متوسّط"].includes(v)) inter++;
        else if (["near","مقترب","مقترب من الإتقان","moktareb"].includes(v)) near++;
        else low++;
      }
      updateAnalytics({adv, inter, near, low});
    });
  }

  function updateAnalytics({adv, inter, near, low}) {
    const total = Math.max(adv + inter + near + low, 0);
    const toPct = (n) => total ? Math.round((n / total) * 100) : 0;
    const advPct = toPct(adv);
    const interPct = toPct(inter);
    const nearPct = toPct(near);
    const lowPct = toPct(low);

    setText("stat-advanced", advPct + "%");
    setText("stat-intermediate", interPct + "%");
    setText("stat-near", nearPct + "%");
    setText("stat-low", lowPct + "%");

    // Target towards 40% mastery: assume mastery = advanced + near
    const mastery = adv + near;
    const masteryPct = toPct(mastery);
    _lastMasteryPct = masteryPct;
    const bar = document.getElementById("progress-target");
    const lab = document.getElementById("progress-target-label");
    if (bar) bar.style.width = masteryPct + "%";
    if (lab) lab.textContent = masteryPct + "%";
  }

  function setText(id, txt) {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  }

  // Register
  const regForm = document.getElementById("register-form");
  if (regForm) {
    regForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("reg-name").value.trim();
      const email = document.getElementById("reg-email").value.trim().toLowerCase();
      const school = document.getElementById("reg-school").value.trim();
      const pass = document.getElementById("reg-pass").value;
      const pass2 = document.getElementById("reg-pass2").value;
      if (pass !== pass2) {
        Swal.fire("تنبيه", "كلمتا المرور غير متطابقتين", "warning");
        return;
      }
      const accounts = JSON.parse(localStorage.getItem("teacher_accounts") || "[]");
      if (accounts.some(a => a.email === email)) {
        Swal.fire("تنبيه", "البريد مسجّل سابقًا", "info");
        return;
      }
      accounts.push({ name, email, school, pass });
      localStorage.setItem("teacher_accounts", JSON.stringify(accounts));
      Swal.fire("تم", "تم إنشاء الحساب بنجاح", "success").then(() => {
        window.location.href = "./coordinator-login.html";
      });
    });
  }

  // Login
  const loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = document.getElementById("login-email").value.trim().toLowerCase();
      const pass = document.getElementById("login-pass").value;
      const accounts = JSON.parse(localStorage.getItem("teacher_accounts") || "[]");
      const ok = accounts.find(a => a.email === email && a.pass === pass);
      if (!ok) {
        Swal.fire("خطأ", "بيانات الدخول غير صحيحة", "error");
        return;
      }
      localStorage.setItem("teacher_session", JSON.stringify({ email }));
      Swal.fire("مرحبًا", "تم تسجيل الدخول بنجاح", "success").then(() => {
        window.location.href = "./resources.html";
      });
    });
  }

  // Achievements (local storage CRUD)
  const addClassBtn = document.getElementById("add-class");
  const addStudentBtn = document.getElementById("add-student");
  const classesList = document.getElementById("classes-list");
  const studentsList = document.getElementById("students-list");
  const top10List = document.getElementById("top10");

  function loadData() {
    const classes = JSON.parse(localStorage.getItem("ach6_classes") || "[]");
    const students = JSON.parse(localStorage.getItem("ach6_students") || "[]");
    return { classes, students };
  }
  function saveData({classes, students}) {
    if (classes) localStorage.setItem("ach6_classes", JSON.stringify(classes));
    if (students) localStorage.setItem("ach6_students", JSON.stringify(students));
  }
  function render() {
    const { classes, students } = loadData();
    if (classesList) {
      classesList.innerHTML = "";
      classes.forEach((c, idx) => {
        const li = document.createElement("li");
        li.className = "list-group-item d-flex justify-content-between align-items-center";
        li.innerHTML = `<span>${c}</span>
          <button class="btn btn-sm btn-outline-primary" data-del="${idx}"><i class="fas fa-trash"></i></button>`;
        li.querySelector("[data-del]").addEventListener("click", () => {
          classes.splice(idx,1); saveData({classes}); render();
        });
        classesList.appendChild(li);
      });
    }
    if (studentsList) {
      studentsList.innerHTML = "";
      students.forEach((s, idx) => {
        const li = document.createElement("li");
        li.className = "list-group-item d-flex justify-content-between align-items-center";
        li.innerHTML = `<span>${s.name} — <small>${s.cls}</small></span>
          <span class="badge bg-secondary">${s.points}</span>`;
        studentsList.appendChild(li);
      });
    }
    if (top10List) {
      top10List.innerHTML = "";
      [...students].sort((a,b)=>b.points-a.points).slice(0,10).forEach((s) => {
        const li = document.createElement("li");
        li.textContent = `${s.name} — ${s.points} نقطة`;
        top10List.appendChild(li);
      });
    }
  }
  if (addClassBtn) {
    addClassBtn.addEventListener("click", () => {
      const inp = document.getElementById("class-name");
      const name = (inp.value || "").trim();
      if (!name) return;
      const { classes } = loadData();
      classes.push(name);
      saveData({classes});
      inp.value = "";
      render();
    });
  }
  if (addStudentBtn) {
    addStudentBtn.addEventListener("click", () => {
      const name = (document.getElementById("student-name").value || "").trim();
      const cls = (document.getElementById("student-class").value || "").trim();
      const points = +(document.getElementById("student-points").value || "0");
      if (!name || !cls) return;
      const { students } = loadData();
      students.push({ name, cls, points: isFinite(points) ? points : 0 });
      saveData({students});
      document.getElementById("student-name").value = "";
      document.getElementById("student-class").value = "";
      document.getElementById("student-points").value = "0";
      render();
    });
  }
  if (classesList || studentsList || top10List) render();
});


  // ===== Improvement save/load helpers =====
  function setLS(key, val){ localStorage.setItem(key, JSON.stringify(val)); }
  function getLS(key, def=null){
    try { const v = JSON.parse(localStorage.getItem(key)); return (v===null||v===undefined)?def:v; } catch{ return def; }
  }

  // Expose last mastery percentage from updateAnalytics
  let _lastMasteryPct = 0;
  const baselineKey = "ach6_mastery_baseline_pct";
  const currentKey = "ach6_mastery_current_pct";

  function updateReadoutsOnAnalytics() {
    const b = getLS(baselineKey);
    const c = getLS(currentKey);
    const outB = document.getElementById("readout-baseline");
    const outC = document.getElementById("readout-current");
    const outI = document.getElementById("readout-improve");
    if (outB) outB.textContent = (typeof b === "number") ? (b.toFixed(0) + "%") : "—";
    if (outC) outC.textContent = (typeof c === "number") ? (c.toFixed(0) + "%") : "—";
    if (outI) {
      if (typeof b === "number" && typeof c === "number") outI.textContent = ((c - b).toFixed(0)) + "%";
      else outI.textContent = "—";
    }
  }

  // Enhance analytics page buttons if present
  const btnBaseline = document.getElementById("save-baseline");
  if (btnBaseline) {
    updateReadoutsOnAnalytics();
    btnBaseline.addEventListener("click", () => {
      const pct = +_lastMasteryPct || 0;
      setLS(baselineKey, pct);
      Swal.fire("تم الحفظ", `خُزِّنت نقطة الأساس: ${pct.toFixed(0)}%`, "success");
      updateReadoutsOnAnalytics();
    });
  }
  const btnCurrent = document.getElementById("save-current");
  if (btnCurrent) {
    updateReadoutsOnAnalytics();
    btnCurrent.addEventListener("click", () => {
      const pct = +_lastMasteryPct || 0;
      setLS(currentKey, pct);
      const b = getLS(baselineKey);
      const delta = (typeof b === "number") ? (pct - b).toFixed(0) : "—";
      Swal.fire("تم الحفظ", `حُفظت النتيجة الحالية: ${pct.toFixed(0)}% (تحسّن: ${delta}%)`, "success");
      updateReadoutsOnAnalytics();
    });
  }

  // ===== On achievements page: color awards based on improvement =====
  function updateAwardsFromLS(){
    const b = getLS(baselineKey);
    const c = getLS(currentKey);
    const sumB = document.getElementById("sum-baseline");
    const sumC = document.getElementById("sum-current");
    const sumI = document.getElementById("sum-improve");
    const sumBadge = document.getElementById("sum-badge");

    let delta = null;
    if (typeof b === "number" && typeof c === "number") {
      delta = c - b;
      if (sumB) sumB.textContent = b.toFixed(0) + "%";
      if (sumC) sumC.textContent = c.toFixed(0) + "%";
      if (sumI) sumI.textContent = delta.toFixed(0) + "%";
      if (sumBadge) { sumBadge.textContent = "جارٍ التقييم"; sumBadge.style.background = "#fee2e2"; sumBadge.style.color="#991b1b"; }
    } else {
      if (sumBadge) { sumBadge.textContent = "بانتظار حفظ الأساس والحالية من صفحة التحليل"; }
      return;
    }

    document.querySelectorAll(".award-card[data-threshold]").forEach(card => {
      const th = +card.getAttribute("data-threshold") || 0;
      const achieved = delta >= th;
      card.classList.toggle("achieved", achieved);

      // add achieved chip if not exists
      if (achieved && !card.querySelector(".achieved-chip")){
        const chip = document.createElement("div");
        chip.className = "achieved-chip";
        chip.textContent = "محقّق ✅";
        card.querySelector(".card-body").appendChild(chip);
      }
    });

    if (sumBadge){
      let label = "لم يتحقق وسام بعد";
      if (delta >= 20) label = "🎉 تحقّق وسام 20%";
      else if (delta >= 10) label = "👏 تحقّق وسام 10%";
      else if (delta >= 5) label = "✅ تحقّق وسام 5%";
      sumBadge.textContent = label;
      sumBadge.style.background = "#dcfce7";
      sumBadge.style.color = "#065f46";
    }
  }
  // Call on every page load (harmless on other pages)
  updateAwardsFromLS();

