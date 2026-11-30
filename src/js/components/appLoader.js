// File: src/js/components/appLoader.js
// Màn hình chờ toàn trang (splash loader) hiển thị khi đang tải dữ liệu từ Backend.
// Dùng cơ chế đếm tham chiếu (refcount) để nhiều nơi gọi show/hide mà không
// bị tắt loader sớm khi một luồng tải khác vẫn còn đang chạy.

let refCount = 0;
let safetyTimer = null;
let minVisibleTimer = null;
let hiddenAtLeastOnce = false;

const SAFETY_TIMEOUT_MS = 20000; // Chống kẹt loader vĩnh viễn nếu request treo
const MIN_VISIBLE_MS = 400; // Giảm cảm giác "chớp" loader khi tải rất nhanh

function getOverlay() {
  return document.getElementById("app-loader");
}

function getMessageEl() {
  return document.getElementById("app-loader-message");
}

function ensureOverlay() {
  if (getOverlay()) return getOverlay();

  const overlay = document.createElement("div");
  overlay.id = "app-loader";
  overlay.setAttribute("role", "status");
  overlay.setAttribute("aria-live", "polite");
  overlay.innerHTML = `
    <div class="app-loader-backdrop"></div>
    <div class="app-loader-box">
      <div class="app-loader-spinner" aria-hidden="true"></div>
      <p class="app-loader-title" id="app-loader-message">Đang tải dữ liệu...</p>
      <p class="app-loader-subtitle">Hệ thống giao thông thông minh Hà Nội</p>
    </div>
  `;
  document.body.appendChild(overlay);
  return overlay;
}

/**
 * Hiện màn hình chờ toàn trang.
 * @param {string} [message] - Nội dung hiển thị, ví dụ "Đang tải dữ liệu bản đồ..."
 */
export function showAppLoader(message) {
  refCount += 1;
  const overlay = ensureOverlay();
  if (message) {
    const msgEl = getMessageEl();
    if (msgEl) msgEl.textContent = message;
  }
  overlay.classList.add("is-visible");

  if (safetyTimer) clearTimeout(safetyTimer);
  safetyTimer = setTimeout(() => forceHideAppLoader(), SAFETY_TIMEOUT_MS);
}

/**
 * Tắt màn hình chờ (một lần gọi show tương ứng một lần hide).
 * Loader chỉ thật sự ẩn khi mọi luồng tải đã báo hoàn tất.
 */
export function hideAppLoader() {
  if (refCount > 0) refCount -= 1;
  if (refCount <= 0) hideOverlayNow();
}

/** Buộc tắt loader bất kể refcount (dùng cho fallback an toàn). */
export function forceHideAppLoader() {
  refCount = 0;
  hideOverlayNow();
}

function hideOverlayNow() {
  if (safetyTimer) {
    clearTimeout(safetyTimer);
    safetyTimer = null;
  }

  const overlay = getOverlay();
  if (!overlay) return;

  // Giữ loader hiển thị tối thiểu một nhịp để tránh chớp giật
  const doHide = () => {
    overlay.classList.remove("is-visible");
    hiddenAtLeastOnce = true;
  };

  if (hiddenAtLeastOnce) {
    doHide();
    return;
  }
  if (minVisibleTimer) clearTimeout(minVisibleTimer);
  minVisibleTimer = setTimeout(doHide, MIN_VISIBLE_MS);
}
