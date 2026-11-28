/**
 * LemonOTW — Common Utility Functions (utils.js)
 * Reusable helper functions for formatting, validation, vector illustrations,
 * image processing, and modal dialogs.
 */

// DOM helper shorthand
const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);

// Currency formatting (e.g., 49 -> "₱49")
function php(amount) {
  return '₱' + Number(amount || 0).toLocaleString();
}

// HTML escape helper to prevent XSS
function esc(str) {
  return String(str || '').replace(/[&<>"']/g, match => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[match]));
}

// Star rating display (e.g., 4 -> "★★★★☆")
function stars(rating) {
  const r = Math.max(0, Math.min(5, Math.round(rating || 0)));
  return '★'.repeat(r) + '☆'.repeat(5 - r);
}

// Convert "3:15 PM", "Today · 3:15 PM", or "Tomorrow · 10:00 AM" to sortable minutes
// ("Tomorrow · ..." slots add +1440 minutes so they sort after Today's slots and are not flagged past due)
function parseTime(timeStr) {
  if (!timeStr) return 0;
  const raw = String(timeStr);
  const match = raw.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!match) return 0;
  const [h, m, period] = [parseInt(match[1], 10), parseInt(match[2], 10), match[3].toUpperCase()];
  const dayOffset = /^\s*tomorrow\b/i.test(raw) ? 1440 : 0;
  return dayOffset + (h % 12 + (period === 'PM' ? 12 : 0)) * 60 + m;
}

// Convert minutes from midnight to "3:15 PM"
function formatTime(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 || 12;
  return `${displayH}:${String(m).padStart(2, '0')} ${period}`;
}

// Convert "YYYY-MM-DD" to human readable date string e.g. "Oct 15, 2026" or "Oct 15"
function formatDateReadable(dateStr, includeYear = false) {
  if (!dateStr) return '';
  try {
    const parts = String(dateStr).trim().split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const d = new Date(year, month, day);
      if (isNaN(d.getTime())) return dateStr;
      const currentYear = new Date().getFullYear();
      const options = { month: 'short', day: 'numeric' };
      if (includeYear || year !== currentYear) {
        options.year = 'numeric';
      }
      return d.toLocaleDateString('en-US', options);
    }
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch (e) {
    return dateStr;
  }
}

// Asia/Manila fixed UTC+8 offset (no daylight saving)
const MANILA_TIMEZONE_OFFSET_MS = 8 * 60 * 60 * 1000;

// Current clock minutes since midnight in Asia/Manila (0–1439)
function getManilaClockMinutes(nowInput = Date.now()) {
  const currentMs = (nowInput instanceof Date)
    ? nowInput.getTime()
    : (typeof nowInput === 'number' ? nowInput : Date.now());
  const d = new Date(currentMs + MANILA_TIMEZONE_OFFSET_MS);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

function getManilaDateFromMs(nowInput = Date.now()) {
  const currentMs = (nowInput instanceof Date)
    ? nowInput.getTime()
    : (typeof nowInput === 'number' ? nowInput : Date.now());
  const d = new Date(currentMs + MANILA_TIMEZONE_OFFSET_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isManilaSunday(nowInput = Date.now()) {
  const currentMs = (nowInput instanceof Date)
    ? nowInput.getTime()
    : (typeof nowInput === 'number' ? nowInput : Date.now());
  const d = new Date(currentMs + MANILA_TIMEZONE_OFFSET_MS);
  return d.getUTCDay() === 0;
}

function normalizeStoreMode(mode) {
  if (typeof mode !== 'string') return 'closed';
  const clean = mode.trim().toLowerCase();
  return (clean === 'closed' || clean === 'open_today' || clean === 'open') ? clean : 'closed';
}

function computeStoreAvailability(
  mode = 'closed',
  openDate = '',
  nowInput = Date.now(),
  openHourOverride,
  closeHourOverride
) {
  const openHour = Number.isFinite(openHourOverride)
    ? openHourOverride
    : ((typeof STORE_OPEN_HOUR !== 'undefined') ? STORE_OPEN_HOUR : 10);
  const closeHour = Number.isFinite(closeHourOverride)
    ? closeHourOverride
    : ((typeof STORE_CLOSE_HOUR !== 'undefined') ? STORE_CLOSE_HOUR : 17);
  const hoursLabel = (typeof STORE_CONFIG !== 'undefined' && STORE_CONFIG.hours)
    ? STORE_CONFIG.hours
    : 'Mon–Sat · 10:00 AM – 5:00 PM (Closed Sundays)';

  const currentMs = (nowInput instanceof Date)
    ? nowInput.getTime()
    : (typeof nowInput === 'number' ? nowInput : Date.now());
  const normalizedMode = normalizeStoreMode(mode);
  const todayManila = getManilaDateFromMs(currentMs);
  const isSunday = isManilaSunday(currentMs);
  const rawOpenDate = typeof openDate === 'string' ? openDate.trim() : '';
  const [cleanOpenDate, rawForceUntil] = rawOpenDate.split('|');
  const forceUntilMs = rawForceUntil ? Number(rawForceUntil) : 0;
  const forceExpired = normalizedMode === 'open' && forceUntilMs > 0 && currentMs >= forceUntilMs;
  const openedToday = Boolean(cleanOpenDate && cleanOpenDate === todayManila && !forceExpired);
  const effectiveMode = (!openedToday || normalizedMode === 'closed')
    ? 'closed'
    : (isSunday && normalizedMode !== 'open' ? 'closed' : normalizedMode);

  const manilaMinutes = getManilaClockMinutes(currentMs);
  const openMinutes = openHour * 60;
  const closeMinutes = closeHour * 60;
  const withinHours = !isSunday && manilaMinutes >= openMinutes && manilaMinutes < closeMinutes;
  const manilaTimeLabel = formatManilaTime(currentMs);

  if (effectiveMode === 'open') {
    const forceRemainingMin = forceUntilMs > currentMs
      ? Math.max(1, Math.ceil((forceUntilMs - currentMs) / 60000))
      : 120;
    const forceRemLabel = forceRemainingMin >= 60
      ? `${Math.floor(forceRemainingMin / 60)}h ${forceRemainingMin % 60}m`
      : `${forceRemainingMin}m`;
    return {
      mode: effectiveMode,
      storedMode: normalizedMode,
      openedDate: cleanOpenDate,
      forceUntilMs,
      forceRemainingMin,
      forceRemLabel,
      todayManila,
      isSunday,
      isOpen: true,
      withinHours,
      reason: isSunday
        ? 'sunday_force_open'
        : (manilaMinutes < closeMinutes ? 'manual_open_overtime' : 'manual_open_after_hours'),
      manilaMinutes,
      manilaTimeLabel,
      openMinutes,
      closeMinutes,
      hoursLabel,
      statusLabel: isSunday
        ? `Force Open (Sunday · Auto-closes in ${forceRemLabel})`
        : `Force Open (Overtime · Auto-closes in ${forceRemLabel})`,
      bannerTitle: '',
      bannerDetail: ''
    };
  }

  if (forceExpired) {
    return {
      mode: 'closed',
      storedMode: normalizedMode,
      openedDate: cleanOpenDate,
      todayManila,
      isSunday,
      isOpen: false,
      withinHours: false,
      reason: 'force_open_expired',
      manilaMinutes,
      manilaTimeLabel,
      openMinutes,
      closeMinutes,
      hoursLabel,
      statusLabel: 'Auto-Closed (2-Hour Force Open Expired)',
      bannerTitle: 'Store Closed for Online Orders',
      bannerDetail: 'Our 2-hour overtime window has ended for the day. Regular hours are Mon–Sat, 10:00 AM – 5:00 PM PHT.'
    };
  }

  if (effectiveMode === 'open_today') {
    if (manilaMinutes < closeMinutes) {
      return {
        mode: effectiveMode,
        storedMode: normalizedMode,
        openedDate: cleanOpenDate,
        todayManila,
        isSunday,
        isOpen: true,
        withinHours,
        reason: 'manual_open_today',
        manilaMinutes,
        manilaTimeLabel,
        openMinutes,
        closeMinutes,
        hoursLabel,
        statusLabel: 'Open Today · Auto-closes 5:00 PM PHT',
        bannerTitle: '',
        bannerDetail: ''
      };
    }

    return {
      mode: effectiveMode,
      storedMode: normalizedMode,
      openedDate: cleanOpenDate,
      todayManila,
      isSunday,
      isOpen: false,
      withinHours: false,
      reason: 'auto_closed_5pm',
      manilaMinutes,
      manilaTimeLabel,
      openMinutes,
      closeMinutes,
      hoursLabel,
      statusLabel: 'Auto-Closed at 5:00 PM PHT',
      bannerTitle: 'Store Closed for the Day',
      bannerDetail: 'We closed automatically at 5:00 PM PHT. You can still browse our menu & promos — check back once the store opens (Mon–Sat, 10:00 AM – 5:00 PM PHT)!'
    };
  }

  if (isSunday) {
    return {
      mode: 'closed',
      storedMode: normalizedMode,
      openedDate: cleanOpenDate,
      todayManila,
      isSunday: true,
      isOpen: false,
      withinHours: false,
      reason: 'sunday_closed',
      manilaMinutes,
      manilaTimeLabel,
      openMinutes,
      closeMinutes,
      hoursLabel,
      statusLabel: 'Closed on Sundays · Force Open Available',
      bannerTitle: 'Closed on Sundays',
      bannerDetail: 'Country Lemons is closed on Sundays (regular hours: Monday to Saturday, 10:00 AM – 5:00 PM PHT). You can still browse our menu & promos!'
    };
  }

  const isAfterClosing = manilaMinutes >= closeMinutes;
  const isManualPause = openedToday && normalizedMode === 'closed';
  return {
    mode: 'closed',
    storedMode: normalizedMode,
    openedDate: cleanOpenDate,
    todayManila,
    isSunday: false,
    isOpen: false,
    withinHours,
    reason: isManualPause ? 'manual_closed' : 'awaiting_manual_open',
    manilaMinutes,
    manilaTimeLabel,
    openMinutes,
    closeMinutes,
    hoursLabel,
    statusLabel: isManualPause ? 'Store Closed (Manual Pause)' : 'Store Closed · Waiting for Manual Open',
    bannerTitle: isAfterClosing ? 'Store Closed for the Day' : 'Store Currently Closed',
    bannerDetail: isAfterClosing
      ? 'Online ordering is closed for today (auto-closes 5:00 PM PHT). You can still browse our menu & promos!'
      : 'The store has not opened for online ordering yet today. You can still browse our menu & promos — ordering opens once the physical store opens (Mon–Sat, 10:00 AM – 5:00 PM PHT).'
  };
}

// Format timestamp to "3:15 PM" in Asia/Manila timezone
function formatManilaTime(timestamp) {
  try {
    const formatter = new Intl.DateTimeFormat('en-PH', {
      timeZone: 'Asia/Manila',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
    return formatter.format(new Date(timestamp)).replace(/[\u202F\u00A0]/g, ' ');
  } catch (e) {
    const d = new Date(timestamp + MANILA_TIMEZONE_OFFSET_MS);
    const h = d.getUTCHours();
    const m = d.getUTCMinutes();
    const period = h >= 12 ? 'PM' : 'AM';
    const displayH = h % 12 || 12;
    return `${displayH}:${String(m).padStart(2, '0')} ${period}`;
  }
}

// Generate next pickup time slots (Mon–Sat 10:00 AM – 5:00 PM Manila Time, or overtime if allowed)
function generatePickupSlots(nowInput, options = {}) {
  const allowOvertime = Boolean(options && options.allowOvertime);
  const openHour = (typeof STORE_OPEN_HOUR !== 'undefined') ? STORE_OPEN_HOUR : 10;
  const closeHour = (typeof STORE_CLOSE_HOUR !== 'undefined') ? STORE_CLOSE_HOUR : 17;
  const leadMinutes = (typeof PICKUP_LEAD_MINUTES !== 'undefined') ? PICKUP_LEAD_MINUTES : 15;
  const slotInterval = (typeof SLOT_INTERVAL_MINUTES !== 'undefined') ? SLOT_INTERVAL_MINUTES : 15;
  const maxSlots = (typeof MAX_PICKUP_SLOTS !== 'undefined') ? MAX_PICKUP_SLOTS : 28;

  const currentMs = (nowInput instanceof Date)
    ? nowInput.getTime()
    : (typeof nowInput === 'number' ? nowInput : Date.now());

  // Current calendar date in Asia/Manila (UTC+8)
  const nowManila = new Date(currentMs + MANILA_TIMEZONE_OFFSET_MS);
  const manilaYear = nowManila.getUTCFullYear();
  const manilaMonth = nowManila.getUTCMonth();
  const manilaDay = nowManila.getUTCDate();
  const manilaDayOfWeek = nowManila.getUTCDay(); // 0 = Sunday, 6 = Saturday

  // UTC timestamps corresponding to Manila operating hours today & next open day
  const todayMidnightUtc = Date.UTC(manilaYear, manilaMonth, manilaDay, 0, 0, 0, 0) - MANILA_TIMEZONE_OFFSET_MS;
  const todayOpenMs = todayMidnightUtc + (openHour * 60 * 60 * 1000);
  const todayCloseMs = todayMidnightUtc + (closeHour * 60 * 60 * 1000);
  const todayOvertimeCloseMs = todayMidnightUtc + (23 * 60 * 60 * 1000);

  // If today is Saturday (6), next regular open day is Monday (+2 days); otherwise tomorrow (+1 day)
  const nextOpenDaysAhead = (manilaDayOfWeek === 6) ? 2 : 1;
  const nextOpenDayLabel = (nextOpenDaysAhead === 2) ? 'Monday' : 'Tomorrow';
  const nextOpenMidnightUtc = todayMidnightUtc + (nextOpenDaysAhead * 24 * 60 * 60 * 1000);
  const nextOpenMs = nextOpenMidnightUtc + (openHour * 60 * 60 * 1000);
  const nextCloseMs = nextOpenMidnightUtc + (closeHour * 60 * 60 * 1000);

  const intervalMs = slotInterval * 60 * 1000;
  const leadMs = leadMinutes * 60 * 1000;

  // Start at now + lead time, rounded up to the next slot interval
  let cursorMs = Math.ceil((currentMs + leadMs) / intervalMs) * intervalMs;
  let endMs = todayCloseMs;
  let activeDayLabel = 'Today';

  if (manilaDayOfWeek === 0 && !allowOvertime) {
    // Sunday is closed unless Force Open (allowOvertime) is active -> roll over to Monday (Tomorrow)
    cursorMs = nextOpenMs;
    endMs = nextCloseMs;
    activeDayLabel = nextOpenDayLabel;
  } else if (cursorMs >= todayCloseMs) {
    if (allowOvertime && cursorMs < todayOvertimeCloseMs) {
      endMs = todayOvertimeCloseMs;
    } else {
      cursorMs = nextOpenMs;
      endMs = nextCloseMs;
      activeDayLabel = nextOpenDayLabel;
    }
  } else if (cursorMs < todayOpenMs && !allowOvertime) {
    cursorMs = todayOpenMs;
  }

  const slots = [];
  for (let t = cursorMs; t < endMs && slots.length < maxSlots; t += intervalMs) {
    const slotManila = new Date(t + MANILA_TIMEZONE_OFFSET_MS);
    const isToday = (
      slotManila.getUTCFullYear() === manilaYear &&
      slotManila.getUTCMonth() === manilaMonth &&
      slotManila.getUTCDate() === manilaDay
    );
    const timeFormatted = formatManilaTime(t);
    slots.push({
      value: t,
      label: `${isToday ? 'Today' : activeDayLabel} · ${timeFormatted}`,
      timeOnly: timeFormatted
    });
  }

  // Failsafe guard: function must never return an empty list
  if (slots.length === 0) {
    for (let t = nextOpenMs; t < nextCloseMs && slots.length < maxSlots; t += intervalMs) {
      const timeFormatted = formatManilaTime(t);
      slots.push({
        value: t,
        label: `${nextOpenDayLabel} · ${timeFormatted}`,
        timeOnly: timeFormatted
      });
    }
  }

  return slots;
}

// Toast notification helper with optional interactive click actions & duration
function toast(message, opts = {}) {
  let container = $('#toasts');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toasts';
    container.setAttribute('aria-live', 'polite');
    document.body.appendChild(container);
  }
  const config = typeof opts === 'function' ? { onClick: opts } : (opts || {});
  const duration = Number(config.duration) || 2800;

  const toastElem = document.createElement('div');
  toastElem.className = 'toast' + (config.className ? ' ' + config.className : '');
  toastElem.textContent = message;

  if (typeof config.onClick === 'function') {
    toastElem.style.cursor = 'pointer';
    toastElem.addEventListener('click', e => {
      try {
        config.onClick(e);
      } catch (err) {
        console.error('Toast click error:', err);
      }
      toastElem.remove();
    });
  }

  container.appendChild(toastElem);
  setTimeout(() => {
    if (toastElem.parentNode) toastElem.remove();
  }, duration);
}

/* ==========================================================================
   WEB AUDIO API SOUND SERVICE (Phase 5: Retail POS Audio Chime)
   Zero external audio files, pure browser-synthesized A-Major POS chime
   ========================================================================== */
class SoundService {
  static _audioCtx = null;
  static _enabled = null;

  static getAudioContext() {
    if (!this._audioCtx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this._audioCtx = new AudioCtx();
      }
    }
    return this._audioCtx;
  }

  static isEnabled() {
    if (this._enabled === null) {
      if (typeof window !== 'undefined' && window.localStorage) {
        // Defaults to enabled (true) unless explicitly set to '0'
        this._enabled = localStorage.getItem('lemonotw_pos_sound') !== '0';
      } else {
        this._enabled = true;
      }
    }
    return this._enabled;
  }

  static setEnabled(bool) {
    this._enabled = Boolean(bool);
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem('lemonotw_pos_sound', this._enabled ? '1' : '0');
    }
  }

  static toggle() {
    const next = !this.isEnabled();
    this.setEnabled(next);
    if (next) {
      this.unlock();
    }
    return next;
  }

  static unlock() {
    try {
      const ctx = this.getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    } catch (e) {
      console.warn('SoundService: unable to resume AudioContext', e);
    }
  }

  /**
   * Play the incoming order alert chime if sound is enabled.
   */
  static playOrderChime() {
    if (!this.isEnabled()) return;
    this._synthesizeChime();
  }

  /**
   * Play test chime unconditionally (used for previewing audio).
   */
  static playTestChime() {
    this._synthesizeChime();
  }

  /**
   * Synthesize a two-tone A-Major retail POS store chime:
   * Tone 1 ("Ding"): E5 (659.25 Hz) + A5 (880 Hz harmonic overtone)
   * Tone 2 ("Dong"): C#5 (554.37 Hz) + A4 (440 Hz harmonic overtone), +0.16s delay
   * Uses exponential decays and soft attacks to produce a warm, metallic retail chime.
   */
  static _synthesizeChime() {
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;

      // Master output gain node
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.7, now);
      masterGain.connect(ctx.destination);

      const playTone = (freq1, freq2, startTime, duration, peakVol) => {
        // Fundamental Tone (Sine wave for pure chime body)
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(freq1, startTime);

        gain1.gain.setValueAtTime(0.0001, startTime);
        gain1.gain.linearRampToValueAtTime(peakVol, startTime + 0.015);
        gain1.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        osc1.connect(gain1);
        gain1.connect(masterGain);

        osc1.start(startTime);
        osc1.stop(startTime + duration + 0.05);

        // Harmonic Overtone (Triangle wave for bright bell resonance)
        if (freq2) {
          const osc2 = ctx.createOscillator();
          const gain2 = ctx.createGain();
          osc2.type = 'triangle';
          osc2.frequency.setValueAtTime(freq2, startTime);

          gain2.gain.setValueAtTime(0.0001, startTime);
          gain2.gain.linearRampToValueAtTime(peakVol * 0.35, startTime + 0.012);
          gain2.gain.exponentialRampToValueAtTime(0.0001, startTime + (duration * 0.65));

          osc2.connect(gain2);
          gain2.connect(masterGain);

          osc2.start(startTime);
          osc2.stop(startTime + (duration * 0.7));
        }
      };

      // Tone 1: High "Ding" (E5 659.25Hz + A5 880Hz overtone)
      playTone(659.25, 880.00, now, 0.45, 0.6);

      // Tone 2: Warm "Dong" (C#5 554.37Hz + A4 440Hz overtone)
      playTone(554.37, 440.00, now + 0.16, 0.85, 0.7);

    } catch (err) {
      console.warn('SoundService: error playing chime:', err);
    }
  }
}

if (typeof window !== 'undefined') {
  window.SoundService = SoundService;
}

// Global user-gesture audio unlocker for mobile and desktop autoplay policy
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  ['click', 'pointerdown', 'touchstart', 'keydown'].forEach(evt => {
    window.addEventListener(evt, () => SoundService.unlock(), { passive: true });
  });
}

// Confirmation modal dialog
function ask(message, onConfirm) {
  let modal = $('#modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    document.body.appendChild(modal);
  }
  modal.innerHTML = `
    <div class="card">
      <h2 style="color:var(--green-d)">Please Confirm</h2>
      <p class="mu" style="margin:12px 0 22px;line-height:1.6">${esc(message)}</p>
      <div style="display:flex;gap:10px;justify-content:flex-end">
        <button class="btn o" id="btn-modal-cancel">Cancel</button>
        <button class="btn" id="btn-modal-confirm">Confirm</button>
      </div>
    </div>
  `;
  modal.classList.add('on');
  const confirmBtn = $('#btn-modal-confirm');
  const cancelBtn = $('#btn-modal-cancel');
  if (confirmBtn) confirmBtn.focus();
  if (cancelBtn) cancelBtn.onclick = () => modal.classList.remove('on');
  if (confirmBtn) {
    confirmBtn.onclick = () => {
      modal.classList.remove('on');
      if (typeof onConfirm === 'function') onConfirm();
    };
  }
}

// Check if user prefers reduced motion
function isReducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* ==========================================================================
   INPUT VALIDATION HELPERS
   ========================================================================== */
function validateCustomerName(name) {
  if (!name || name.trim().length < 2) return 'Please enter your full name (at least 2 characters).';
  return null;
}

function validatePhoneNumber(phone) {
  const cleaned = (phone || '').replace(/[\s-]/g, '');
  if (!/^09\d{9}$/.test(cleaned)) {
    return 'Please enter a valid 11-digit mobile number starting with 09 (e.g., 09171234567).';
  }
  return null;
}

function validateGcashReference(ref) {
  const cleaned = (ref || '').replace(/\s/g, '');
  if (!/^\d{13}$/.test(cleaned)) {
    return 'Please enter the exact 13-digit GCash reference number from your receipt.';
  }
  if (/^(\d)\1+$/.test(cleaned) || new Set(cleaned.split('')).size < 4) {
    return 'Please enter the real 13-digit GCash reference number from your receipt (repeated digits are not valid).';
  }
  const asc = '01234567890123456789';
  const desc = '98765432109876543210';
  if (asc.includes(cleaned) || desc.includes(cleaned)) {
    return 'Please enter the real 13-digit GCash reference number from your receipt (sequential test numbers are not valid).';
  }
  if (/^(\d{2,3})\1{3,}\d*$/.test(cleaned)) {
    return 'Please enter a valid 13-digit GCash reference number from your receipt.';
  }
  return null;
}

function validateProductData(product) {
  const errors = {};
  if (!product.n || product.n.trim().length < 2) errors.name = 'Product name is required (min 2 chars).';
  if (typeof product.price !== 'number' || product.price <= 0) errors.price = 'Price must be greater than ₱0.';
  if (typeof product.stock !== 'number' || product.stock < 0) errors.stock = 'Stock quantity cannot be negative.';
  return errors;
}

/* ==========================================================================
   PRODUCT PHOTO HANDLING & COMPRESSION
   Validates image formats, enforces size limits, and compresses to base64
   so that localStorage quota is respected during frontend demo!
   ========================================================================== */
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB limit

function validateImageFile(file) {
  if (!file) return 'Please select an image file.';
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Invalid file format. Supported formats: JPG, PNG, or WebP.';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'File size exceeds 2 MB limit. Please select a smaller photo.';
  }
  return null;
}

/**
 * Resizes and compresses an image to fit within max dimensions,
 * returning a compact data URL suitable for temporary local storage demo.
 */
function compressImage(file, maxWidth = 1200, maxHeight = 800, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return reject(new Error('Unsupported image format. Please use JPG, PNG, or WebP.'));
    }

    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to compact JPEG or WebP
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Failed to load image.'));
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ==========================================================================
   ORIGINAL VECTOR ILLUSTRATION ENGINE
   Provides faithful SVG artwork for drinks and cakes when no custom photo is uploaded.
   ========================================================================== */
let illustrationCounter = 0;

const ART_DEFINITIONS = {
  1: { t: 'd', l: ['#FFFCE0', '#FFEC02'], x: 'leaf' },
  2: { t: 'd', l: ['#FFD878', '#EFA21A'], x: 'honey' },
  3: { t: 'd', l: ['#FFC8D2', '#FF8FA3'], x: 'berry' },
  4: { t: 'c', lay: [['#FFE27A', .3], ['#FFFDF0', .12], ['#FFE27A', .28], ['#FFFDF0', .1], ['#FFE27A', .2]], top: '#FFF0A8', x: 'lemon' },
  5: { t: 'c', lay: [['#FFF6E4', .18], ['#FFEBC4', .5], ['#B9824A', .32]], top: '#6677C4', x: 'berries' },
  6: { t: 'c', lay: [['#6B3A22', .26], ['#8A5233', .1], ['#6B3A22', .26], ['#8A5233', .1], ['#4A2514', .28]], top: '#3A1D10', x: 'choc' }
};

const THEME_COLORS = {
  1: ['#FFFDE0', '#FFEC02'],
  2: ['#FFEFC2', '#FFC857'],
  3: ['#FFE6EB', '#FFB8C6'],
  4: ['#FFFBD9', '#FFE98A'],
  5: ['#E8EEFF', '#C0CFF7'],
  6: ['#F5E3D3', '#D9AE8D']
};

function getProductTheme(product) {
  if (product && THEME_COLORS[product.id]) return THEME_COLORS[product.id];
  return (product && product.cat === 'Cake') ? THEME_COLORS[4] : THEME_COLORS[1];
}

function getProductBgVars(product) {
  const t = getProductTheme(product);
  return `--c1:${t[0]};--c2:${t[1]}`;
}

function lemonWheelSvg(cls = '') {
  return `
  <svg class="${cls}" viewBox="-34 -34 68 68" aria-hidden="true">
    <circle r="31" fill="#F4C20D"/><circle r="27" fill="#FFF7CC"/><circle r="23" fill="#FFE55C"/>
    <g stroke="#FFF7CC" stroke-width="2.4" stroke-linecap="round">
      <path d="M0-22V22M-22 0H22M-15.5-15.5L15.5 15.5M15.5-15.5L-15.5 15.5"/>
    </g><circle r="3.2" fill="#FFF7CC"/>
  </svg>`;
}

function renderDrinkSvg(k, cls = '') {
  const g = 'g_drink_' + (++illustrationCounter);
  const ex = k.x === 'leaf' ? `
    <g transform="translate(64 70) rotate(-28)">
      <path d="M0 0c14-18 36-14 40 0-14 14-36 14-40 0z" fill="#4CAF50"/>
      <path d="M4 0h32" stroke="#2E7D32" stroke-width="2"/>
    </g>`
    : k.x === 'honey' ? `
    <path d="M66 62l9-5 9 5v10l-9 5-9-5z" fill="#F7B733" stroke="#C98100" stroke-width="2"/>
    <path d="M76 62l9-5 9 5v10l-9 5-9-5z" fill="#FFCB55" stroke="#C98100" stroke-width="2"/>`
    : `
    <g transform="translate(66 74) rotate(-18)">
      <path d="M0-14c14 0 22 6 20 18-3 12-14 20-20 24-6-4-17-12-20-24-2-12 6-18 20-18z" fill="#F0415B"/>
      <g fill="#FFE3E8"><circle cx="-8" cy="-2" r="1.6"/><circle cx="6" cy="-4" r="1.6"/><circle cx="-2" cy="8" r="1.6"/><circle cx="8" cy="10" r="1.6"/></g>
      <path d="M-10-16q10-8 20 0-10-2-20 0z" fill="#3E9B4F"/>
    </g>`;

  return `
  <svg class="${cls}" viewBox="0 0 240 280" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.l[0]}"/><stop offset="1" stop-color="${k.l[1]}"/></linearGradient>
      <clipPath id="${g}c"><path d="M64 70h112l-13 178q-1 8-9 8H86q-8 0-9-8z"/></clipPath>
    </defs>
    <ellipse cx="120" cy="263" rx="68" ry="9" fill="rgba(60,40,0,.16)"/>
    <g transform="rotate(10 140 110)">
      <rect x="134" y="12" width="9" height="152" rx="4.5" fill="#fff"/>
      <path d="M134 40l9-4v8l-9 4zM134 66l9-4v8l-9 4zM134 92l9-4v8l-9 4z" fill="#FF6B6B"/>
    </g>
    <path d="M62 70h116l-14 180q-1 9-10 9H86q-9 0-10-9z" fill="rgba(255,255,255,.5)" stroke="rgba(255,255,255,.95)" stroke-width="3"/>
    <g clip-path="url(#${g}c)">
      <rect x="60" y="98" width="120" height="170" fill="url(#${g})"/>
      <ellipse cx="120" cy="98" rx="58" ry="6" fill="rgba(255,255,255,.45)"/>
      <rect x="82" y="110" width="40" height="40" rx="9" transform="rotate(-12 102 130)" fill="rgba(255,255,255,.5)" stroke="rgba(255,255,255,.9)" stroke-width="2"/>
      <rect x="124" y="126" width="34" height="34" rx="8" transform="rotate(14 141 143)" fill="rgba(255,255,255,.45)" stroke="rgba(255,255,255,.9)" stroke-width="2"/>
      <rect x="96" y="172" width="36" height="36" rx="8" transform="rotate(-6 114 190)" fill="rgba(255,255,255,.4)" stroke="rgba(255,255,255,.85)" stroke-width="2"/>
      <g fill="rgba(255,255,255,.7)"><circle cx="150" cy="200" r="4"/><circle cx="92" cy="226" r="3"/><circle cx="144" cy="232" r="2.5"/><circle cx="108" cy="150" r="2.5"/></g>
    </g>
    <path d="M73 82l8-2 8 164-8 2z" fill="rgba(255,255,255,.5)"/>
    <g transform="translate(178 76)">
      <circle r="31" fill="#F4C20D"/><circle r="27" fill="#FFF7CC"/><circle r="23" fill="#FFE55C"/>
      <g stroke="#FFF7CC" stroke-width="2.4" stroke-linecap="round">
        <path d="M0-22V22M-22 0H22M-15.5-15.5L15.5 15.5M15.5-15.5L-15.5 15.5"/>
      </g><circle r="3.2" fill="#FFF7CC"/>
    </g>${ex}
  </svg>`;
}

function renderCakeSvg(k, cls = '') {
  const g = 'g_cake_' + (++illustrationCounter);
  const X0 = 46, X1 = 170, Y0 = 150, Y1 = 226, DX = 34, DY = 32, H = Y1 - Y0;
  let y = Y0, fr = '', sd = '';
  k.lay.forEach(([c, f]) => {
    const h = H * f;
    fr += `<rect x="${X0}" y="${y}" width="${X1 - X0}" height="${h + .6}" fill="${c}"/>`;
    sd += `<path d="M${X1} ${y}L${X1 + DX} ${y - DY}V${y + h - DY + .6}L${X1} ${y + h + .6}z" fill="${c}"/>`;
    y += h;
  });
  const ex = k.x === 'lemon' ? `
    <g transform="translate(128 134)">
      <ellipse rx="32" ry="10" fill="#F4C20D"/><ellipse rx="28" ry="8" fill="#FFF3B0"/>
      <g stroke="#FFE04F" stroke-width="2.4" stroke-linecap="round"><path d="M-22 0H22M-14-5L14 5M14-5L-14 5"/></g>
    </g><path d="M150 122q12-14 28-10-8 14-28 10z" fill="#4CAF50"/>`
    : k.x === 'berries' ? [[104, 132, 9], [126, 126, 10], [148, 134, 9], [116, 142, 8], [140, 144, 8], [168, 128, 8]].map(([x, y, r]) => `
      <circle cx="${x}" cy="${y}" r="${r}" fill="#2B3A8F"/>
      <circle cx="${x - 3}" cy="${y - 3}" r="${r / 4}" fill="rgba(255,255,255,.55)"/>
      <circle cx="${x}" cy="${y + 1}" r="${r / 3.2}" fill="none" stroke="#1B2670" stroke-width="1.4"/>`).join('')
    : `
    <path d="M112 128l34-18 8 7-34 18z" fill="#5A2E19"/>
    <g fill="#F2C94C"><circle cx="150" cy="134" r="2"/><circle cx="96" cy="136" r="2"/><circle cx="172" cy="126" r="2"/></g>`;

  const drip = k.x === 'choc' ? `<path d="M46 150h124v10q-6 12-12 0q-4 18-12 0q-6 22-14 0q-8 14-14 0q-6 18-14 0q-8 10-14 0q-6 16-14 0v-10z" fill="#3A1D10"/>` : '';

  return `
  <svg class="${cls}" viewBox="10 76 230 180" aria-hidden="true" focusable="false">
    <defs>
      <clipPath id="${g}f"><rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${H}" rx="5"/></clipPath>
      <clipPath id="${g}s"><path d="M${X1} ${Y0}L${X1 + DX} ${Y0 - DY}V${Y1 - DY}L${X1} ${Y1}z"/></clipPath>
    </defs>
    <ellipse cx="125" cy="246" rx="104" ry="8" fill="rgba(60,40,0,.15)"/>
    <ellipse cx="125" cy="210" rx="108" ry="30" fill="#fff" stroke="#E9DFC0" stroke-width="2"/>
    <ellipse cx="125" cy="210" rx="86" ry="21" fill="#F7F1DD"/>
    <g clip-path="url(#${g}f)">${fr}</g>
    <g clip-path="url(#${g}s)">${sd}<path d="M${X1} ${Y0}L${X1 + DX} ${Y0 - DY}V${Y1 - DY}L${X1} ${Y1}z" fill="rgba(60,30,0,.16)"/></g>
    ${drip}
    <path d="M${X0} ${Y0}L80 118H${X1 + DX}L${X1} ${Y0}z" fill="${k.top}" stroke="${k.top}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M${X0 + 6} ${Y0 - 3}L84 121H${X1 + DX - 6}" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="2" stroke-linecap="round"/>
    ${ex}
  </svg>`;
}

function isSafeImageSrc(src) {
  if (!src || typeof src !== 'string') return false;
  if (src.includes('..')) return false;
  return (
    src.startsWith('/uploads/') ||
    src.startsWith('data:image/') ||
    /^assets\/img\/[a-zA-Z0-9._/-]+\.(jpg|jpeg|png|webp)$/i.test(src)
  );
}

/**
 * Returns HTML for product visual: either custom/studio photograph or vector illustration fallback.
 */
function renderProductArt(product, cls = '') {
  if (!product) return '';
  if (isSafeImageSrc(product.image)) {
    return `<img src="${esc(product.image)}" class="${cls ? esc(cls) + ' ' : ''}prod-photo-img" alt="${esc(product.n)}" loading="lazy">`;
  }
  const k = ART_DEFINITIONS[product.id] || (product.cat === 'Cake' ? ART_DEFINITIONS[4] : ART_DEFINITIONS[1]);
  return k.t === 'd' ? renderDrinkSvg(k, cls) : renderCakeSvg(k, cls);
}

/**
 * Promotion banners. A promotion banner shows, in this priority order:
 *  1) the banner the owner uploaded (promo.image),
 *  2) the artwork of the product chosen with "Use a product photo" (promo.imageProductId),
 *  3) the artwork of the first product in the promotion (promo.productIds),
 *  4) only the title on a colored background (if the promotion has no valid products).
 */
function getPromoArtProduct(promo) {
  if (!promo) return null;
  const ids = [promo.imageProductId].concat(Array.isArray(promo.productIds) ? promo.productIds : []);
  for (const id of ids) {
    if (!id) continue;
    const p = StorageService.getProductById(id);
    if (p) return p;
  }
  return null;
}

function promoBannerClass(promo, fallbackCls) {
  if (!promo) return '';
  if (promo.image) return '';
  if (getPromoArtProduct(promo)) return 'has-art';
  if (fallbackCls !== undefined) return fallbackCls;
  const pid = Number(promo.id) || 1;
  return pid % 3 === 1 ? 'bg-yellow' : (pid % 3 === 2 ? 'bg-pink' : 'bg-beige');
}

function renderPromoBannerContent(promo, opts = {}) {
  if (!promo) return '';
  const title = esc(promo.title || opts.titleFallback || 'Promotion Title');
  if (isSafeImageSrc(promo.image)) {
    return `<img src="${esc(promo.image)}" alt="${title}" class="${opts.imgClass || ''}" style="width:100%;height:100%;object-fit:cover;display:block">`;
  }
  const p = getPromoArtProduct(promo);
  if (p) {
    return `<div class="promo-art" style="${getProductBgVars(p)}"><span class="promo-art-title">${title}</span><span class="promo-art-pic">${renderProductArt(p)}</span></div>`;
  }
  return opts.textTag === 'h3' ? `<h3 class="adm-promo-banner-title">${title}</h3>` : `<span>${title}</span>`;
}
