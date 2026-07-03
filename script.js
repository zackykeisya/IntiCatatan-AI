/* ==========================================================
   IntiCatatan.ai — Vanilla JS Logic (Serverless)
   ========================================================== */

const STORAGE_KEY = 'inticatatan_api_key';

// ---------- Elemen DOM ----------
const authScreen = document.getElementById('authScreen');
const dashboardScreen = document.getElementById('dashboardScreen');
const apiKeyInput = document.getElementById('apiKeyInput');
const saveKeyBtn = document.getElementById('saveKeyBtn');
const authError = document.getElementById('authError');
const logoutBtn = document.getElementById('logoutBtn');

const rawInput = document.getElementById('rawInput');
const charCount = document.getElementById('charCount');
const clearInputBtn = document.getElementById('clearInputBtn');
const formatOptions = document.getElementById('formatOptions');
const processBtn = document.getElementById('processBtn');

const loadingArea = document.getElementById('loadingArea');
const errorArea = document.getElementById('errorArea');
const resultArea = document.getElementById('resultArea');
const resultOutput = document.getElementById('resultOutput');
const resultLabel = document.getElementById('resultLabel');
const copyBtn = document.getElementById('copyBtn');
const newNoteBtn = document.getElementById('newNoteBtn');

let selectedFormat = 'Poin Kesimpulan (Summary)';

// ==========================================================
// AUTH: Cek API Key
// ==========================================================
function checkApiKey() {
  const savedKey = localStorage.getItem(STORAGE_KEY);
  if (savedKey) {
    authScreen.classList.add('hidden');
    dashboardScreen.classList.remove('hidden');
  } else {
    authScreen.classList.remove('hidden');
    dashboardScreen.classList.add('hidden');
  }
}

window.onload = checkApiKey;

// ---------- Simpan Kunci (Masuk) ----------
saveKeyBtn.addEventListener('click', () => {
  const key = apiKeyInput.value.trim();
  if (!key) {
    authError.textContent = 'Kunci API tidak boleh kosong.';
    authError.classList.remove('hidden');
    return;
  }
  localStorage.setItem(STORAGE_KEY, key);
  authError.classList.add('hidden');
  apiKeyInput.value = '';
  checkApiKey();
});

apiKeyInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') saveKeyBtn.click();
});

// ---------- Hapus Kunci (Keluar / Ganti Key) ----------
logoutBtn.addEventListener('click', () => {
  const confirmLogout = confirm('Hapus kunci API tersimpan dan keluar?');
  if (confirmLogout) {
    localStorage.removeItem(STORAGE_KEY);
    checkApiKey();
  }
});

// ==========================================================
// INPUT: Hitung karakter & bersihkan
// ==========================================================
rawInput.addEventListener('input', () => {
  const len = rawInput.value.length;
  charCount.textContent = `${len} karakter`;
});

clearInputBtn.addEventListener('click', () => {
  rawInput.value = '';
  charCount.textContent = '0 karakter';
  rawInput.focus();
});

// ==========================================================
// PILIHAN FORMAT OUTPUT (pill state aktif)
// ==========================================================
formatOptions.addEventListener('click', (e) => {
  const btn = e.target.closest('.format-pill');
  if (!btn) return;

  document.querySelectorAll('.format-pill').forEach((pill) => {
    pill.classList.remove('active-format');
  });
  btn.classList.add('active-format');
  selectedFormat = btn.dataset.format;
});

// ==========================================================
// PROSES: Panggil Gemini API
// ==========================================================
processBtn.addEventListener('click', async () => {
  const teksUser = rawInput.value.trim();

  if (!teksUser) {
    showError('Tuliskan dulu pikiranmu sebelum dirapikan ya.');
    return;
  }

  const apiKey = localStorage.getItem(STORAGE_KEY);
  if (!apiKey) {
    checkApiKey();
    return;
  }

  hideError();
  resultArea.classList.add('hidden');
  loadingArea.classList.remove('hidden');
  processBtn.disabled = true;
  processBtn.classList.add('opacity-60', 'cursor-not-allowed');

  const promptText =
    "SISTEM INSTRUKSI: Kamu adalah asisten eksekutif tingkat tinggi yang sangat cerdas dalam menangkap esensi dari pemikiran manusia yang berantakan. " +
    "Terima teks brain dump atau hasil voice note pengguna yang penuh typo, pengulangan kata, dan kata jeda (seperti 'anu', 'eee'). " +
    "Saring dan susun kembali menjadi dokumen yang rapi, berbobot, dan mudah dibaca sesuai format output: [" + selectedFormat + "]. " +
    "Gunakan bahasa Indonesia yang lugas dan terstruktur dengan penomoran/bullet point yang indah. \n\nTEKS USER:\n" + teksUser;

  const requestBody = {
    contents: [
      {
        parts: [
          { text: promptText }
        ]
      }
    ]
  };

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      const message = data?.error?.message || 'Terjadi kesalahan saat menghubungi API Gemini.';
      throw new Error(message);
    }

    const resultText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!resultText) {
      throw new Error('AI tidak mengembalikan hasil. Coba lagi dengan teks yang berbeda.');
    }

    showResult(resultText, selectedFormat);
  } catch (err) {
    showError(err.message || 'Terjadi kesalahan tak terduga. Periksa kunci API atau koneksi kamu.');
  } finally {
    loadingArea.classList.add('hidden');
    processBtn.disabled = false;
    processBtn.classList.remove('opacity-60', 'cursor-not-allowed');
  }
});

// ==========================================================
// TAMPILKAN HASIL
// ==========================================================
function showResult(text, format) {
  resultLabel.textContent = format;
  resultOutput.textContent = text.trim();
  resultArea.classList.remove('hidden');

  // Re-trigger animasi jatuh
  const card = resultArea.querySelector('.result-fall');
  card.classList.remove('result-fall');
  void card.offsetWidth;
  card.classList.add('result-fall');

  resultArea.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ==========================================================
// ERROR HANDLING
// ==========================================================
function showError(message) {
  errorArea.textContent = message;
  errorArea.classList.remove('hidden');
}

function hideError() {
  errorArea.classList.add('hidden');
  errorArea.textContent = '';
}

// ==========================================================
// SALIN TEKS
// ==========================================================
copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(resultOutput.textContent);
    const originalText = copyBtn.textContent;
    copyBtn.textContent = 'Berhasil Disalin ✨';
    copyBtn.classList.add('copy-success');
    setTimeout(() => {
      copyBtn.textContent = originalText;
      copyBtn.classList.remove('copy-success');
    }, 1800);
  } catch (err) {
    copyBtn.textContent = 'Gagal menyalin';
    setTimeout(() => {
      copyBtn.textContent = 'Salin Teks';
    }, 1800);
  }
});

// ==========================================================
// CATATAN BARU
// ==========================================================
newNoteBtn.addEventListener('click', () => {
  rawInput.value = '';
  charCount.textContent = '0 karakter';
  resultArea.classList.add('hidden');
  hideError();
  rawInput.focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});