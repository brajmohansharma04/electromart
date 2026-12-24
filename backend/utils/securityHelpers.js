/**
 * Shared security and input sanitization helpers for ElectroMart backend.
 */

function safeString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function escapeRegex(str) {
  return typeof str === 'string'
    ? str.trim().replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&')
    : '';
}

function getPrimaryFrontendUrl() {
  const candidates = [process.env.FRONTEND_URL, process.env.ALLOWED_ORIGINS]
    .filter(Boolean)
    .flatMap((raw) => String(raw).split(','))
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (candidates.length > 0) {
    return candidates[0];
  }

  return process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000';
}

function devErrorDetail(err) {
  if (process.env.NODE_ENV === 'production') {
    return undefined;
  }
  return err && err.message ? err.message : undefined;
}

module.exports = {
  safeString,
  escapeRegex,
  getPrimaryFrontendUrl,
  devErrorDetail,
};
