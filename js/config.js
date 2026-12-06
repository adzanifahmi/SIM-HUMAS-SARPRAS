/**
 * ============================================================================
 * KONFIGURASI FRONTEND (R11: Bersih — Hanya GAS_API_URL & Mode Demo)
 * ============================================================================
 * Setelah deploy backend/Kode.gs sebagai Web App di Google Apps Script:
 * 1. Tempelkan URL Web App (/exec) pada GAS_API_URL di bawah ini.
 * 2. Ubah USE_MOCK menjadi false agar frontend terhubung ke Google Sheets asli.
 */
window.CONFIG = {
  GAS_API_URL: 'https://script.google.com/macros/s/AKfycbwuyVFtv4gPFGp7hr5oK_znN1hPoza78TwN84KcSR9T0SVT0vfhmpuMo9C6Uj4bX0-ERw/exec',
  USE_MOCK: true,
  FALLBACK_MOCK: false,
  APP_VERSION: '2.0.0-turbo2'
};
