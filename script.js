// ============================================================================
// PART 1: หน้า 1 (medical.html) - โมเดลทำนายค่ารักษาพยาบาล (Linear Regression)
// ============================================================================
const MODEL_COEFS = {
  intercept: 505.849856549421,
  age: -61.40603534088556,
  bmi: 144.47589627694424,
  children: 689.3664397927406,
  age_sq: 4.037307134770089,
  obese: -1098.2747328844755,
  smoker_obese: 19417.709426622852,
  sex_male: -652.5241654930271,
  smoker_yes: 13360.24478337838,
  region_northwest: -559.0060679158415,
  region_southeast: -1141.0472618474676,
  region_southwest: -1538.1417348596497
};

const DEFAULT_MEDICAL_PBI_URL = "https://app.powerbi.com/reportEmbed?reportId=461e841a-8cce-4a37-a38e-43ce78126a49&autoAuth=true&ctid=0a43deb9-efb0-4f46-8594-71899230fda6";
const DEFAULT_CARDIO_PBI_URL = "https://app.powerbi.com/reportEmbed?reportId=58bc5472-9d1f-4346-a344-d38ee9bb3d35&autoAuth=true&ctid=0a43deb9-efb0-4f46-8594-71899230fda6";

function predictMedicalCharges({ age, sex, bmi, children, smoker, region }) {
  const age_sq = age * age;
  const obese = bmi >= 30 ? 1 : 0;
  const isSmoker = smoker === "yes" ? 1 : 0;
  const smoker_obese = isSmoker * obese;
  const sex_male = sex === "male" ? 1 : 0;

  const reg_nw = region === "northwest" ? 1 : 0;
  const reg_se = region === "southeast" ? 1 : 0;
  const reg_sw = region === "southwest" ? 1 : 0;

  const rawTotal =
    MODEL_COEFS.intercept +
    (MODEL_COEFS.age * age) +
    (MODEL_COEFS.age_sq * age_sq) +
    (MODEL_COEFS.bmi * bmi) +
    (MODEL_COEFS.obese * obese) +
    (MODEL_COEFS.children * children) +
    (MODEL_COEFS.smoker_yes * isSmoker) +
    (MODEL_COEFS.smoker_obese * smoker_obese) +
    (MODEL_COEFS.sex_male * sex_male) +
    (MODEL_COEFS.region_northwest * reg_nw) +
    (MODEL_COEFS.region_southeast * reg_se) +
    (MODEL_COEFS.region_southwest * reg_sw);

  return Math.max(0, rawTotal);
}

function formatCurrency(num, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
}

function initPredictorPage() {
  const form = document.getElementById("predictorForm");
  if (!form) return;

  const ageRange = document.getElementById("ageRange");
  const bmiInput = document.getElementById("bmiInput");
  const weightInput = document.getElementById("weightInput");
  const heightInput = document.getElementById("heightInput");
  const bmiHelperDetails = document.getElementById("bmiHelperDetails");
  const calcBmiBtn = document.getElementById("calcBmiBtn");
  const childrenSelect = document.getElementById("childrenSelect");
  const regionSelect = document.getElementById("regionSelect");
  const thbRateInput = document.getElementById("thbRate");
  const resetBtn = document.getElementById("resetBtn");

  function resetToEmptyState() {
    if (ageRange) ageRange.value = "";
    document.querySelectorAll('input[name="sex"]').forEach(el => { el.checked = false; });
    if (bmiInput) bmiInput.value = "";
    if (weightInput) weightInput.value = "";
    if (heightInput) heightInput.value = "";
    if (bmiHelperDetails) bmiHelperDetails.open = false;
    if (childrenSelect) childrenSelect.value = "";
    document.querySelectorAll('input[name="smoker"]').forEach(el => { el.checked = false; });
    if (regionSelect) regionSelect.value = "";
    // หมายเหตุ: คงค่า thbRateInput (อัตราแลกเปลี่ยน) ไว้คงเดิม ไม่รีเซ็ต
    updateUI();
  }

  function getValidatedInputs() {
    const rawAge = parseInt(ageRange?.value, 10);
    const sex = document.querySelector('input[name="sex"]:checked')?.value || "";
    const rawBmi = parseFloat(bmiInput?.value);
    const rawChildren = childrenSelect?.value;
    const smoker = document.querySelector('input[name="smoker"]:checked')?.value || "";
    const region = regionSelect?.value || "";
    const thbRate = parseFloat(thbRateInput?.value) || 34.5;

    const isComplete =
      !isNaN(rawAge) &&
      sex !== "" &&
      !isNaN(rawBmi) &&
      rawChildren !== "" &&
      smoker !== "" &&
      region !== "";

    return {
      isComplete,
      rawChildren,
      data: {
        age: Math.min(64, Math.max(18, rawAge)),
        sex,
        bmi: Math.min(53.5, Math.max(15.0, rawBmi)),
        children: parseInt(rawChildren, 10),
        smoker,
        region,
        thbRate
      }
    };
  }

  function updateUI() {
    const { isComplete, rawChildren, data } = getValidatedInputs();

    const childrenValEl = document.getElementById("childrenVal");
    if (childrenValEl) {
      childrenValEl.textContent = rawChildren !== "" ? rawChildren : "-";
    }

    const predUsdEl = document.getElementById("predUsd");
    const predThbEl = document.getElementById("predThb");
    const predMonthlyEl = document.getElementById("predMonthly");
    const predMonthlyThbEl = document.getElementById("predMonthlyThb");

    if (!isComplete) {
      if (predUsdEl) predUsdEl.textContent = "$0.00";
      if (predThbEl) predThbEl.textContent = "≈ ฿0.00 บาท / ปี";
      if (predMonthlyEl) predMonthlyEl.textContent = "$0.00";
      if (predMonthlyThbEl) predMonthlyThbEl.textContent = "฿0 / เดือน";
      return;
    }

    const totalCharges = predictMedicalCharges(data);
    const thbTotal = totalCharges * data.thbRate;

    if (predUsdEl) predUsdEl.textContent = formatCurrency(totalCharges, "USD");
    if (predThbEl) predThbEl.textContent = `≈ ฿${thbTotal.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} บาท / ปี`;
    if (predMonthlyEl) predMonthlyEl.textContent = formatCurrency(totalCharges / 12, "USD");
    if (predMonthlyThbEl) predMonthlyThbEl.textContent = `฿${(thbTotal / 12).toLocaleString("th-TH", { maximumFractionDigits: 0 })} / เดือน`;
  }

  form.addEventListener("input", updateUI);
  form.addEventListener("change", updateUI);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    updateUI();
  });

  if (bmiInput) {
    bmiInput.addEventListener("blur", () => {
      if (bmiInput.value === "") return;
      const raw = parseFloat(bmiInput.value);
      if (!isNaN(raw)) {
        bmiInput.value = Math.min(53.5, Math.max(15.0, raw)).toFixed(1);
        updateUI();
      }
    });
  }

  if (ageRange) {
    ageRange.addEventListener("blur", () => {
      if (ageRange.value === "") return;
      const raw = parseInt(ageRange.value, 10);
      if (!isNaN(raw)) {
        ageRange.value = Math.min(64, Math.max(18, raw));
        updateUI();
      }
    });
  }

  if (calcBmiBtn) {
    calcBmiBtn.addEventListener("click", () => {
      const w = parseFloat(weightInput?.value);
      const h = parseFloat(heightInput?.value) / 100;
      if (w > 0 && h > 0) {
        const calcBmi = Math.min(53.5, Math.max(15.0, w / (h * h)));
        bmiInput.value = calcBmi.toFixed(1);
        updateUI();
      } else {
        alert("กรุณากรอกน้ำหนักและส่วนสูงให้ถูกต้อง");
      }
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", resetToEmptyState);
  }

  // เริ่มต้นหน้าเว็บโดยให้ทุกช่องยังไม่ถูกเลือก แต่คงค่าอัตราแลกเปลี่ยนไว้
  resetToEmptyState();
}

// ============================================================================
// ตัวช่วยเชื่อมต่อ Power BI Embed (ใช้ร่วมกันทั้งหน้าแดชบอร์ดค่ารักษาและ Cardio)
// ============================================================================
function setupPowerBIEmbed({ inputId, loadBtnId, frameId, placeholderId, defaultUrl = "" }) {
  const loadBtn = document.getElementById(loadBtnId);
  if (!loadBtn) return;

  const urlInput = document.getElementById(inputId);
  const frame = document.getElementById(frameId);
  const placeholder = document.getElementById(placeholderId);

  function isValidEmbedUrl(url) {
    return url && (
      url.startsWith("https://app.powerbi.com/reportEmbed") ||
      url.startsWith("https://app.powerbi.com/view")
    );
  }

  function renderPowerBI(url) {
    if (isValidEmbedUrl(url)) {
      if (frame) {
        frame.src = url;
        frame.style.display = "block";
      }
      if (placeholder) placeholder.style.display = "none";
      if (urlInput) urlInput.value = url;
    }
  }

  if (defaultUrl) renderPowerBI(defaultUrl);

  loadBtn.addEventListener("click", () => {
    const url = urlInput.value.trim();
    if (isValidEmbedUrl(url)) {
      renderPowerBI(url);
    } else {
      alert("กรุณาวางลิงก์ Embed URL ที่ขึ้นต้นด้วย https://app.powerbi.com/reportEmbed หรือ https://app.powerbi.com/view");
    }
  });
}

// ============================================================================
// PART 2 & 3: หน้า Dashboard (dashboard.html & cardio-dashboard.html)
// ============================================================================
function initMedicalDashboardPage() {
  setupPowerBIEmbed({
    inputId: "pbiUrlInput",
    loadBtnId: "loadPbiBtn",
    frameId: "pbiFrame",
    placeholderId: "pbiPlaceholder",
    defaultUrl: DEFAULT_MEDICAL_PBI_URL
  });
}

function initCardioDashboardPage() {
  setupPowerBIEmbed({
    inputId: "cardioPbiUrlInput",
    loadBtnId: "cardioLoadPbiBtn",
    frameId: "cardioPbiFrame",
    placeholderId: "cardioPbiPlaceholder",
    defaultUrl: DEFAULT_CARDIO_PBI_URL
  });
}

// ============================================================================
// PART 4: ระบบนำทาง (Navigation / Active Menu) และเริ่มต้นทำงานทั้ง 3 หน้า
// ============================================================================
function initNavigation() {
  const currentPath = window.location.pathname.split("/").pop() || "medical.html";
  document.querySelectorAll(".nav-link").forEach(link => {
    const href = link.getAttribute("href");
    link.classList.toggle("active", href === currentPath);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initPredictorPage();
  initMedicalDashboardPage();
  initCardioDashboardPage();
});