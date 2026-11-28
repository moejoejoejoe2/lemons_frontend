/**
 * LemonOTW — Admin Interface Controller (admin.js)
 * Fully responsive, production-ready owner administration web application.
 * Supports mobile, tablet, and desktop views with real page scrolling,
 * product management with photo uploads, inventory tracking, order prep,
 * and sales analytics.
 */

// Admin State
const AdminState = {
  view: 'dash', // dash, ord, prep, sched, prod, inv, sales, promo, fb, menu
  searchQuery: '',
  orderFilter: 'All',
  prepFilter: 'Active',
  invFilter: 'low', // 'low', 'all', 'healthy'
  reviewFilter: 0,
  salesPeriod: 'Daily',
  showSearchBar: false,
  editingProductId: null,
  pendingProductImage: null,
  prodFilter: 'All', // 'All', 'Lemonade', 'Cake', 'Low stock', 'Out of stock', 'Hidden'
  prodSort: 'name-asc', // 'name-asc', 'price-asc', 'price-desc', 'stock-asc', 'best-selling'
  prodViewMode: 'cards', // 'cards' or 'list'
  prodSearchQuery: '',
  prodCardMenuOpenId: null,
  prodExpandedRowId: null, // Track currently expanded row in mobile List view
  productModalData: null,
  productModalOpenerBtn: null,
  loginError: '',
  demoToolsOpen: false,
  moreSheetOpen: false,
  promoViewTab: 'promos', // 'promos' or 'all-products'
  promoFilter: 'All', // 'All', 'Active', 'Scheduled', 'Ended', 'Draft'
  promoAllProdsFilter: 'All', // 'All', 'Promoted', 'Not promoted', 'Lemonade', 'Cake'
  promoAllProdsSearch: '',
  promoSelectedProdIds: [],
  editingPromoId: null, // null = closed, 'new' = new promo, number = editing promo id
  promoModalData: null,
  promoSearchQuery: '',
  promoCategoryFilter: 'All',
  promoCardMenuOpenId: null,
  receiptModalOrderId: null,
  cancelModalOrderId: null,
  cancelReasonPreset: 'GCash payment not received in store account',
  cancelReasonCustom: '',
  newOrderHighlightId: null,
  _highlightTimeout: null,
  showForgotModal: false,
  showChangePasswordModal: false,
  changePasswordError: ''
};

// Top navigation item: Home
const ADMIN_HOME_ITEM = {
  key: 'dash',
  label: 'Home',
  icon: '<path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>'
};

// Icons for the mobile "More" sheet (Material-style, solid)
const MORE_ICONS = {
  sched: '<path d="M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z"/>',
  inv: '<path d="M20 2H4c-1 0-2 .9-2 2v3.01c0 .72.43 1.34 1 1.69V20c0 1.1 1.1 2 2 2h14c.9 0 2-.9 2-2V8.7c.57-.35 1-.97 1-1.69V4c0-1.1-1-2-2-2zm-5 12H9v-2h6v2zm5-7H4V4h16v3z"/>',
  promo: '<path d="M21.41 11.58l-9-9C12.05 2.22 11.55 2 11 2H4c-1.1 0-2 .9-2 2v7c0 .55.22 1.05.59 1.42l9 9c.36.36.86.58 1.41.58.55 0 1.05-.22 1.41-.59l7-7c.37-.36.59-.86.59-1.41 0-.55-.23-1.06-.59-1.42zM5.5 7C4.67 7 4 6.33 4 5.5S4.67 4 5.5 4 7 4.67 7 5.5 6.33 7 5.5 7z"/>',
  sales: '<path d="M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z"/>',
  fb: '<path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>',
  bolt: '<path d="M7 2v11h3v9l7-12h-4l4-8z"/>',
  chat: '<path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>',
  reset: '<path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/>',
  store: '<path d="M20 4H4v2h16V4zm1 10v-2l-1-5H4l-1 5v2h1v6h10v-6h4v6h2v-6h1zm-9 4H6v-4h6v4z"/>',
  logout: '<path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>'
};
const MORE_CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

function renderMoreRow({ tab, title, sub, icon, tint, fg, active, end }) {
  return `
    <button type="button" class="adm-sheet-row ${active ? 'on' : ''}" data-action="go-tab" data-tab="${tab}" ${active ? 'aria-current="page"' : ''}>
      <span class="adm-sheet-ico" style="--tint:${tint};--fg:${fg}"><svg viewBox="0 0 24 24" aria-hidden="true">${MORE_ICONS[icon]}</svg></span>
      <span class="adm-sheet-txt"><b>${title}</b><small>${sub}</small></span>
      <span class="adm-sheet-end">${end || ''}${MORE_CHEVRON}</span>
    </button>`;
}


// Categorized desktop sidebar navigation groups (Operations, Catalog, Insights)
const ADMIN_NAV_GROUPS = [
  {
    group: 'Operations',
    items: [
      {
        key: 'ord',
        label: 'Orders',
        icon: '<path d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>',
        hasBadge: 'pending'
      },
      {
        key: 'prep',
        label: 'Prep',
        icon: '<path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/>',
        hasBadge: 'prep'
      },
      {
        key: 'sched',
        label: 'Kitchen Schedule',
        icon: '<path d="M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z"/>'
      }
    ]
  },
  {
    group: 'Catalog',
    items: [
      {
        key: 'prod',
        label: 'Products',
        icon: '<path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/>'
      },
      {
        key: 'inv',
        label: 'Inventory',
        icon: '<path d="M20 2H4c-1.1 0-2 .9-2 2v3.01c0 .72.43 1.34 1 1.69V20c0 1.1 1.1 2 2 2h14c.9 0 2-.9 2-2V8.7c.57-.35 1-.97 1-1.69V4c0-1.1-.9-2-2-2zm-5 12H9v-2h6v2zm5-7H4V4h16v3z"/>',
        hasBadge: 'lowstock'
      },
      {
        key: 'promo',
        label: 'Promotions',
        icon: '<path d="M21.41 11.58l-9-9C12.05 2.22 11.55 2 11 2H4c-1.1 0-2 .9-2 2v7c0 .55.22 1.05.59 1.42l9 9c.36.36.86.58 1.41.58.55 0 1.05-.22 1.41-.59l7-7c.37-.36.59-.86.59-1.41 0-.55-.23-1.06-.59-1.42zM5.5 7C4.67 7 4 6.33 4 5.5S4.67 4 5.5 4 7 4.67 7 5.5 6.33 7 5.5 7z"/>'
      }
    ]
  },
  {
    group: 'Insights',
    items: [
      {
        key: 'sales',
        label: 'Sales Reports',
        icon: '<path d="M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z"/><path d="M4 21h16v2H4z"/>'
      },
      {
        key: 'fb',
        label: 'Customer Reviews',
        icon: '<path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>'
      }
    ]
  }
];

// Flat list for quick lookup
const ALL_ADMIN_NAV_ITEMS = [
  ADMIN_HOME_ITEM,
  ...ADMIN_NAV_GROUPS.flatMap(g => g.items)
];

/* ==========================================================================
   NAVIGATION & ROUTING
   ========================================================================== */
function syncAdminRoute() {
  const hash = location.hash.replace(/^#\/?/, '');
  const [route, sub] = hash.split('/');

  if (!StorageService.isOwnerLoggedIn()) {
    renderAdminLogin();
    return;
  }

  if (route === 'admin' && sub) {
    AdminState.view = sub;
  } else if (route && route !== 'admin') {
    AdminState.view = route;
  } else if (!route) {
    AdminState.view = 'dash';
  }

  AdminState.moreSheetOpen = false;
  renderAdminApp();
}

function navigateAdmin(viewKey) {
  AdminState.view = viewKey;
  AdminState.moreSheetOpen = false;
  location.hash = '#/' + viewKey;
  renderAdminApp();
  window.scrollTo(0, 0);
}

/* ==========================================================================
   ADMIN LOGIN RENDERER
   ========================================================================== */
function renderAdminLogin() {
  const root = $('#admin-root');
  if (!root) return;

  root.innerHTML = `
    <div class="admin-login-wrapper">
      <div class="admin-login-card">
        <img src="${APP_LOGO_SVG}" class="admin-logo" alt="Country Lemons Logo">
        <h1>Owner Portal Login</h1>
        <p>Access the Country Lemons operations dashboard, store inventory, and kitchen order queue.</p>

        <form id="form-admin-login" novalidate>
          <div class="adm-form-field" style="text-align:left;margin-bottom:14px">
            <label class="adm-form-label" for="login-username">Username <span class="req">*</span></label>
            <input id="login-username" name="u" autocomplete="username" placeholder="Enter username" maxlength="40">
          </div>

          <div class="adm-form-field" style="text-align:left;margin-bottom:14px">
            <label class="adm-form-label" for="login-password">Password <span class="req">*</span></label>
            <div class="adm-pw-wrap">
              <input id="login-password" name="p" type="password" autocomplete="current-password" placeholder="Enter password" maxlength="60">
              <button type="button" class="adm-pw-toggle-btn" data-action="toggle-login-password" aria-label="Show password" title="Show password">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                  <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>
                </svg>
              </button>
            </div>
          </div>

          <div class="err" id="login-error-msg">${esc(AdminState.loginError)}</div>

          <button type="submit" class="btn full lg" style="margin-top:16px">Sign In to Admin</button>
        </form>

        <div style="margin-top:14px;text-align:center">
          <button type="button" class="btn sm o" data-action="toggle-forgot-modal" style="font-size:12px;padding:4px 8px;background:none;border:none;color:var(--brand-d);text-decoration:underline;cursor:pointer">
            Forgot username or password?
          </button>
        </div>

        <div style="margin-top:20px">
          <a class="btn o sm" href="index.html">← Return to Customer Storefront</a>
        </div>
      </div>

      <!-- Forgot Credentials Modal -->
      ${AdminState.showForgotModal ? `
        <div class="adm-modal-overlay" id="forgot-modal-overlay" style="position:fixed;inset:0;background:rgba(15,23,42,0.72);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(4px)">
          <div class="adm-modal-card" style="background:var(--surface);width:100%;max-width:460px;border-radius:18px;box-shadow:0 24px 48px rgba(0,0,0,0.35);padding:24px;border:1px solid var(--line);text-align:left">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <h3 style="margin:0;font-size:18px;color:var(--ink)">
                Store Owner Recovery
              </h3>
              <button type="button" data-action="close-forgot-modal" aria-label="Close modal" style="background:none;border:none;font-size:24px;line-height:1;cursor:pointer;color:var(--mu)">&times;</button>
            </div>

            <p class="mu sm" style="line-height:1.5;margin-bottom:14px">
              Verify your registered Store GCash number and Owner Recovery Key to reset your password directly from your phone.
            </p>

            <form id="form-owner-recover">
              <label for="recover-gcash" style="margin-bottom:10px;display:block">
                <span style="font-size:12px;font-weight:700;display:block;margin-bottom:4px">Registered Store GCash Number</span>
                <input id="recover-gcash" name="gcash" type="tel" inputmode="numeric" placeholder="09937781038" maxlength="13" required style="margin:0">
              </label>

              <label for="recover-key" style="margin-bottom:10px;display:block">
                <span style="font-size:12px;font-weight:700;display:block;margin-bottom:4px">Owner Recovery Key</span>
                <input id="recover-key" name="key" type="password" placeholder="Enter your private Owner Recovery Key" required style="margin:0">
              </label>

              <label for="recover-new-pw" style="margin-bottom:10px;display:block">
                <span style="font-size:12px;font-weight:700;display:block;margin-bottom:4px">New Password (min. 8 characters)</span>
                <input id="recover-new-pw" name="newPw" type="password" minlength="8" placeholder="Enter new password" required style="margin:0">
              </label>

              <div class="err" id="recover-error-msg">${esc(AdminState.recoverError || '')}</div>

              <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">
                <button type="button" class="btn o sm" data-action="close-forgot-modal">Cancel</button>
                <button type="submit" class="btn sm" id="btn-submit-recover">Reset Password</button>
              </div>
            </form>
          </div>
        </div>
      ` : ''}
    </div>
  `;

  const form = $('#form-admin-login');
  if (form) {
    form.onsubmit = async e => {
      e.preventDefault();
      const u = form.elements.u.value;
      const p = form.elements.p.value;

      if (await StorageService.loginOwner(u, p)) {
        AdminState.loginError = '';
        toast('Logged in as Store Owner');
        syncAdminRoute();
      } else {
        AdminState.loginError = 'Invalid username or password.';
        renderAdminLogin();
      }
    };
  }

  const recoverForm = $('#form-owner-recover');
  if (recoverForm) {
    recoverForm.onsubmit = async e => {
      e.preventDefault();
      const gcashNumber = recoverForm.elements.gcash.value;
      const recoveryKey = recoverForm.elements.key.value;
      const newPassword = recoverForm.elements.newPw.value;
      const submitBtn = $('#btn-submit-recover');
      if (submitBtn) submitBtn.disabled = true;

      const res = await StorageService.recoverOwnerPassword({
        gcashNumber,
        recoveryKey,
        newPassword
      });

      if (res && res.success) {
        AdminState.recoverError = '';
        AdminState.showForgotModal = false;
        AdminState.loginError = '';
        renderAdminLogin();
        const loginUser = $('#login-username');
        if (loginUser && res.username) loginUser.value = res.username;
        toast(`Password reset! Sign in as "${res.username || 'owner'}" with your new password.`);
      } else {
        AdminState.recoverError = (res && res.error) || 'Invalid recovery details.';
        const errEl = $('#recover-error-msg');
        if (errEl) errEl.textContent = AdminState.recoverError;
        if (submitBtn) submitBtn.disabled = false;
      }
    };
  }
}

/* ==========================================================================
   PROMOTION ALL-PRODUCTS HELPERS & VIEWS
   ========================================================================== */
function getProductPromotionDisplay(p) {
  // 1. If product is in an active promotion giving effective discount
  const info = StorageService.getProductPromoInfo(p);
  if (info.hasPromo && info.promo) {
    return {
      isPromoted: true,
      badgeText: info.badgeText,
      finalPrice: info.effectivePrice,
      promoTitle: info.promo.title,
      status: 'Active',
      statusClass: 'ok'
    };
  }

  // 2. Check any other promotions in store (Scheduled, Draft, Ended, Paused)
  const allPromos = StorageService.getPromotions('all');
  const related = allPromos.filter(pr => Array.isArray(pr.productIds) && pr.productIds.includes(p.id));
  if (related.length > 0) {
    const pr = related[0];
    const st = StorageService.getPromotionStatus(pr);
    let finalPrice = p.price;
    const val = Number(pr.value) || 0;
    if (pr.type === 'pct') finalPrice = Math.round(p.price * (1 - val / 100));
    else if (pr.type === 'off') finalPrice = Math.max(0, p.price - val);
    else if (pr.type === 'fix') finalPrice = Math.min(p.price, Math.max(0, val));

    let badgeText = '';
    if (pr.type === 'pct') badgeText = `${val}% off`;
    else if (pr.type === 'off') badgeText = `₱${val} off`;
    else if (pr.type === 'fix') badgeText = `₱${val} deal`;

    const stLabel = st.charAt(0).toUpperCase() + st.slice(1);
    const stClass = st === 'active' ? 'ok' : (st === 'paused' || st === 'scheduled' ? 'warn' : 'mu');
    return {
      isPromoted: true,
      badgeText,
      finalPrice,
      promoTitle: pr.title,
      status: stLabel,
      statusClass: stClass
    };
  }

  return {
    isPromoted: false,
    text: 'Not promoted'
  };
}

function renderAllProductsPromoView() {
  const allProducts = StorageService.getProducts();
  const search = (AdminState.promoAllProdsSearch || '').trim().toLowerCase();
  const filter = AdminState.promoAllProdsFilter || 'All';
  const selectedIds = AdminState.promoSelectedProdIds || [];

  const filterChips = ['All', 'Promoted', 'Not promoted', 'Lemonade', 'Cake'];

  let prods = allProducts;
  if (search) {
    prods = prods.filter(p => p.n.toLowerCase().includes(search) || (p.desc || '').toLowerCase().includes(search));
  }
  if (filter === 'Promoted') {
    prods = prods.filter(p => getProductPromotionDisplay(p).isPromoted);
  } else if (filter === 'Not promoted') {
    prods = prods.filter(p => !getProductPromotionDisplay(p).isPromoted);
  } else if (filter === 'Lemonade') {
    prods = prods.filter(p => p.cat === 'Lemonade');
  } else if (filter === 'Cake') {
    prods = prods.filter(p => p.cat === 'Cake');
  }

  const filteredIds = prods.map(p => p.id);
  const allFilteredSelected = filteredIds.length > 0 && filteredIds.every(id => selectedIds.includes(id));

  return `
    <div style="display:flex;flex-direction:column;gap:12px;margin-bottom:16px">
      <!-- Search Input -->
      <div>
        <label class="sr" for="input-promo-all-prods-search">Search products</label>
        <input type="search" id="input-promo-all-prods-search" placeholder="Search products by name..." value="${esc(AdminState.promoAllProdsSearch || '')}" style="font-size:15px;padding:10px 14px;width:100%">
      </div>

      <!-- Filter chips & Select all (filtered) -->
      <div class="adm-promo-prods-toolbar" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
        <div class="adm-filter-bar" style="margin-bottom:0" role="tablist" aria-label="Product promotion filters">
          ${filterChips.map(f => {
    const isActive = f === filter;
    return `
              <button type="button" class="btn sm ${isActive ? '' : 'o'}" data-action="set-promo-all-prods-filter" data-filter="${f}" role="tab" aria-selected="${isActive}" style="font-size:12px;padding:6px 12px">
                ${f}
              </button>
            `;
  }).join('')}
        </div>

        ${prods.length ? `
          <button type="button" class="chip sm adm-promo-select-all-btn" data-action="toggle-select-all-filtered-prods" style="cursor:pointer;font-size:12px;padding:6px 12px;min-height:36px">
            ${allFilteredSelected ? '✓ Deselect all (filtered)' : 'Select all (filtered)'}
          </button>
        ` : ''}
      </div>
    </div>

    <!-- Products List -->
    ${!prods.length ? `
      <div class="adm-m-card empty" style="text-align:center;padding:36px 20px">
        <h3 style="color:var(--green-d);margin-bottom:6px">No products found</h3>
        <p class="mu sm">No products match your current search or filter.</p>
        <button type="button" class="btn o sm" data-action="clear-all-prods-filter" style="margin-top:10px">Clear Filters</button>
      </div>
    ` : `
      <div class="adm-all-prods-table-wrap">
        ${prods.map(p => {
    const isSelected = selectedIds.includes(p.id);
    const isHidden = !p.avail;
    const isSoldOut = p.avail && p.stock <= 0;
    const cannotBuy = !p.avail || p.stock <= 0;
    const promoInfo = getProductPromotionDisplay(p);

    return `
            <div class="adm-prods-row ${isSelected ? 'selected' : ''} ${cannotBuy ? 'disabled-prod' : ''}" id="adm-prod-row-${p.id}">
              <!-- Selection checkbox -->
              <div class="adm-prods-row-check" style="display:flex;align-items:center;justify-content:center">
                <input type="checkbox" id="check-promo-prod-${p.id}" data-action="toggle-promo-prod-select" data-id="${p.id}" ${isSelected ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--green);cursor:pointer" aria-label="Select ${esc(p.n)}">
              </div>

              <!-- Product Artwork -->
              <div class="adm-prods-row-thumb" style="${getProductBgVars(p)}">
                ${renderProductArt(p)}
              </div>

              <!-- Info (Name, Category, Tags & Warning) -->
              <div class="adm-prods-row-info">
                <label for="check-promo-prod-${p.id}" class="adm-prods-row-name" style="cursor:pointer">${esc(p.n)}</label>
                <div class="adm-prods-row-tags">
                  <span class="chip sm">${p.cat}</span>
                  ${isHidden ? '<span class="chip sm low">Hidden</span>' : ''}
                  ${isSoldOut ? '<span class="chip sm low">Sold out</span>' : ''}
                </div>
                ${isSelected && cannotBuy ? `
                  <div style="font-size:12px;color:var(--bad);font-weight:700;margin-top:2px">
                    Customers cannot buy this right now
                  </div>
                ` : ''}
              </div>

              <!-- Regular Price -->
              <div class="adm-prods-row-price" style="font-size:14px;color:var(--ink);font-weight:700">
                ${php(p.price)}
              </div>

              <!-- Promotion Status -->
              <div class="adm-prods-row-promo">
                ${promoInfo.isPromoted ? `
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <span class="chip sm ${promoInfo.statusClass}">${promoInfo.status}</span>
                    <span style="font-weight:800;color:var(--green)">${promoInfo.badgeText} · ${php(promoInfo.finalPrice)}</span>
                  </div>
                  <span class="mu sm" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(promoInfo.promoTitle)}</span>
                ` : `
                  <span class="mu sm">Not promoted</span>
                `}
              </div>

              <!-- Row Promote Action -->
              <div class="adm-prods-row-action">
                <button type="button" class="btn o sm" data-action="promote-single-prod" data-id="${p.id}">
                  Promote
                </button>
              </div>
            </div>
          `;
  }).join('')}
      </div>
    `}

    <!-- Sticky action bar when at least 1 product selected -->
    ${selectedIds.length > 0 ? `
      <div class="adm-sticky-action-bar" role="region" aria-label="Bulk promote selected products">
        <div style="font-size:14px;font-weight:700">
          <b>${selectedIds.length}</b> product${selectedIds.length === 1 ? '' : 's'} selected
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <button type="button" class="btn o sm" data-action="clear-promo-prod-select" style="min-height:44px;color:var(--ink)">
            Clear
          </button>
          <button type="button" class="btn sm" data-action="create-promo-from-selection" style="font-weight:800;min-height:44px">
            Create promotion →
          </button>
        </div>
      </div>
    ` : ''}
  `;
}

/* ==========================================================================
   ADMIN SCHEDULE & RESCHEDULE HELPERS
   ========================================================================== */
function getScheduleSlotMeta(timeSlot, slotOrders, storeClock) {
  const slotMinutes = parseTime(timeSlot);
  const hasOpen = slotOrders.some(o => o.st < 3);
  if (!hasOpen) {
    return {
      borderColor: 'var(--green)',
      tagHtml: '<span class="chip ok" style="font-size:11px">Done</span>'
    };
  }
  if (slotMinutes < storeClock) {
    return {
      borderColor: 'var(--bad)',
      tagHtml: '<span class="chip low" style="font-size:11px">Past due</span>'
    };
  }
  if (slotMinutes - storeClock <= 15) {
    return {
      borderColor: 'var(--lemon-d)',
      tagHtml: '<span class="chip glow" style="font-size:11px">Due now</span>'
    };
  }
  return {
    borderColor: 'var(--green)',
    tagHtml: '<span class="chip" style="font-size:11px">Upcoming</span>'
  };
}

function renderRescheduleOptions(currentTime) {
  const raw = String(currentTime || '').trim();
  const openHour = typeof STORE_OPEN_HOUR !== 'undefined' ? STORE_OPEN_HOUR : 10;
  const closeHour = typeof STORE_CLOSE_HOUR !== 'undefined' ? STORE_CLOSE_HOUR : 17;
  const interval = typeof SLOT_INTERVAL_MINUTES !== 'undefined' ? SLOT_INTERVAL_MINUTES : 15;
  const times = [];
  for (let mins = openHour * 60; mins <= closeHour * 60; mins += interval) {
    times.push(formatTime(mins));
  }

  const allOptions = [];
  for (const day of ['Today', 'Tomorrow']) {
    for (const t of times) {
      allOptions.push({ day, value: `${day} · ${t}`, bare: t });
    }
  }

  const exactMatch = allOptions.find(opt => opt.value === raw);
  const bareMatch = !exactMatch ? allOptions.find(opt => opt.day === 'Today' && opt.bare === raw) : null;
  const matchedValue = (exactMatch || bareMatch)?.value || null;

  let html = '';
  if (raw && !matchedValue) {
    html += `<option value="${esc(raw)}" selected>${esc(raw)}</option>`;
  }
  for (const day of ['Today', 'Tomorrow']) {
    const groupOpts = allOptions
      .filter(opt => opt.day === day)
      .map(opt => `<option value="${esc(opt.value)}" ${opt.value === matchedValue ? 'selected' : ''}>${esc(opt.value)}</option>`)
      .join('');
    html += `<optgroup label="${day}">${groupOpts}</optgroup>`;
  }
  return html;
}

function getStoreStatusIconSvg(isOpen) {
  if (isOpen) {
    return `<svg class="adm-sc-svg" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3 7.5L4.4 3.5h11.2L17 7.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 7.5c0 1.3 1.1 2.2 2.3 2.2s2.3-.9 2.3-2.2c0 1.3 1.1 2.2 2.4 2.2s2.4-.9 2.4-2.2c0 1.3 1.1 2.2 2.3 2.2S17 8.8 17 7.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 9.8V16.5h11V9.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  return `<svg class="adm-sc-svg" viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="4" y="8.5" width="12" height="8" rx="1.6" stroke="currentColor" stroke-width="1.6"/><path d="M6.8 8.5V6.2a3.2 3.2 0 016.4 0v2.3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M10 11.5v2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
}

function renderAdminStoreControlCard(compact = false) {
  const st = StorageService.getStoreStatus();
  const mode = st.mode || 'closed';
  const heading = st.isOpen ? 'Store Open' : 'Store Closed';

  return `
    <section class="adm-store-control-card ${st.isOpen ? 'is-open' : 'is-closed'} ${compact ? 'is-compact' : ''}" aria-label="Store ordering availability control">
      <div class="adm-sc-info">
        <div class="adm-sc-icon-tile ${st.isOpen ? 'ok' : 'closed'}" aria-hidden="true">
          ${getStoreStatusIconSvg(st.isOpen)}
        </div>
        <div class="adm-sc-text">
          <div class="adm-sc-topline">
            <strong class="adm-sc-title">${heading}</strong>
            <span class="adm-sc-sep" aria-hidden="true">—</span>
            <span class="adm-sc-desc">${esc(st.statusLabel || '')}</span>
          </div>
          <div class="adm-sc-clock">Manila ${esc(st.manilaTimeLabel || '')} · Regular schedule: Mon–Sat, 10:00 AM – 5:00 PM</div>
        </div>
      </div>
      <div class="adm-store-mode-pills" role="group" aria-label="Ordering schedule mode">
        <button type="button" class="adm-mode-btn ${st.isOpen && mode === 'open_today' ? 'active is-open' : ''}" data-action="set-store-mode" data-mode="open_today" title="Manually open for today (automatically closes at 5:00 PM PHT)">
          Open Today
        </button>
        <button type="button" class="adm-mode-btn ${st.isOpen && mode === 'open' ? 'active is-open' : ''}" data-action="set-store-mode" data-mode="open" title="Open today without 5:00 PM auto-close (for Sunday or overtime)">
          Force Open
        </button>
        <button type="button" class="adm-mode-btn ${!st.isOpen ? 'active is-closed' : ''}" data-action="set-store-mode" data-mode="closed" title="Close online ordering & payments immediately">
          Close Store
        </button>
      </div>
    </section>
  `;
}

/* ==========================================================================
   ADMIN SUBVIEW RENDERERS
   ========================================================================== */
const AdminViews = {
  dash() {
    const orders = StorageService.getOrders();
    const activeOrders = orders.filter(o => o.st < 3);
    const lowStockProducts = StorageService.getProducts().filter(StorageService.isLowStock);
    const dailySales = StorageService.getSales('Daily');
    const todaySales = dailySales.length ? dailySales[dailySales.length - 1][1] : 0;
    const popular = [...StorageService.getProducts()].sort((a, b) => b.sold - a.sold).slice(0, 3);
    const logs = StorageService.getActivityLogs();

    return `
      <div class="adm-page-header">
        <h2>Store Dashboard</h2>
        <p>Live sales, active orders &amp; kitchen status.</p>
      </div>

      ${renderAdminStoreControlCard()}

      <!-- 2x2 on Mobile, 4-across on Desktop -->
      <div class="adm-stats-grid">
        <div class="adm-stat-card yellow">
          <span class="stat-label">Today's Sales</span>
          <b class="stat-value">${php(todaySales)}</b>
        </div>
        <div class="adm-stat-card blue">
          <span class="stat-label">Active Orders</span>
          <b class="stat-value">${activeOrders.length} orders</b>
        </div>
        <div class="adm-stat-card ${lowStockProducts.length ? 'red' : 'green'}">
          <span class="stat-label">Low Stock</span>
          <b class="stat-value">${lowStockProducts.length} items</b>
        </div>
        <div class="adm-stat-card gold">
          <span class="stat-label">Store Rating</span>
          <b class="stat-value">${StorageService.getAverageRating()} ★</b>
        </div>
      </div>

      <!-- Low-Stock Alerts -->
      ${lowStockProducts.length ? `
        <div class="adm-m-card alert-card">
          <div class="adm-m-card-header">
            <h3 style="font-size:15px;color:var(--bad);margin:0">Needs Restocking</h3>
            <button class="btn o sm" data-action="go-tab" data-tab="inv" style="font-size:12px;padding:4px 10px">All Stock</button>
          </div>
          ${lowStockProducts.map(p => `
            <div class="row adm-dash-row">
              <div style="flex:1;min-width:0">
                <b title="${esc(p.n)}">${esc(p.n)}</b><br>
                <span class="chip low" style="font-size:11px;padding:2px 8px">${p.stock} remaining (safety min: ${p.min || 10})</span>
              </div>
              <button class="btn sm" data-action="quick-restock" data-id="${p.id}" style="font-size:12px;padding:6px 14px;flex-shrink:0;margin-left:auto">+10 Restock</button>
            </div>`).join('')}
        </div>` : ''
      }

      <!-- Upcoming Pickups -->
      <div class="adm-m-card">
        <div class="adm-m-card-header">
          <h3 style="font-size:15px;color:var(--green-d);margin:0">Next Pickups</h3>
          <button class="btn o sm" data-action="go-tab" data-tab="ord" style="font-size:12px;padding:4px 10px">All Orders</button>
        </div>
        ${activeOrders.length ? [...activeOrders].sort((a, b) => parseTime(a.time) - parseTime(b.time)).slice(0, 4).map(o => `
          <div class="row adm-dash-row">
            <div style="flex:1;min-width:0">
              <b title="${esc(o.who || o.name)}">#${o.id} · ${esc(o.who || o.name)}</b><br>
              <span class="mu sm">${StorageService.normalizeOrderItems(o.items).map(i => `${i.q}× ${esc(i.n)}`).join(', ')}</span>
            </div>
            <span class="chip glow" style="font-size:12px;flex-shrink:0;margin-left:auto">${esc(o.time)}</span>
          </div>`).join('')
        : '<p class="mu sm" style="margin:6px 0">No active pending pickups right now.</p>'
      }
      </div>

      <!-- Best-Selling Items -->
      <div class="adm-m-card">
        <h3 style="font-size:15px;color:var(--green-d);margin:0 0 10px">Popular Items Today</h3>
        ${popular.map((p, i) => `
          <div class="row adm-dash-row">
            <span style="flex:1;min-width:0" title="${esc(p.n)}">#${i + 1} <b>${esc(p.n)}</b></span>
            <span class="chip" style="font-size:12px;flex-shrink:0;margin-left:auto">${p.sold} sold</span>
          </div>`).join('')}
      </div>

      <!-- Recent Activity Log -->
      <div class="adm-m-card" style="margin-bottom:0">
        <h3 style="font-size:15px;color:var(--green-d);margin:0 0 10px">Recent Activity</h3>
        ${logs.length ? logs.slice(0, 5).map(l => `
          <div class="row adm-dash-row">
            <span style="flex:1;min-width:0">${esc(l.m)}</span>
            <span class="mu sm" style="flex-shrink:0;margin-left:auto">${esc(l.t)}</span>
          </div>`).join('')
        : '<p class="mu sm">No recent logs.</p>'
      }
      </div>
    `;
  },

  ord() {
    const filter = AdminState.orderFilter;
    const search = AdminState.searchQuery;
    const allOrders = StorageService.getOrders();
    const filterTabs = [
      { key: 'All', label: 'All', count: allOrders.length },
      { key: 'Pending', label: 'Pending', count: allOrders.filter(o => o.st === 0).length },
      { key: 'Preparing', label: 'Preparing', count: allOrders.filter(o => o.st === 1).length },
      { key: 'Ready for pickup', label: 'Ready for pickup', count: allOrders.filter(o => o.st === 2).length },
      { key: 'Picked up', label: 'Picked up', count: allOrders.filter(o => o.st === 3).length },
      { key: 'Cancelled', label: 'Cancelled', count: allOrders.filter(o => o.st === 4).length }
    ];
    const orders = StorageService.getOrders(filter, search);

    return `
      <div class="adm-page-header">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px">
          <h2>Orders Queue</h2>
        </div>
        <p>Manage customer orders through kitchen preparation to pickup.</p>
      </div>

      <div style="margin-bottom:14px">
        <input type="search" id="input-admin-order-search" placeholder="Search orders..." aria-label="Search order ID or customer name" value="${esc(search)}" style="font-size:16px;padding:11px 14px;width:100%;min-width:240px;box-sizing:border-box">
      </div>

      <!-- Horizontal Scrollable Filter Tabs with Counts -->
      <div class="adm-filter-bar">
        ${filterTabs.map(t => `
          <button class="btn sm ${t.key === filter ? '' : 'o'}" data-action="set-order-filter" data-filter="${t.key}" style="white-space:nowrap;font-size:12px;padding:7px 14px">
            ${t.label} (${t.count})
          </button>`).join('')}
      </div>

      <!-- Order Cards List -->
      <div class="adm-orders-list">
        ${orders.length ? orders.map(o => {
      const isNewlyArrived = AdminState.newOrderHighlightId === o.id;
      const storeClock = StorageService.getStoreClock();
      const isPastDue = o.st < 3 && parseTime(o.time) < storeClock;
      return `
          <div class="adm-m-card order-card ${isNewlyArrived ? 'new-order-pulse' : ''}" style="border-left:4px solid ${isNewlyArrived ? '#16a34a' : (isPastDue ? 'var(--bad)' : (o.st >= 2 ? 'var(--brand)' : o.st === 1 ? 'var(--status-low-ink)' : o.st === 4 ? 'var(--status-bad-ink)' : 'var(--status-info-ink)'))}">
            <div class="adm-m-card-header" style="flex-wrap:wrap;gap:8px">
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                  <b style="font-size:16px;color:var(--ink)" title="${esc(o.who || o.name)}">#${o.id} · ${esc(o.who || o.name)}</b>
                  ${isNewlyArrived ? `<span class="chip new-order-pill" style="background:#16a34a;color:#fff;font-size:10px;font-weight:800;padding:2px 8px;border-radius:6px;letter-spacing:0.5px">JUST ARRIVED</span>` : ''}
                  ${isPastDue ? `<span class="chip low" style="font-size:11px;font-weight:700">Past due</span>` : ''}
                </div>
                <div class="mu sm" style="margin-top:2px">Pickup: <b>${esc(o.time)}</b>${o.phone ? ` · <a href="tel:${esc(o.phone)}" style="color:var(--green-d);font-weight:700;text-decoration:none">${esc(o.phone)}</a>` : ''} · ${o.st === 0 ? `<span style="color:#B45309;font-weight:700">Unverified ${php(StorageService.getOrderTotal(o))}</span>` : o.st === 4 ? `Cancelled (${php(StorageService.getOrderTotal(o))})` : `Verified ${php(StorageService.getOrderTotal(o))}`}</div>
              </div>
              <span class="chip ${o.st === 0 ? 'info' : (o.st === 1 ? 'low' : (o.st === 2 ? 'ok' : (o.st === 4 ? 'bad' : '')))}" style="font-size:11px">${ORDER_STATUS_LABELS[o.st]}</span>
            </div>

            <div style="background:var(--surface-2);padding:10px 12px;border-radius:10px;font-size:13px;margin:10px 0;line-height:1.5;border:1px solid var(--line)">
              ${StorageService.normalizeOrderItems(o.items).map(i => `${i.q}× ${esc(i.n)}`).join(', ')}
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px">
              <div class="mu sm">
                Payment: <b>GCash</b> · Ref: <code style="background:var(--surface-2);padding:2px 6px;border-radius:4px;font-weight:700">${esc(o.ref || 'None')}</code>
                ${o.note ? `<br>Note: <i>${esc(o.note)}</i>` : ''}
              </div>
              ${o.proof ? `
                <button type="button" class="btn sm o" data-action="view-receipt-proof" data-id="${o.id}" style="font-size:12px;padding:5px 11px;display:inline-flex;align-items:center;gap:6px;background:var(--lemon-s);border-color:#e5d8a8">
                  <b style="color:var(--ink)">View Receipt</b>
                </button>
              ` : `
                <span class="mu sm" style="font-size:11px;font-style:italic">No photo attached</span>
              `}
            </div>

            ${o.st === 4 && o.cancelReason ? `
              <div style="margin:0 0 10px;padding:8px 12px;border-radius:8px;background:#FEF2F2;border:1px solid #FECACA;color:#991B1B;font-size:12px">
                <b>Cancellation Reason:</b> ${esc(o.cancelReason)}
              </div>
            ` : ''}

            <div class="adm-m-actions" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
              ${o.st < 3 ? `
                <label style="font-size:12px;color:var(--mu);display:inline-flex;align-items:center;gap:6px;margin:0">
                  <span>Reschedule:</span>
                  <select data-action="reschedule-order" data-id="${o.id}" style="width:165px;font-size:13px;padding:6px 8px;margin:0">
                    ${renderRescheduleOptions(o.time)}
                  </select>
                </label>
              ` : '<span></span>'}
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                ${o.st < 3 ? `<button class="btn sm" data-action="order-advance" data-id="${o.id}">${ORDER_NEXT_ACTIONS[o.st]}</button>` : ''}
                ${o.st < 3 ? `<button class="btn o sm danger" data-action="order-cancel" data-id="${o.id}">${o.st === 2 ? 'Unclaimed (No-Show)' : 'Cancel Order'}</button>` : ''}
              </div>
            </div>
          </div>`;
    }).join('')
        : '<div class="adm-m-card empty"><p class="mu">No orders found in this filter.</p></div>'
      }
      </div>
    `;
  },

  prep() {
    const filter = AdminState.prepFilter;
    const PFI = { Pending: 0, Preparing: 1, Ready: 2, Done: 3 };
    const allOrders = StorageService.getOrders();
    const activeOrders = allOrders.filter(o => filter === 'Active' ? o.st < 3 : o.st === PFI[filter]);
    const slotsList = [...new Set(activeOrders.map(o => o.time))].sort((a, b) => parseTime(a) - parseTime(b));

    const todoSummary = {};
    allOrders.filter(o => o.st === 1).forEach(o => {
      StorageService.normalizeOrderItems(o.items).forEach((it, idx) => {
        if (!(o.done || [])[idx]) {
          todoSummary[it.id] = (todoSummary[it.id] || 0) + it.q;
        }
      });
    });
    const pendingVerifyCount = allOrders.filter(o => o.st === 0).length;

    const storeClock = StorageService.getStoreClock();

    return `
      <div class="adm-page-header">
        <h2>Kitchen Prep Schedule</h2>
        <p>Orders grouped by pickup time. Only payment-verified orders enter active kitchen preparation.</p>
      </div>

      <!-- To Prepare Now Summary -->
      <div class="adm-m-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
          <h3 style="font-size:14px;color:var(--green-d);margin:0">To Prepare Now (Payment Verified)</h3>
          ${pendingVerifyCount > 0 ? `<span class="chip info" style="font-size:11px">${pendingVerifyCount} Pending Payment Verification</span>` : ''}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${Object.keys(todoSummary).length
        ? Object.entries(todoSummary).map(([id, q]) => {
          const prod = StorageService.getProductById(id);
          return `<span class="chip glow" style="font-size:12px">${q}× ${prod ? esc(prod.n) : '#' + esc(id)}</span>`;
        }).join('')
        : `<span class="mu sm">${pendingVerifyCount > 0 ? 'No verified orders in active prep yet — verify pending GCash receipts to begin.' : 'All verified orders are prepared!'}</span>`
      }
        </div>
      </div>

      <!-- Prep Filter Tabs -->
      <div class="adm-filter-bar">
        ${['Active', 'Pending', 'Preparing', 'Ready', 'Done'].map(k => `
          <button class="btn sm ${k === filter ? '' : 'o'}" data-action="set-prep-filter" data-filter="${k}" style="font-size:12px;padding:7px 14px">
            ${k}
          </button>`).join('')}
      </div>

      <!-- Slot Groups -->
      <div>
        ${slotsList.length ? slotsList.map(timeSlot => {
        const slotOrders = activeOrders.filter(o => o.time === timeSlot);
        const { tagHtml } = getScheduleSlotMeta(timeSlot, slotOrders, storeClock);

        return `
            <div class="adm-m-card">
              <div class="adm-m-card-header">
                <h3 style="font-size:16px;margin:0;color:var(--ink)">${esc(timeSlot)}</h3>
                ${tagHtml}
              </div>

              ${slotOrders.map(o => {
          const items = StorageService.normalizeOrderItems(o.items);
          const allDone = items.every((_, idx) => (o.done || [])[idx]);

          return `
                  <div style="border-top:1px solid var(--cream2);padding-top:12px;margin-top:10px">
                    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
                      <b>#${o.id} · ${esc(o.who || o.name)}</b>
                      <span class="chip sm ${o.st >= 2 ? 'ok' : ''}" style="font-size:11px">${ORDER_STATUS_LABELS[o.st]}</span>
                    </div>

                    <!-- Checklist items with 44px tap targets -->
                    <div style="margin:10px 0">
                      ${items.map((it, idx) => `
                        <label class="adm-prep-checklist-item">
                          <input type="checkbox" data-action="toggle-item-done" data-id="${o.id}" data-idx="${idx}"
                            ${o.st >= 2 || (o.done || [])[idx] ? 'checked' : ''} ${o.st !== 1 ? 'disabled' : ''}>
                          <span>${it.q}× <b>${esc(it.n)}</b></span>
                        </label>`).join('')}
                    </div>

                    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
                      ${o.st < 3 ? `
                        <select data-action="reschedule-order" data-id="${o.id}" style="width:170px;font-size:14px;padding:8px 10px">
                          ${renderRescheduleOptions(o.time)}
                        </select>` : '<span></span>'}

                      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                        ${o.st === 0 && o.proof ? `
                          <button type="button" class="btn sm o" data-action="view-receipt-proof" data-id="${o.id}" style="font-size:12px;min-height:44px;background:var(--lemon-s);border-color:#e5d8a8">
                            <b>View Receipt</b>
                          </button>
                        ` : ''}
                        ${o.st < 3 ? `
                          <button class="btn sm" data-action="order-advance" data-id="${o.id}" ${o.st === 1 && !allDone ? 'disabled' : ''} style="font-size:12px;min-height:44px">
                            ${ORDER_NEXT_ACTIONS[o.st]}
                          </button>` : ''}
                      </div>
                    </div>
                    ${o.st === 0 ? '<div class="mu sm" style="color:#B45309;margin-top:6px;font-weight:600">Awaiting GCash payment verification before kitchen prep begins</div>' : ''}
                    ${o.st === 1 && !allDone ? '<div class="mu sm" style="color:var(--bad);margin-top:6px;font-weight:600">Tick all items above before marking ready</div>' : ''}
                  </div>
                `;
        }).join('')}
            </div>
          `;
      }).join('')
        : '<div class="adm-m-card empty"><p class="mu">No scheduled preparation tasks right now.</p></div>'
      }
      </div>
    `;
  },

  sched() {
    const allOrders = StorageService.getOrders();
    const activeOrders = allOrders.filter(o => o.st < 3);
    const slotsList = [...new Set(activeOrders.map(o => o.time))].sort((a, b) => parseTime(a) - parseTime(b));
    const storeClock = StorageService.getStoreClock();

    return `
      <div class="adm-page-header">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <h2>Kitchen Schedule</h2>
          <button class="btn sm" data-action="go-tab" data-tab="prep">Prep Checklist →</button>
        </div>
        <p>Live pickup time slots and kitchen timeline synced to Manila Time (${formatTime(storeClock)} PHT).</p>
      </div>

      <!-- Timeline Slots List -->
      <div class="adm-sched-slots">
        ${slotsList.length ? slotsList.map(timeSlot => {
      const slotOrders = activeOrders.filter(o => o.time === timeSlot);
      const { borderColor, tagHtml } = getScheduleSlotMeta(timeSlot, slotOrders, storeClock);

      return `
            <div class="adm-m-card" style="border-left:4px solid ${borderColor}">
              <div class="adm-m-card-header">
                <h3 style="font-size:16px;margin:0;color:var(--ink)">${esc(timeSlot)} (${slotOrders.length} order${slotOrders.length === 1 ? '' : 's'})</h3>
                ${tagHtml}
              </div>

              ${slotOrders.map(o => `
                <div style="border-top:1px solid var(--cream2);padding-top:12px;margin-top:10px">
                  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
                    <b>#${o.id} · ${esc(o.who || o.name)}</b>
                    <span class="chip sm ${o.st >= 2 ? 'ok' : ''}" style="font-size:11px">${ORDER_STATUS_LABELS[o.st]}</span>
                  </div>
                  <div class="mu sm" style="margin:4px 0">
                    ${StorageService.normalizeOrderItems(o.items).map(i => `${i.q}× ${esc(i.n)}`).join(', ')}
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-top:8px">
                    <label style="font-size:12px;display:flex;align-items:center;gap:8px">
                      Reschedule:
                      <select data-action="reschedule-order" data-id="${o.id}" style="width:170px;font-size:14px;padding:6px 10px;min-height:44px">
                        ${renderRescheduleOptions(o.time)}
                      </select>
                    </label>
                    ${o.st < 3 ? `
                      <button class="btn sm" data-action="order-advance" data-id="${o.id}" style="font-size:12px;min-height:44px">
                        ${ORDER_NEXT_ACTIONS[o.st]}
                      </button>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          `;
    }).join('')
        : '<div class="adm-m-card empty"><p class="mu">No active orders scheduled right now.</p></div>'
      }
      </div>
    `;
  },

  prod() {
    const allProducts = StorageService.getProducts();
    const totalCount = allProducts.length;
    const lowCount = allProducts.filter(p => p.stock > 0 && p.stock <= (p.min || 10)).length;
    const outCount = allProducts.filter(p => p.stock === 0).length;
    const hiddenCount = allProducts.filter(p => !p.avail).length;
    const lemonadeCount = allProducts.filter(p => p.cat === 'Lemonade').length;
    const cakeCount = allProducts.filter(p => p.cat === 'Cake').length;

    const currentFilter = AdminState.prodFilter || 'All';
    const currentSort = AdminState.prodSort || 'name-asc';
    const currentViewMode = AdminState.prodViewMode || 'cards';
    const searchQuery = (AdminState.prodSearchQuery || '').trim().toLowerCase();

    // 1. Filter products
    let filtered = allProducts.filter(p => {
      if (currentFilter === 'Lemonade' && p.cat !== 'Lemonade') return false;
      if (currentFilter === 'Cake' && p.cat !== 'Cake') return false;
      if (currentFilter === 'Low stock' && !(p.stock > 0 && p.stock <= (p.min || 10))) return false;
      if (currentFilter === 'Out of stock' && p.stock !== 0) return false;
      if (currentFilter === 'Hidden' && p.avail) return false;

      if (searchQuery) {
        const text = (p.n + ' ' + (p.desc || '') + ' ' + p.cat).toLowerCase();
        if (!text.includes(searchQuery)) return false;
      }
      return true;
    });

    // 2. Sort products
    filtered.sort((a, b) => {
      if (currentSort === 'name-asc') return a.n.localeCompare(b.n);
      if (currentSort === 'price-asc') return a.price - b.price;
      if (currentSort === 'price-desc') return b.price - a.price;
      if (currentSort === 'stock-asc') return a.stock - b.stock;
      if (currentSort === 'best-selling') return (b.sold || 0) - (a.sold || 0);
      return 0;
    });

    const summaryText = `${totalCount} product${totalCount === 1 ? '' : 's'} · ${lowCount} low stock · ${outCount} out of stock`;

    const filterChips = [
      { key: 'All', label: 'All', count: totalCount },
      { key: 'Lemonade', label: 'Lemonade', count: lemonadeCount },
      { key: 'Cake', label: 'Cake', count: cakeCount },
      { key: 'Low stock', label: 'Low stock', count: lowCount },
      { key: 'Out of stock', label: 'Out of stock', count: outCount },
      { key: 'Hidden', label: 'Hidden', count: hiddenCount }
    ];

    return `
      <div class="adm-prods-page">
        <!-- Header -->
        <div class="adm-prods-header">
          <div class="adm-prods-header-titles">
            <h2 class="adm-prods-title">Products</h2>
            <p class="adm-prods-summary" id="prod-summary-line">${summaryText}</p>
          </div>
          <button type="button" class="adm-prods-add-btn" data-action="open-add-product" aria-label="Add new product">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
            <span>Add product</span>
          </button>
        </div>

        <!-- Toolbar -->
        <div class="adm-prods-toolbar">
          <!-- Row 1: Search, Sort, View Toggle -->
          <div class="adm-prods-toolbar-row1">
            <div class="adm-prods-search-box">
              <svg class="adm-prods-search-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
              <input type="search" 
                id="input-admin-prod-search" 
                class="adm-prods-search-input" 
                placeholder="Search products..." 
                value="${esc(AdminState.prodSearchQuery || '')}" 
                aria-label="Search products by name or description">
              ${(AdminState.prodSearchQuery || '') ? `
                <button type="button" class="adm-prods-search-clear" data-action="clear-prod-search" aria-label="Clear search query">×</button>
              ` : ''}
            </div>

            <div class="adm-prods-controls-group">
              <label class="sr" for="select-prod-sort">Sort catalog by</label>
              <select id="select-prod-sort" class="adm-prods-sort-select" aria-label="Sort products">
                <option value="name-asc" ${currentSort === 'name-asc' ? 'selected' : ''}>Name A–Z</option>
                <option value="price-asc" ${currentSort === 'price-asc' ? 'selected' : ''}>Price low–high</option>
                <option value="price-desc" ${currentSort === 'price-desc' ? 'selected' : ''}>Price high–low</option>
                <option value="stock-asc" ${currentSort === 'stock-asc' ? 'selected' : ''}>Stock low–high</option>
                <option value="best-selling" ${currentSort === 'best-selling' ? 'selected' : ''}>Best selling</option>
              </select>

              <div class="adm-prods-view-toggle" role="group" aria-label="Catalog view mode">
                <button type="button" 
                  class="adm-prods-view-btn ${currentViewMode === 'cards' ? 'active' : ''}" 
                  data-action="set-prod-view-mode" 
                  data-mode="cards" 
                  aria-label="Cards view" 
                  aria-pressed="${currentViewMode === 'cards'}">
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 11h5V5H4v6zm0 7h5v-6H4v6zm6 0h5v-6h-5v6zm6 0h5v-6h-5v6zm-6-7h5V5h-5v6zm6-6v6h5V5h-5z"/></svg>
                  <span>Cards</span>
                </button>
                <button type="button" 
                  class="adm-prods-view-btn ${currentViewMode === 'list' ? 'active' : ''}" 
                  data-action="set-prod-view-mode" 
                  data-mode="list" 
                  aria-label="List view" 
                  aria-pressed="${currentViewMode === 'list'}">
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/></svg>
                  <span>List</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Row 2: Filter Chips -->
          <div class="adm-prods-filters-wrap" role="group" aria-label="Filter catalog by status or category">
            ${filterChips.map(fc => `
              <button type="button" 
                class="adm-prods-filter-chip ${currentFilter === fc.key ? 'active' : ''}" 
                data-action="set-prod-filter" 
                data-filter="${fc.key}" 
                aria-pressed="${currentFilter === fc.key}">
                <span>${fc.label}</span>
                <span class="chip-count" data-chip-count="${fc.key}">${fc.count}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Catalog Items or Empty States -->
        ${(() => {
        if (totalCount === 0) {
          return `
              <div class="adm-prods-empty">
                <h3>No products yet</h3>
                <p class="mu">Add your first product to start populating your catalog.</p>
                <button type="button" class="btn" data-action="open-add-product">+ Add product</button>
              </div>
            `;
        }
        if (filtered.length === 0) {
          return `
              <div class="adm-prods-empty">
                <h3>No products match</h3>
                <p class="mu">No items matched your search query or filter selection.</p>
                <button type="button" class="btn o" data-action="clear-prod-filters">Clear filters</button>
              </div>
            `;
        }
        if (currentViewMode === 'list') {
          return `
              <div class="adm-prods-list" role="table" aria-label="Products catalog">
                <div class="adm-prods-list-header" role="row" aria-hidden="true">
                  <div class="adm-prods-th th-product">Product</div>
                  <div class="adm-prods-th th-price">Price</div>
                  <div class="adm-prods-th th-stock">Stock</div>
                  <div class="adm-prods-th th-status">Status</div>
                  <div class="adm-prods-th th-vis">Visible</div>
                  <div class="adm-prods-th th-actions">Actions</div>
                </div>
                ${filtered.map(p => renderProductListRow(p)).join('')}
              </div>
            `;
        }
        return `
            <div class="adm-prods-grid">
              ${filtered.map(p => renderProductCard(p)).join('')}
            </div>
          `;
      })()}
      </div>
    `;
  },

  inv() {
    const products = StorageService.getProducts();
    const lowStockProducts = products.filter(StorageService.isLowStock);
    const filter = AdminState.invFilter || 'low'; // 'low', 'all', 'healthy'

    let displayList = products;
    if (filter === 'low') {
      displayList = lowStockProducts;
    } else if (filter === 'healthy') {
      displayList = products.filter(p => !StorageService.isLowStock(p));
    }

    return `
      <div class="adm-page-header">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px">
          <h2>Inventory &amp; Stock Levels</h2>
          <button class="btn sm" data-action="go-tab" data-tab="prod">Edit Product Catalog →</button>
        </div>
        <p>Monitor ingredient stock, safety minimum thresholds, and run batch restocks.</p>
      </div>

      <!-- Low Stock Alert Banner -->
      <div class="adm-inv-summary-banner">
        <div>
          <b style="font-size:16px;color:var(--ink)">
            ${lowStockProducts.length ? `${lowStockProducts.length} item${lowStockProducts.length === 1 ? '' : 's'} need restocking` : 'All inventory levels healthy'}
          </b>
          <div class="mu sm">Products below their minimum safety threshold (≤ safety min)</div>
        </div>
        ${lowStockProducts.length ? `
          <button class="btn sm" data-action="restock-all-low">+10 to All Low Items</button>
        ` : ''}
      </div>

      <!-- Filter bar -->
      <div class="adm-filter-bar" style="margin-bottom:14px">
        <button class="btn sm ${filter === 'low' ? '' : 'o'}" data-action="set-inv-filter" data-filter="low" style="font-size:12px;padding:7px 14px">
          Needs Restocking (${lowStockProducts.length})
        </button>
        <button class="btn sm ${filter === 'all' ? '' : 'o'}" data-action="set-inv-filter" data-filter="all" style="font-size:12px;padding:7px 14px">
          All Products (${products.length})
        </button>
        <button class="btn sm ${filter === 'healthy' ? '' : 'o'}" data-action="set-inv-filter" data-filter="healthy" style="font-size:12px;padding:7px 14px">
          Healthy Stock (${products.length - lowStockProducts.length})
        </button>
      </div>

      <!-- Inventory Cards List -->
      <div class="adm-inv-list">
        ${displayList.length ? displayList.map(p => {
      const isLow = StorageService.isLowStock(p);
      const isOut = p.stock === 0;

      return `
            <div class="adm-m-card" style="border-left:4px solid ${isOut ? 'var(--bad)' : isLow ? 'var(--bad)' : 'var(--green)'}">
              <div class="adm-m-card-header" style="flex-wrap:wrap;gap:8px">
                <div>
                  <b style="font-size:16px">${esc(p.n)}</b>
                  <div class="mu sm" style="margin-top:2px">
                    Category: ${p.cat} · Safety Min: <b>${p.min || 10}</b>
                  </div>
                </div>
                ${isOut ? '<span class="chip low">Out of stock (0)</span>'
          : isLow ? `<span class="chip low">Low stock (${p.stock})</span>`
            : `<span class="chip ok">Healthy (${p.stock})</span>`}
              </div>

              <!-- Quick Restock Actions -->
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-top:14px;padding-top:10px;border-top:1px solid var(--cream2)">
                <div class="adm-quick-restock-pills">
                  <span class="mu sm" style="font-weight:700">Quick Restock:</span>
                  <button class="adm-quick-restock-btn" data-action="quick-restock-add" data-id="${p.id}" data-amt="10">+10</button>
                  <button class="adm-quick-restock-btn" data-action="quick-restock-add" data-id="${p.id}" data-amt="25">+25</button>
                  <button class="adm-quick-restock-btn" data-action="quick-restock-add" data-id="${p.id}" data-amt="50">+50</button>
                </div>
                <div style="display:flex;align-items:center;gap:6px">
                  <label class="sr" for="restock-qty-${p.id}">Custom restock quantity</label>
                  <input type="number" min="1" value="10" id="restock-qty-${p.id}" style="width:70px;padding:8px 8px;font-size:14px;text-align:center" inputmode="numeric">
                  <button class="btn sm" data-action="batch-restock" data-id="${p.id}" style="min-height:44px">+ Restock</button>
                </div>
              </div>
            </div>
          `;
    }).join('')
        : `<div class="adm-m-card empty">
            <h3 style="color:var(--green-d);margin-bottom:6px">All Stock Healthy</h3>
            <p class="mu sm">No products currently need restocking under this filter.</p>
          </div>`
      }
      </div>
    `;
  },

  sales() {
    const period = AdminState.salesPeriod;
    const series = StorageService.getSales(period);
    const maxVal = Math.max(...series.map(x => x[1]), 1);
    const sumTotal = series.reduce((sum, x) => sum + x[1], 0);
    const popular = [...StorageService.getProducts()].sort((a, b) => b.sold - a.sold);

    return `
      <div class="adm-page-header">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:4px">
          <h2 style="margin:0">Sales Reports</h2>
          <button type="button" class="btn sm o" data-action="export-sales-csv" style="font-size:12px;padding:7px 14px">Export CSV</button>
        </div>
        <p>Track store revenue across daily, weekly, monthly and yearly views.</p>
      </div>

      <!-- Period Tabs -->
      <div class="adm-filter-bar" style="margin-bottom:14px">
        ${['Daily', 'Weekly', 'Monthly', 'Yearly'].map(k => `
          <button class="btn sm ${k === period ? '' : 'o'}" data-action="set-sales-period" data-period="${k}" style="flex:1;font-size:13px;padding:8px 0;min-height:44px">
            ${k}
          </button>`).join('')}
      </div>

      <!-- Revenue Card -->
      <div class="adm-m-card" style="background:var(--brand-tint);border-color:#C4E2C2">
        <span class="mu sm" style="font-weight:700;color:var(--brand-d)">${period} Total Revenue</span>
        <b style="display:block;font-size:clamp(1.8rem, 4vw, 2.4rem);color:var(--brand-d);margin-top:4px">${php(sumTotal)}</b>
      </div>

      <!-- Revenue Breakdown Bar Chart -->
      <div class="adm-m-card">
        <h3 style="font-size:15px;color:var(--brand-d);margin:0 0 14px">Revenue Breakdown (${period})</h3>
        <div class="bars">
          ${series.map(x => `
            <div class="bar-col">
              <span class="val">${php(x[1])}</span>
              <i style="height:${Math.max(6, (x[1] / maxVal) * 80)}%"></i>
              <span>${esc(x[0])}</span>
            </div>`).join('')}
        </div>
      </div>

      <!-- Top Sellers -->
      <div class="adm-m-card">
        <h3 style="font-size:15px;color:var(--brand-d);margin:0 0 10px">Top Sellers</h3>
        ${popular.map((p, i) => `
          <div class="row" style="padding:10px 0">
            <span>#${i + 1} <b>${esc(p.n)}</b></span>
            <span class="chip" style="font-size:12px">${p.sold} sold</span>
          </div>`).join('')}
      </div>
    `;
  },

  promo() {
    const activeViewTab = AdminState.promoViewTab || 'promos';
    const filter = AdminState.promoFilter || 'All';
    const promotions = StorageService.getPromotions(filter);
    const allPromos = StorageService.getPromotions('all');
    const allProducts = StorageService.getProducts();

    return `
      <div class="adm-page-header">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:6px">
          <h2>Promotions</h2>
          <button class="btn sm" data-action="open-create-promo-modal" style="font-weight:700">
            + Create Promotion
          </button>
        </div>
        <p>Offers and promoted products for the customer storefront.</p>
      </div>

      <!-- Top Segmented Tabs: Promotions vs All products -->
      <div class="adm-segmented-control" style="margin-bottom:18px" role="tablist" aria-label="Promotions page sections">
        <button type="button" class="adm-seg-btn ${activeViewTab === 'promos' ? 'active' : ''}" data-action="set-promo-view-tab" data-tab="promos" role="tab" aria-selected="${activeViewTab === 'promos'}">
          Promotions (${allPromos.length})
        </button>
        <button type="button" class="adm-seg-btn ${activeViewTab === 'all-products' ? 'active' : ''}" data-action="set-promo-view-tab" data-tab="all-products" role="tab" aria-selected="${activeViewTab === 'all-products'}">
          All products (${allProducts.length})
        </button>
      </div>

      ${activeViewTab === 'promos' ? `
        <!-- Filter chips: All, Active, Scheduled, Ended, Draft (Paused is shown under Active) -->
        <div class="adm-filter-bar" style="margin-bottom:16px" role="tablist" aria-label="Promotion status filters">
          ${['All', 'Active', 'Scheduled', 'Ended', 'Draft'].map(tab => {
      const isActive = tab === filter;
      return `
              <button type="button" class="btn sm ${isActive ? '' : 'o'}" data-action="set-promo-filter" data-filter="${tab}" role="tab" aria-selected="${isActive}">
                ${tab}
              </button>
            `;
    }).join('')}
        </div>

        <!-- Promotions Grid -->
        ${!allPromos.length ? `
          <div class="adm-m-card empty" style="text-align:center;padding:48px 24px">
            <h3 style="color:var(--green-d);margin-bottom:6px">No promotions yet</h3>
            <p class="mu sm" style="max-width:360px;margin:0 auto 18px">Create your first special offer to attract customers with percentage discounts, peso-off savings, or fixed-price treats.</p>
            <button class="btn" data-action="open-create-promo-modal">+ Create Promotion</button>
          </div>
        ` : !promotions.length ? `
          <div class="adm-m-card empty" style="text-align:center;padding:36px 20px">
            <h3 style="color:var(--green-d);margin-bottom:6px">No ${filter} promotions</h3>
            <p class="mu sm">There are no promotions in the "${filter}" category.</p>
            <button class="btn o sm" data-action="set-promo-filter" data-filter="All" style="margin-top:10px">View All Promotions</button>
          </div>
        ` : `
          <div class="adm-promo-grid">
            ${promotions.map(promo => {
      const status = StorageService.getPromotionStatus(promo);
      const isEnded = status === 'ended';
      const isPaused = status === 'paused';
      const isScheduled = status === 'scheduled';
      const isDraft = status === 'draft';
      const isActive = status === 'active';

      const statusClass = isActive ? 'ok' : (isPaused || isScheduled ? 'warn' : 'mu');
      const statusLabel = isActive ? 'Active' : (isPaused ? 'Paused' : (isScheduled ? 'Scheduled' : (isEnded ? 'Ended' : 'Draft')));

      const discountSummary = StorageService.getPromotionDiscountSummary(promo);
      const dateRange = StorageService.formatPromotionDateRange(promo);
      const isMenuOpen = AdminState.promoCardMenuOpenId === promo.id;

      return `
                <div class="adm-promo-card ${isEnded ? 'ended-card' : ''} ${isMenuOpen ? 'is-menu-open' : ''}" id="promo-card-${promo.id}">
                  <!-- Banner Image or Color Header -->
                  <div class="adm-promo-banner ${promoBannerClass(promo)}">
                    ${renderPromoBannerContent(promo, { imgClass: 'adm-promo-banner-img', textTag: 'h3' })}
                  </div>

                  <div class="adm-promo-body">
                    <div class="adm-promo-header-row">
                      <h3 class="adm-promo-title">${esc(promo.title)}</h3>
                      <span class="chip sm ${statusClass}">${statusLabel}</span>
                    </div>

                    <div class="adm-promo-summary">${esc(discountSummary)}</div>
                    <div class="adm-promo-dates">${esc(dateRange)}</div>

                    <div class="adm-promo-footer">
                      <label class="adm-live-toggle" for="live-toggle-${promo.id}">
                        <input type="checkbox" id="live-toggle-${promo.id}" data-action="toggle-promo-live" data-id="${promo.id}" ${promo.active ? 'checked' : ''}>
                        <span>Live</span>
                      </label>

                      <div style="display:flex;align-items:center;gap:6px">
                        <button type="button" class="btn o sm" data-action="open-edit-promo-modal" data-id="${promo.id}">
                          Edit
                        </button>

                        <div class="adm-overflow-wrap">
                          <button type="button" class="btn-icon adm-overflow-trigger" data-action="toggle-promo-menu" data-id="${promo.id}" aria-label="More options for ${esc(promo.title)}" aria-haspopup="true" aria-expanded="${isMenuOpen}">
                            ⋯
                          </button>
                          ${isMenuOpen ? `
                            <div class="adm-overflow-menu" role="menu">
                              <button type="button" role="menuitem" data-action="open-edit-promo-modal" data-id="${promo.id}">
                                Edit
                              </button>
                              <button type="button" role="menuitem" data-action="duplicate-promo" data-id="${promo.id}">
                                Duplicate
                              </button>
                              <button type="button" role="menuitem" class="danger" data-action="delete-promo" data-id="${promo.id}">
                                Delete
                              </button>
                            </div>
                          ` : ''}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              `;
    }).join('')}
          </div>
        `}
      ` : renderAllProductsPromoView()}

      <!-- Create / Edit Promotion Modal Dialog -->
      ${renderPromotionModal()}
    `;
  },

  fb() {
    const ratingFilter = AdminState.reviewFilter;
    const list = StorageService.getFeedback(ratingFilter);
    const avg = StorageService.getAverageRating();
    const count = StorageService.getFeedback().length;

    return `
      <div class="adm-page-header">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px">
          <h2>Customer Reviews</h2>
        </div>
        <p>Verified ratings and feedback from shoppers.</p>
      </div>

      <!-- Rating Summary Card -->
      <div class="adm-m-card" style="background:var(--status-low-bg);border-color:#F5DE9C;text-align:center;padding:20px">
        <b style="font-size:36px;color:var(--status-low-ink)">${avg} ★</b>
        <div class="mu sm" style="font-weight:700;margin-top:4px;color:var(--status-low-ink)">Average store rating from ${count} review${count === 1 ? '' : 's'}</div>
      </div>

      <!-- Rating Filters -->
      <div class="adm-filter-bar" style="margin-bottom:14px">
        ${[0, 5, 4, 3, 2, 1].map(r => `
          <button class="btn sm ${r === ratingFilter ? '' : 'o'}" data-action="set-review-filter" data-rating="${r}" style="font-size:12px;padding:7px 14px">
            ${r ? r + ' ★' : 'All'}
          </button>`).join('')}
      </div>

      <!-- Reviews List -->
      <div class="adm-reviews-list">
        ${list.length ? list.map(f => `
          <div class="adm-m-card">
            <div class="adm-m-card-header" style="flex-wrap:wrap;gap:6px">
              <b style="font-size:15px">${esc(f.who)}</b>
              <span style="color:var(--status-low-ink)">${stars(f.r)}</span>
            </div>
            <p style="margin:6px 0 0;font-size:14px;color:var(--ink-soft);line-height:1.5">${esc(f.t)}</p>
          </div>`).join('')
        : '<div class="adm-m-card empty"><p class="mu">No reviews found for this rating.</p></div>'
      }
      </div>
    `;
  },

  menu() {
    const lowCount = StorageService.getProducts().filter(StorageService.isLowStock).length;
    const dailySales = StorageService.getSales('Daily');
    const todaySales = dailySales.length ? dailySales[dailySales.length - 1][1] : 0;
    const storeClock = StorageService.getStoreClock();
    const storeStatus = StorageService.getStoreStatus();

    return `
      <div class="fb-menu-page">
        <div class="fb-profile-card">
          <img src="${APP_LOGO_SVG}" alt="Country Lemons Store">
          <div>
            <h3 style="margin:0;font-size:17px;color:var(--ink)">Country Lemons Store Manager</h3>
            <span class="mu sm">Store Owner Session · ${esc(storeStatus.statusLabel)}</span>
          </div>
        </div>

        ${renderAdminStoreControlCard(true)}

        <div class="fb-shortcuts-title">All Admin Shortcuts</div>
        <div class="fb-shortcuts-grid">
          <button class="fb-shortcut-card" data-action="go-tab" data-tab="inv">
            <b>Inventory</b>
            <span>${lowCount > 0 ? `<span style="color:var(--status-bad-ink);font-weight:700">${lowCount} low stock</span>` : 'All healthy'}</span>
          </button>

          <button class="fb-shortcut-card" data-action="go-tab" data-tab="sales">
            <b>Sales Reports</b>
            <span>Today: ${php(todaySales)}</span>
          </button>

          <button class="fb-shortcut-card" data-action="go-tab" data-tab="promo">
            <b>Promotions</b>
            <span>Discounts &amp; Deals</span>
          </button>

          <button class="fb-shortcut-card" data-action="go-tab" data-tab="fb">
            <b>Customer Reviews</b>
            <span>${StorageService.getAverageRating()} ★</span>
          </button>

          <button class="fb-shortcut-card" data-action="go-tab" data-tab="sched">
            <b>Kitchen Schedule</b>
            <span>Clock: ${formatTime(storeClock)}</span>
          </button>
        </div>
      </div>
    `;
  }
};

/* ==========================================================================
   PRODUCTS CATALOG HELPERS & UNIFIED ADD/EDIT MODAL
   ========================================================================== */

function getProductCatalogStatus(p) {
  if (!p.avail) {
    return { key: 'hidden', label: 'Hidden', chipClass: 'adm-status-hidden' };
  }
  if (p.stock === 0) {
    return { key: 'out', label: 'Out of stock', chipClass: 'adm-status-out' };
  }
  if (p.stock <= (p.min || 10)) {
    return { key: 'low', label: 'Low stock', chipClass: 'adm-status-low' };
  }
  return { key: 'in', label: 'In stock', chipClass: 'adm-status-in' };
}

function renderProductCard(p) {
  const status = getProductCatalogStatus(p);
  const promoInfo = StorageService.getProductPromoInfo(p);
  const isMenuOpen = AdminState.prodCardMenuOpenId === p.id;
  const isLow = p.stock > 0 && p.stock <= (p.min || 10);

  return `
    <div class="adm-prods-card ${p.stock === 0 ? 'is-out-of-stock' : ''} ${!p.avail ? 'is-hidden' : ''}" data-id="${p.id}">
      <!-- Card Head: Thumbnail, Meta, Status -->
      <div class="adm-prods-card-head">
        <div class="adm-prods-thumb-wrap">
          ${renderProductArt(p, 'adm-prods-thumb')}
        </div>
        <div class="adm-prods-card-meta">
          <div class="adm-prods-card-title-row">
            <h3 class="adm-prods-name" title="${esc(p.n)}">${esc(p.n)}</h3>
            <span class="adm-prods-status-tag ${status.chipClass}">${status.label}</span>
          </div>
          <div class="adm-prods-tags-row">
            <span class="adm-prods-cat-pill">${esc(p.cat)}</span>
            ${promoInfo.hasPromo ? `<span class="adm-prods-promo-pill">${esc(promoInfo.badgeText)}</span>` : ''}
          </div>
        </div>
      </div>

      <!-- Thin Divider -->
      <div class="adm-prods-card-divider" aria-hidden="true"></div>

      <!-- Price & Stock Row -->
      <div class="adm-prods-metrics-grid">
        <div class="adm-prods-metric">
          <label class="adm-prods-metric-label" for="p-price-${p.id}">Price</label>
          <div class="adm-prods-input-box">
            <span class="adm-prods-currency" aria-hidden="true">₱</span>
            <input type="number" 
              id="p-price-${p.id}" 
              class="adm-prods-num-input" 
              min="0" 
              step="1" 
              value="${p.price}" 
              data-action="inline-price" 
              data-id="${p.id}" 
              data-original-val="${p.price}" 
              aria-label="Price in Pesos for ${esc(p.n)}" 
              inputmode="numeric">
          </div>
          <div class="adm-prods-metric-sub">
            <div class="adm-prods-feedback" id="feedback-price-${p.id}" aria-live="polite"></div>
          </div>
        </div>

        <div class="adm-prods-metric">
          <label class="adm-prods-metric-label" for="p-stock-${p.id}">Stock</label>
          <div class="adm-prods-stepper-box">
            <button type="button" 
              class="adm-prods-step-btn dec" 
              data-action="step-stock-dec" 
              data-id="${p.id}" 
              aria-label="Decrease stock of ${esc(p.n)}">−</button>
            <input type="number" 
              id="p-stock-${p.id}" 
              class="adm-prods-num-input stock" 
              min="0" 
              step="1" 
              value="${p.stock}" 
              data-action="inline-stock" 
              data-id="${p.id}" 
              data-original-val="${p.stock}" 
              aria-label="Stock quantity for ${esc(p.n)}" 
              inputmode="numeric">
            <button type="button" 
              class="adm-prods-step-btn inc" 
              data-action="step-stock-inc" 
              data-id="${p.id}" 
              aria-label="Increase stock of ${esc(p.n)}">+</button>
          </div>
          <div class="adm-prods-metric-sub">
            <span class="adm-prods-min-hint ${isLow ? 'low' : ''}">Min ${p.min || 10}</span>
            <div class="adm-prods-feedback" id="feedback-stock-${p.id}" aria-live="polite"></div>
          </div>
        </div>
      </div>

      <!-- Card Footer: Visibility (Left) + Actions (Right) -->
      <div class="adm-prods-card-footer">
        <div class="adm-prods-footer-vis">
          <button type="button" 
            role="switch" 
            id="vis-toggle-${p.id}"
            class="adm-switch ${p.avail ? 'on' : ''}" 
            aria-checked="${Boolean(p.avail)}" 
            data-action="toggle-avail" 
            data-id="${p.id}" 
            aria-label="Toggle customer visibility for ${esc(p.n)}">
            <span class="adm-switch-thumb"></span>
          </button>
          <label class="adm-vis-inline-label" for="vis-toggle-${p.id}">Visible</label>
        </div>

        <div class="adm-prods-footer-actions">
          <button type="button" class="adm-prods-btn-edit" data-action="open-edit-modal" data-id="${p.id}">
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
            <span>Edit</span>
          </button>

          <div class="adm-prods-menu-wrap">
            <button type="button" 
              class="adm-prods-menu-trigger ${isMenuOpen ? 'active' : ''}" 
              data-action="toggle-prod-menu" 
              data-id="${p.id}" 
              aria-label="More options for ${esc(p.n)}" 
              aria-haspopup="true" 
              aria-expanded="${isMenuOpen}">
              ⋯
            </button>
            ${isMenuOpen ? `
              <div class="adm-prods-dropdown-menu" role="menu">
                <button type="button" class="adm-prods-menu-item danger" role="menuitem" data-action="delete-prod" data-id="${p.id}">
                  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
                  <span>Delete product</span>
                </button>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderProductListRow(p) {
  const status = getProductCatalogStatus(p);
  const promoInfo = StorageService.getProductPromoInfo(p);
  const isMenuOpen = AdminState.prodCardMenuOpenId === p.id;
  const isExpanded = AdminState.prodExpandedRowId === p.id;
  const isLow = p.stock > 0 && p.stock <= (p.min || 10);

  return `
    <div class="adm-prods-list-row ${p.stock === 0 ? 'is-out-of-stock' : ''} ${!p.avail ? 'is-hidden' : ''} ${isExpanded ? 'is-expanded' : ''}" data-id="${p.id}" role="row">
      <!-- Row Main Header (Mobile collapsed row / Desktop Col 1 & 5) -->
      <div class="adm-prods-list-row-main" 
        role="button" 
        tabindex="0" 
        aria-expanded="${isExpanded}" 
        aria-controls="list-panel-${p.id}" 
        data-action="toggle-list-row" 
        data-id="${p.id}"
        aria-label="${esc(p.n)}, ₱${p.price}, ${p.stock} in stock, ${status.label}">
        
        <!-- Col 1: Product Info -->
        <div class="adm-prods-list-col-info">
          <div class="adm-prods-list-thumb">
            ${renderProductArt(p, 'adm-prods-thumb')}
          </div>
          <div class="adm-prods-list-details">
            <h4 class="adm-prods-list-name" title="${esc(p.n)}">${esc(p.n)}</h4>
            
            <!-- Desktop Tags (hidden on mobile collapsed) -->
            <div class="adm-prods-tags-row adm-prods-desktop-tags">
              <span class="adm-prods-cat-pill">${esc(p.cat)}</span>
              ${promoInfo.hasPromo ? `<span class="adm-prods-promo-pill">${esc(promoInfo.badgeText)}</span>` : ''}
            </div>

            <!-- Mobile Summary Line (₱49 · 40 in stock + status + promo) -->
            <div class="adm-prods-list-summary-line">
              <span class="adm-prods-summary-stats" id="list-summary-stats-${p.id}">₱${p.price} · ${p.stock} in stock</span>
              <span class="adm-prods-status-tag ${status.chipClass} sm-status">${status.label}</span>
              ${promoInfo.hasPromo ? `<span class="adm-prods-promo-pill promo-pill-compact">${esc(promoInfo.badgeText)}</span>` : ''}
            </div>
          </div>
        </div>

        <!-- Col 5: Visible Switch -->
        <div class="adm-prods-list-col-vis">
          <button type="button" 
            role="switch" 
            id="list-vis-${p.id}"
            class="adm-switch ${p.avail ? 'on' : ''}" 
            aria-checked="${Boolean(p.avail)}" 
            data-action="toggle-avail" 
            data-id="${p.id}" 
            aria-label="Toggle customer visibility for ${esc(p.n)}">
            <span class="adm-switch-thumb"></span>
          </button>
        </div>

        <!-- Mobile Chevron Button -->
        <div class="adm-prods-list-col-chevron" aria-hidden="true">
          <svg class="adm-prods-row-chevron" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"/></svg>
        </div>
      </div>

      <!-- Expandable Panel (Mobile drawer / Desktop Cols 2, 3, 4, 6) -->
      <div class="adm-prods-list-panel" id="list-panel-${p.id}" role="region" aria-label="Details and editing for ${esc(p.n)}">
        <div class="adm-prods-list-panel-inner">
          
          <!-- Mobile Drawer Tags (hidden on desktop) -->
          <div class="adm-prods-tags-row adm-prods-mobile-drawer-tags">
            <span class="adm-prods-cat-pill">${esc(p.cat)}</span>
            ${promoInfo.hasPromo ? `<span class="adm-prods-promo-pill">${esc(promoInfo.badgeText)}</span>` : ''}
          </div>

          <!-- Col 2: Price Input -->
          <div class="adm-prods-list-col-price">
            <label class="adm-prods-metric-label list-metric-label" for="list-price-${p.id}">Price</label>
            <div class="adm-prods-input-box">
              <span class="adm-prods-currency" aria-hidden="true">₱</span>
              <input type="number" 
                id="list-price-${p.id}" 
                class="adm-prods-num-input" 
                min="0" 
                step="1" 
                value="${p.price}" 
                data-action="inline-price" 
                data-id="${p.id}" 
                data-original-val="${p.price}" 
                aria-label="Price in Pesos for ${esc(p.n)}" 
                inputmode="numeric">
            </div>
            <div class="adm-prods-metric-sub">
              <div class="adm-prods-feedback" id="feedback-list-price-${p.id}" aria-live="polite"></div>
            </div>
          </div>

          <!-- Col 3: Stock Stepper -->
          <div class="adm-prods-list-col-stock">
            <label class="adm-prods-metric-label list-metric-label" for="list-stock-${p.id}">Stock</label>
            <div class="adm-prods-stepper-box">
              <button type="button" 
                class="adm-prods-step-btn dec" 
                data-action="step-stock-dec" 
                data-id="${p.id}" 
                aria-label="Decrease stock of ${esc(p.n)}">−</button>
              <input type="number" 
                id="list-stock-${p.id}" 
                class="adm-prods-num-input stock" 
                min="0" 
                step="1" 
                value="${p.stock}" 
                data-action="inline-stock" 
                data-id="${p.id}" 
                data-original-val="${p.stock}" 
                aria-label="Stock quantity for ${esc(p.n)}" 
                inputmode="numeric">
              <button type="button" 
                class="adm-prods-step-btn inc" 
                data-action="step-stock-inc" 
                data-id="${p.id}" 
                aria-label="Increase stock of ${esc(p.n)}">+</button>
            </div>
            <div class="adm-prods-metric-sub">
              <span class="adm-prods-min-hint ${isLow ? 'low' : ''}">Min ${p.min || 10}</span>
              <div class="adm-prods-feedback" id="feedback-list-stock-${p.id}" aria-live="polite"></div>
            </div>
          </div>

          <!-- Col 4: Status (visible on desktop) -->
          <div class="adm-prods-list-col-status">
            <span class="adm-prods-status-tag ${status.chipClass}">${status.label}</span>
          </div>

          <!-- Col 6: Actions (Edit + ⋯) -->
          <div class="adm-prods-list-col-actions">
            <button type="button" class="adm-prods-btn-edit" data-action="open-edit-modal" data-id="${p.id}">
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
              <span>Edit</span>
            </button>

            <div class="adm-prods-menu-wrap">
              <button type="button" 
                class="adm-prods-menu-trigger ${isMenuOpen ? 'active' : ''}" 
                data-action="toggle-prod-menu" 
                data-id="${p.id}" 
                aria-label="More options for ${esc(p.n)}" 
                aria-haspopup="true" 
                aria-expanded="${isMenuOpen}">
                ⋯
              </button>
              ${isMenuOpen ? `
                <div class="adm-prods-dropdown-menu" role="menu">
                  <button type="button" class="adm-prods-menu-item danger" role="menuitem" data-action="delete-prod" data-id="${p.id}">
                    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
                    <span>Delete product</span>
                  </button>
                </div>
              ` : ''}
            </div>
          </div>

        </div>
      </div>
    </div>
  `;
}

function updateCatalogCardDOM(productId) {
  const p = StorageService.getProductById(productId);
  if (!p) return;
  const statusInfo = getProductCatalogStatus(p);
  const isLow = p.stock > 0 && p.stock <= (p.min || 10);

  // 1. Update Cards view card if present
  const card = document.querySelector(`.adm-prods-card[data-id="${p.id}"]`);
  if (card) {
    card.classList.toggle('is-out-of-stock', p.stock === 0);
    card.classList.toggle('is-hidden', !p.avail);

    const statusTag = card.querySelector('.adm-prods-status-tag');
    if (statusTag) {
      statusTag.className = `adm-prods-status-tag ${statusInfo.chipClass}`;
      statusTag.textContent = statusInfo.label;
    }

    const switchBtn = card.querySelector(`button[role="switch"]#vis-toggle-${p.id}`);
    if (switchBtn) {
      switchBtn.setAttribute('aria-checked', String(Boolean(p.avail)));
      switchBtn.classList.toggle('on', Boolean(p.avail));
    }

    const minHint = card.querySelector('.adm-prods-min-hint');
    if (minHint) {
      minHint.classList.toggle('low', isLow);
    }
  }

  // 2. Update List view row if present
  const row = document.querySelector(`.adm-prods-list-row[data-id="${p.id}"]`);
  if (row) {
    row.classList.toggle('is-out-of-stock', p.stock === 0);
    row.classList.toggle('is-hidden', !p.avail);

    // Update all status tags in the row (desktop column + mobile summary tag)
    const statusTags = row.querySelectorAll('.adm-prods-status-tag');
    statusTags.forEach(st => {
      st.className = `adm-prods-status-tag ${statusInfo.chipClass} ${st.classList.contains('sm-status') ? 'sm-status' : ''}`;
      st.textContent = statusInfo.label;
    });

    // Update mobile summary text line: ₱${p.price} · ${p.stock} in stock
    const summaryStats = row.querySelector(`#list-summary-stats-${p.id}`);
    if (summaryStats) {
      summaryStats.textContent = `₱${p.price} · ${p.stock} in stock`;
    }

    const switchBtn = row.querySelector(`button[role="switch"]#list-vis-${p.id}`);
    if (switchBtn) {
      switchBtn.setAttribute('aria-checked', String(Boolean(p.avail)));
      switchBtn.classList.toggle('on', Boolean(p.avail));
    }

    const rowMinHint = row.querySelector('.adm-prods-min-hint');
    if (rowMinHint) {
      rowMinHint.classList.toggle('low', isLow);
    }
  }

  // 3. Update summary and filter chips
  updateCatalogSummaryAndChipsDOM();
}

function updateCatalogSummaryAndChipsDOM() {
  const allProds = StorageService.getProducts();
  const total = allProds.length;
  const lowCount = allProds.filter(p => p.stock > 0 && p.stock <= (p.min || 10)).length;
  const outCount = allProds.filter(p => p.stock === 0).length;
  const hiddenCount = allProds.filter(p => !p.avail).length;
  const lemonadeCount = allProds.filter(p => p.cat === 'Lemonade').length;
  const cakeCount = allProds.filter(p => p.cat === 'Cake').length;

  const summaryEl = document.getElementById('prod-summary-line');
  if (summaryEl) {
    summaryEl.textContent = `${total} product${total === 1 ? '' : 's'} · ${lowCount} low stock · ${outCount} out of stock`;
  }

  const setChip = (key, count) => {
    const el = document.querySelector(`[data-chip-count="${key}"]`);
    if (el) el.textContent = count;
  };
  setChip('All', total);
  setChip('Lemonade', lemonadeCount);
  setChip('Cake', cakeCount);
  setChip('Low stock', lowCount);
  setChip('Out of stock', outCount);
  setChip('Hidden', hiddenCount);
}

function showInlineFeedback(elementId, msg, isError = false) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.innerHTML = `<span class="adm-prods-feedback-msg ${isError ? 'error' : 'saved'}">${esc(msg)}</span>`;
  clearTimeout(el._feedbackTimer);
  el._feedbackTimer = setTimeout(() => {
    el.innerHTML = '';
  }, isError ? 2800 : 2000);
}

function handleInlinePriceBlurOrEnter(input) {
  if (!input) return;
  const id = Number(input.dataset.id);
  const origVal = Number(input.dataset.originalVal);
  const rawStr = String(input.value || '').trim();
  const num = Number(rawStr);

  const feedbackId = input.id.startsWith('list-') ? `feedback-list-price-${id}` : `feedback-price-${id}`;

  if (rawStr === '' || isNaN(num) || num < 0 || !Number.isInteger(num)) {
    showInlineFeedback(feedbackId, 'Price must be an integer ≥ 0', true);
    input.value = origVal;
    return;
  }

  if (num !== origVal) {
    StorageService.updateProduct(id, { price: num });
    input.dataset.originalVal = num;
    showInlineFeedback(feedbackId, '✓ Saved', false);

    const otherInput = document.getElementById(input.id.startsWith('list-') ? `p-price-${id}` : `list-price-${id}`);
    if (otherInput) {
      otherInput.value = num;
      otherInput.dataset.originalVal = num;
    }

    updateCatalogCardDOM(id);
  }
}

function handleInlineStockBlurOrEnter(input) {
  if (!input) return;
  const id = Number(input.dataset.id);
  const origVal = Number(input.dataset.originalVal);
  const rawStr = String(input.value || '').trim();
  const num = Number(rawStr);

  const feedbackId = input.id.startsWith('list-') ? `feedback-list-stock-${id}` : `feedback-stock-${id}`;

  if (rawStr === '' || isNaN(num) || num < 0 || !Number.isInteger(num)) {
    showInlineFeedback(feedbackId, 'Stock must be an integer ≥ 0', true);
    input.value = origVal;
    return;
  }

  if (num !== origVal) {
    StorageService.updateProduct(id, { stock: num });
    input.dataset.originalVal = num;
    showInlineFeedback(feedbackId, '✓ Saved', false);

    const otherInput = document.getElementById(input.id.startsWith('list-') ? `p-stock-${id}` : `list-stock-${id}`);
    if (otherInput) {
      otherInput.value = num;
      otherInput.dataset.originalVal = num;
    }

    updateCatalogCardDOM(id);
  }
}

function handleStockStep(id, delta) {
  const p = StorageService.getProductById(id);
  if (!p) return;
  if (delta < 0 && p.stock <= 0) return;
  const newStock = Math.max(0, p.stock + delta);
  StorageService.updateProduct(id, { stock: newStock });

  const cardInput = document.getElementById(`p-stock-${id}`);
  if (cardInput) {
    cardInput.value = newStock;
    cardInput.dataset.originalVal = newStock;
    showInlineFeedback(`feedback-stock-${id}`, '✓ Saved', false);
  }
  const listInput = document.getElementById(`list-stock-${id}`);
  if (listInput) {
    listInput.value = newStock;
    listInput.dataset.originalVal = newStock;
    showInlineFeedback(`feedback-list-stock-${id}`, '✓ Saved', false);
  }

  updateCatalogCardDOM(id);
}

function handleToggleAvail(id) {
  const p = StorageService.getProductById(id);
  if (!p) return;
  const newAvail = !p.avail;
  StorageService.updateProduct(id, { avail: newAvail });
  updateCatalogCardDOM(id);
  toast(`${p.n} is now ${newAvail ? 'visible to customers' : 'hidden from customers'}`);
}

/* ==========================================================================
   UNIFIED ADD / EDIT PRODUCT MODAL CONTROLLER
   ========================================================================== */

function syncProductModalInputsFromDOM(cardEl) {
  if (!AdminState.productModalData || !cardEl) return;
  const nameEl = cardEl.querySelector('#edit-prod-name');
  if (nameEl) AdminState.productModalData.name = nameEl.value;

  const catEl = cardEl.querySelector('#edit-prod-cat');
  if (catEl) AdminState.productModalData.cat = catEl.value;

  const priceEl = cardEl.querySelector('#edit-prod-price');
  if (priceEl) AdminState.productModalData.price = priceEl.value;

  const stockEl = cardEl.querySelector('#edit-prod-stock');
  if (stockEl) AdminState.productModalData.stock = stockEl.value;

  const minEl = cardEl.querySelector('#edit-prod-min');
  if (minEl) AdminState.productModalData.min = minEl.value;

  const descEl = cardEl.querySelector('#edit-prod-desc');
  if (descEl) AdminState.productModalData.desc = descEl.value;

  const promoTypeEl = cardEl.querySelector('#edit-prod-promo-type');
  if (promoTypeEl) AdminState.productModalData.promoType = promoTypeEl.value;

  const promoValEl = cardEl.querySelector('#edit-prod-promo-val');
  if (promoValEl) AdminState.productModalData.promoVal = promoValEl.value;
}

function isProductModalDirty() {
  const d = AdminState.productModalData;
  if (!d) return false;
  const host = $('#product-modal');
  if (host) syncProductModalInputsFromDOM(host.querySelector('.adm-prod-modal-card'));
  const orig = d.original || {};
  return (
    String(d.name || '').trim() !== String(orig.name || '').trim() ||
    String(d.cat || '') !== String(orig.cat || '') ||
    String(d.price !== undefined ? d.price : '') !== String(orig.price !== undefined ? orig.price : '') ||
    String(d.stock !== undefined ? d.stock : '') !== String(orig.stock !== undefined ? orig.stock : '') ||
    String(d.min !== undefined ? d.min : '') !== String(orig.min !== undefined ? orig.min : '') ||
    String(d.desc || '').trim() !== String(orig.desc || '').trim() ||
    String(d.image || '') !== String(orig.image || '') ||
    String(d.promoType || '') !== String(orig.promoType || '') ||
    String(d.promoVal || '') !== String(orig.promoVal || '')
  );
}

function renderProductModal() {
  const d = AdminState.productModalData;
  if (!d) return '';
  const isNew = Boolean(d.isNew);
  const title = isNew ? 'Add product' : `Edit product: ${esc(d.name || 'Product')}`;
  const errors = d.errors || {};

  const mockP = {
    id: d.productId || 1,
    cat: d.cat || 'Lemonade',
    n: d.name || 'Product',
    image: d.image || null
  };

  return `
    <div class="adm-prod-modal-card" role="dialog" aria-modal="true" aria-labelledby="product-modal-title">
      <div class="adm-prod-modal-head">
        <h2 class="adm-prod-modal-title" id="product-modal-title">${title}</h2>
        <button type="button" class="adm-prod-modal-close" data-action="modal-close-prod" aria-label="Close modal">×</button>
      </div>

      <div class="adm-prod-modal-body">
        <div class="adm-prod-modal-grid">
          <!-- Left Column: Primary Details -->
          <div class="adm-prod-modal-col adm-modal-scroll-col">
            <!-- Section: Basic info -->
            <div class="adm-modal-section">
              <h3 class="adm-modal-section-title">Basic info</h3>
              
              <div class="adm-form-field ${errors.name ? 'has-error' : ''}">
                <label class="adm-form-label" for="edit-prod-name">Product Name <span class="req">*</span></label>
                <input type="text" id="edit-prod-name" class="adm-form-input" value="${esc(d.name || '')}" placeholder="e.g. Honey Lemonade" required>
                ${errors.name ? `<div class="adm-form-error" role="alert">${esc(errors.name)}</div>` : ''}
              </div>

              <div class="adm-form-field" style="margin-top:12px">
                <label class="adm-form-label" for="edit-prod-cat">Category</label>
                <select id="edit-prod-cat" class="adm-form-select">
                  <option value="Lemonade" ${d.cat === 'Lemonade' ? 'selected' : ''}>Lemonade</option>
                  <option value="Cake" ${d.cat === 'Cake' ? 'selected' : ''}>Cake</option>
                </select>
              </div>
            </div>

            <!-- Section: Pricing and stock -->
            <div class="adm-modal-section" style="margin-top:18px">
              <h3 class="adm-modal-section-title">Pricing and stock</h3>

              <div class="adm-form-row">
                <div class="adm-form-field ${errors.price ? 'has-error' : ''}">
                  <label class="adm-form-label" for="edit-prod-price">Price (₱) <span class="req">*</span></label>
                  <input type="number" id="edit-prod-price" class="adm-form-input" min="0" step="1" value="${d.price !== undefined && d.price !== '' ? d.price : ''}" placeholder="49" inputmode="numeric" required>
                  ${errors.price ? `<div class="adm-form-error" role="alert">${esc(errors.price)}</div>` : ''}
                </div>

                <div class="adm-form-field ${errors.stock ? 'has-error' : ''}">
                  <label class="adm-form-label" for="edit-prod-stock">Current Stock <span class="req">*</span></label>
                  <input type="number" id="edit-prod-stock" class="adm-form-input" min="0" step="1" value="${d.stock !== undefined && d.stock !== '' ? d.stock : '0'}" placeholder="20" inputmode="numeric">
                  ${errors.stock ? `<div class="adm-form-error" role="alert">${esc(errors.stock)}</div>` : ''}
                </div>
              </div>

              <div class="adm-form-row" style="margin-top:12px">
                <div class="adm-form-field ${errors.min ? 'has-error' : ''}">
                  <label class="adm-form-label" for="edit-prod-min">Safety Min <span class="opt">(Low Alert)</span></label>
                  <input type="number" id="edit-prod-min" class="adm-form-input" min="1" step="1" value="${d.min !== undefined && d.min !== '' ? d.min : '10'}" placeholder="10" inputmode="numeric">
                  ${errors.min ? `<div class="adm-form-error" role="alert">${esc(errors.min)}</div>` : ''}
                </div>
                <div class="adm-form-field" style="visibility:hidden;pointer-events:none" aria-hidden="true">
                  <label class="adm-form-label">&nbsp;</label>
                  <input class="adm-form-input" tabindex="-1">
                </div>
              </div>

              <div class="adm-form-field" style="margin-top:12px">
                <label class="adm-form-label" for="edit-prod-desc">Description <span class="opt">(Optional)</span></label>
                <textarea id="edit-prod-desc" class="adm-form-textarea" rows="3" placeholder="Brief flavor notes, ingredients, or serving details...">${esc(d.desc || '')}</textarea>
              </div>
            </div>
          </div>

          <!-- Right Column: Photo & Quick Promotion -->
          <div class="adm-prod-modal-col adm-modal-sticky-col">
            <!-- Section: Photo -->
            <div class="adm-modal-section">
              <h3 class="adm-modal-section-title">Photo</h3>
              <div class="adm-modal-photo-box">
                <div class="adm-modal-photo-preview">
                  <div class="adm-modal-photo-thumb">
                    ${renderProductArt(mockP)}
                  </div>
                  <div class="adm-modal-photo-info">
                    <span class="adm-modal-photo-title">${d.image ? 'Custom Photo' : 'Default Artwork'}</span>
                    <span class="adm-modal-photo-subtitle">${d.image ? 'Uploaded image active' : 'Fallback vector illustration'}</span>
                  </div>
                </div>
                <div class="adm-modal-photo-actions">
                  <label class="adm-upload-btn-label">
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z"/></svg>
                    <span>Upload photo</span>
                    <input type="file" id="input-product-photo" accept="image/*">
                  </label>
                  ${d.image ? `
                    <button type="button" class="adm-modal-btn-reset-art" data-action="modal-reset-art">Use default artwork</button>
                  ` : ''}
                </div>
                <span class="mu sm" style="font-size:11px">Supported: JPG, PNG, WebP (max 2 MB)</span>
              </div>
            </div>

            <!-- Section: Promotion -->
            <div class="adm-modal-section" style="margin-top:18px">
              <h3 class="adm-modal-section-title">Promotion</h3>
              <div class="adm-modal-promo-box">
                <div class="adm-modal-promo-head">
                  <span class="adm-modal-promo-title">Quick promotion</span>
                  ${d.promoType && d.promoVal > 0 ? `<span class="adm-prods-promo-pill">${d.promoType === 'pct' ? d.promoVal + '% off' : (d.promoType === 'off' ? '₱' + d.promoVal + ' off' : '₱' + d.promoVal + ' fixed')}</span>` : '<span class="mu sm">No discount</span>'}
                </div>
                <p class="adm-modal-promo-desc">Set a dedicated discount directly on this item, synced with the promotions engine.</p>

                <div class="adm-form-row">
                  <div class="adm-form-field">
                    <label class="adm-form-label" for="edit-prod-promo-type">Discount Type</label>
                    <select id="edit-prod-promo-type" class="adm-form-select">
                      <option value="" ${!d.promoType ? 'selected' : ''}>No discount</option>
                      <option value="pct" ${d.promoType === 'pct' ? 'selected' : ''}>% off</option>
                      <option value="off" ${d.promoType === 'off' ? 'selected' : ''}>₱ off</option>
                      <option value="fix" ${d.promoType === 'fix' ? 'selected' : ''}>Fixed price</option>
                    </select>
                  </div>

                  <div class="adm-form-field ${errors.promoVal ? 'has-error' : ''}">
                    <label class="adm-form-label" for="edit-prod-promo-val">Discount Value</label>
                    <input type="number" id="edit-prod-promo-val" class="adm-form-input" min="1" step="1" value="${d.promoVal || ''}" placeholder="e.g. 20" inputmode="numeric">
                    ${errors.promoVal ? `<div class="adm-form-error" role="alert">${esc(errors.promoVal)}</div>` : ''}
                  </div>
                </div>

                <div style="margin-top:6px">
                  <button type="button" class="adm-modal-promo-link" data-action="manage-promotions">Manage all promotions →</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="adm-prod-modal-foot">
        <button type="button" class="btn o" data-action="modal-close-prod">Cancel</button>
        <button type="button" class="btn" data-action="modal-save-prod">Save</button>
      </div>
    </div>
  `;
}

function refreshProductModal() {
  const host = $('#product-modal');
  if (!host || !AdminState.productModalData) return;
  const oldCard = host.querySelector('.adm-prod-modal-card');
  if (!oldCard) {
    host.innerHTML = renderProductModal();
    host.style.display = 'grid';
    return;
  }

  // 1. Preserve unsaved DOM inputs
  syncProductModalInputsFromDOM(oldCard);

  // 2. Save scroll positions
  const cardTop = oldCard.scrollTop;
  const bodyEl = oldCard.querySelector('.adm-prod-modal-body');
  const bodyTop = bodyEl ? bodyEl.scrollTop : 0;

  // 3. Save active element & caret
  const active = document.activeElement;
  let focusSel = null;
  let caret = null;
  if (active && oldCard.contains(active)) {
    if (active.id) focusSel = '#' + active.id;
    else if (active.dataset && active.dataset.action) {
      focusSel = `[data-action="${active.dataset.action}"]`;
    }
    try {
      if (typeof active.selectionStart === 'number') {
        caret = [active.selectionStart, active.selectionEnd];
      }
    } catch (err) { }
  }

  // 4. Render new modal markup
  const tmp = document.createElement('div');
  tmp.innerHTML = renderProductModal();
  const newCard = tmp.querySelector('.adm-prod-modal-card');
  if (!newCard) return;
  oldCard.innerHTML = newCard.innerHTML;

  // 5. Restore scroll
  oldCard.scrollTop = cardTop;
  const newBodyEl = oldCard.querySelector('.adm-prod-modal-body');
  if (newBodyEl) newBodyEl.scrollTop = bodyTop;

  // 6. Restore focus and caret
  if (focusSel) {
    const el = oldCard.querySelector(focusSel);
    if (el) {
      el.focus({ preventScroll: true });
      if (caret && caret[0] !== null) {
        try { el.setSelectionRange(caret[0], caret[1]); } catch (e) { }
      }
    }
  }
}

function openProductModal(productId = null) {
  AdminState.productModalOpenerBtn = document.activeElement;
  if (productId) {
    const p = StorageService.getProductById(productId);
    if (!p) return;
    const singlePromo = (StorageService._state.promotions || []).find(pr =>
      Array.isArray(pr.productIds) && pr.productIds.length === 1 && pr.productIds[0] === p.id
    );
    AdminState.productModalData = {
      isNew: false,
      productId: p.id,
      name: p.n,
      cat: p.cat || 'Lemonade',
      price: p.price,
      stock: p.stock,
      min: p.min || 10,
      desc: p.desc || '',
      image: p.image || null,
      promoType: singlePromo ? singlePromo.type : '',
      promoVal: singlePromo ? singlePromo.value : '',
      original: {
        name: p.n,
        cat: p.cat || 'Lemonade',
        price: p.price,
        stock: p.stock,
        min: p.min || 10,
        desc: p.desc || '',
        image: p.image || null,
        promoType: singlePromo ? singlePromo.type : '',
        promoVal: singlePromo ? singlePromo.value : ''
      },
      errors: {}
    };
  } else {
    AdminState.productModalData = {
      isNew: true,
      productId: null,
      name: '',
      cat: 'Lemonade',
      price: '',
      stock: 0,
      min: 10,
      desc: '',
      image: null,
      promoType: '',
      promoVal: '',
      original: {
        name: '',
        cat: 'Lemonade',
        price: '',
        stock: 0,
        min: 10,
        desc: '',
        image: null,
        promoType: '',
        promoVal: ''
      },
      errors: {}
    };
  }

  let host = $('#product-modal');
  if (!host) {
    host = document.createElement('div');
    host.id = 'product-modal';
    host.setAttribute('role', 'dialog');
    host.setAttribute('aria-modal', 'true');
    host.setAttribute('aria-labelledby', 'product-modal-title');
    document.body.appendChild(host);
  }
  host.innerHTML = renderProductModal();
  host.style.display = 'grid';
  document.body.classList.add('lock');

  setTimeout(() => {
    const firstInp = host.querySelector('#edit-prod-name');
    if (firstInp) firstInp.focus();
  }, 40);
}

function closeProductModal(force = false) {
  if (!AdminState.productModalData) return;
  if (!force && isProductModalDirty()) {
    ask('Discard unsaved changes to this product?', () => {
      closeProductModal(true);
    });
    return;
  }

  AdminState.productModalData = null;
  const host = $('#product-modal');
  if (host) {
    host.style.display = 'none';
    host.innerHTML = '';
  }
  document.body.classList.remove('lock');
  if (AdminState.productModalOpenerBtn && typeof AdminState.productModalOpenerBtn.focus === 'function') {
    AdminState.productModalOpenerBtn.focus();
  }
}

function saveProductModal() {
  const host = $('#product-modal');
  if (!host || !AdminState.productModalData) return;
  syncProductModalInputsFromDOM(host.querySelector('.adm-prod-modal-card'));
  const d = AdminState.productModalData;

  const errors = {};
  const nameTrim = String(d.name || '').trim();
  if (!nameTrim || nameTrim.length < 2) {
    errors.name = 'Please enter a product name (at least 2 characters).';
  }

  const priceNum = Number(d.price);
  if (d.price === '' || isNaN(priceNum) || priceNum < 0 || !Number.isInteger(priceNum)) {
    errors.price = 'Price must be a whole number ≥ 0.';
  }

  const stockNum = Number(d.stock);
  if (d.stock === '' || isNaN(stockNum) || stockNum < 0 || !Number.isInteger(stockNum)) {
    errors.stock = 'Stock must be a whole number ≥ 0.';
  }

  const minNum = Number(d.min);
  if (d.min === '' || isNaN(minNum) || minNum < 1 || !Number.isInteger(minNum)) {
    errors.min = 'Safety minimum must be a whole number ≥ 1.';
  }

  if (d.promoType) {
    const promoNum = Number(d.promoVal);
    if (!d.promoVal || isNaN(promoNum) || promoNum <= 0) {
      errors.promoVal = 'Please enter a discount value > 0.';
    }
  }

  if (Object.keys(errors).length > 0) {
    d.errors = errors;
    refreshProductModal();
    setTimeout(() => {
      const errField = host.querySelector('.has-error input, .has-error select');
      if (errField) errField.focus();
    }, 40);
    return;
  }

  try {
    let savedProduct = null;
    if (d.isNew) {
      savedProduct = StorageService.addProduct({
        n: nameTrim,
        cat: d.cat === 'Cake' ? 'Cake' : 'Lemonade',
        price: priceNum,
        stock: stockNum,
        min: minNum,
        desc: String(d.desc || '').trim(),
        image: d.image || null
      });
      toast(`Product "${nameTrim}" saved to catalog!`);
    } else {
      savedProduct = StorageService.updateProduct(d.productId, {
        n: nameTrim,
        cat: d.cat === 'Cake' ? 'Cake' : 'Lemonade',
        price: priceNum,
        stock: stockNum,
        min: minNum,
        desc: String(d.desc || '').trim(),
        image: d.image || null
      });
      toast(`Product "${nameTrim}" updated successfully!`);
    }

    const targetProdId = d.isNew ? savedProduct.id : d.productId;
    if (d.promoType && Number(d.promoVal) > 0) {
      StorageService.setProductPromotion(targetProdId, d.promoType, Number(d.promoVal));
    } else {
      StorageService.removeProductPromotion(targetProdId);
    }

    closeProductModal(true);
    renderAdminApp();
  } catch (err) {
    if (err && (err.name === 'QuotaExceededError' || err.message?.includes('quota'))) {
      toast('Storage full: Unable to save product photo. Please select a smaller photo.');
      d.errors = { photo: 'Storage limit reached. Please remove the photo or select a smaller image.' };
      refreshProductModal();
    } else {
      toast('Failed to save product: ' + (err.message || 'Unknown error'));
    }
  }
}

const renderEditProductModal = () => '';
const refreshEditProductModal = refreshProductModal;

/* ==========================================================================
   PROMOTION CREATE / EDIT MODAL & STOREFRONT LIVE PREVIEW
   ========================================================================== */
function validatePromotionModalData(data) {
  const errors = {};
  if (!data.title || data.title.trim().length < 2) {
    errors.title = 'Title is required (minimum 2 characters).';
  }
  if (!Array.isArray(data.productIds) || data.productIds.length === 0) {
    errors.products = 'Please select at least one product.';
  }
  const val = Number(data.value);
  if (isNaN(val) || val <= 0) {
    errors.value = 'Discount value must be greater than 0.';
  } else if (data.type === 'pct') {
    if (val < 1 || val > 100) {
      errors.value = 'Percentage discount must be between 1% and 100%.';
    }
  } else if (data.type === 'off') {
    const prods = (data.productIds || []).map(id => StorageService.getProductById(id)).filter(Boolean);
    const minPrice = prods.length ? Math.min(...prods.map(p => p.price)) : 0;
    if (val >= minPrice) {
      errors.value = `Peso-off discount (₱${val}) must be strictly less than the lowest selected regular price (₱${minPrice}).`;
    }
  } else if (data.type === 'fix') {
    const prods = (data.productIds || []).map(id => StorageService.getProductById(id)).filter(Boolean);
    const minPrice = prods.length ? Math.min(...prods.map(p => p.price)) : 0;
    if (val >= minPrice) {
      errors.value = `Fixed price (₱${val}) must be lower than every selected product's regular price (lowest is ₱${minPrice}).`;
    }
  }

  if (data.start && data.end && !data.noEndDate) {
    if (data.end < data.start) {
      errors.dates = 'End date cannot be earlier than start date.';
    }
  }

  return errors;
}

function computePromoPreviewSummary(data, products) {
  const valNum = Number(data.value) || 0;
  let badgeText = 'PROMO';
  if (data.type === 'pct') badgeText = `${valNum || 20}% OFF`;
  else if (data.type === 'off') badgeText = `₱${valNum || 15} OFF`;
  else if (data.type === 'fix') badgeText = `₱${valNum || 55} DEAL`;

  const selectedProds = products.filter(p => (data.productIds || []).includes(p.id));
  const previewProduct = selectedProds[0] || products[0] || null;
  const basePrice = previewProduct ? previewProduct.price : 60;

  let discountedPrice = basePrice;
  if (data.type === 'pct') {
    discountedPrice = Math.round(basePrice * (1 - (valNum || 0) / 100));
  } else if (data.type === 'off') {
    discountedPrice = Math.max(0, basePrice - valNum);
  } else if (data.type === 'fix') {
    discountedPrice = Math.min(basePrice, Math.max(0, valNum || basePrice));
  }

  let datePreviewText = 'No end date';
  if (data.end && !data.noEndDate) {
    datePreviewText = `Until ${formatDateReadable(data.end)}`;
  } else if (data.start) {
    datePreviewText = `Starts ${formatDateReadable(data.start)}`;
  }
  const count = (data.productIds || []).length;
  const countText = `${count} product${count === 1 ? '' : 's'}`;

  return {
    badgeText,
    previewProduct: previewProduct || { n: 'Add a product to preview', price: basePrice },
    discountedPrice,
    datePreviewText,
    countText
  };
}

function updateStorefrontPreview() {
  const data = AdminState.promoModalData;
  if (!data) return;

  const products = StorageService.getProducts();
  const {
    badgeText: previewBadge,
    previewProduct,
    discountedPrice,
    datePreviewText,
    countText
  } = computePromoPreviewSummary(data, products);

  const bannerBox = $('#preview-banner-box');
  if (bannerBox) {
    bannerBox.className = 'adm-preview-banner ' + promoBannerClass(data, 'bg-yellow');
    bannerBox.innerHTML = renderPromoBannerContent(data);
  }

  const badgeElem = $('#preview-badge-elem');
  if (badgeElem) badgeElem.textContent = previewBadge;

  const descElem = $('#preview-desc-elem');
  if (descElem) descElem.textContent = data.desc || data.title || 'Special promotional treat discount.';

  const metaElem = $('#preview-meta-elem');
  if (metaElem) metaElem.textContent = `${datePreviewText} · ${countText}`;

  const prodNameElem = $('#preview-prod-name');
  if (prodNameElem) prodNameElem.textContent = previewProduct.n;

  const origPriceElem = $('#preview-orig-price');
  if (origPriceElem) origPriceElem.textContent = php(previewProduct.price);

  const discPriceElem = $('#preview-disc-price');
  if (discPriceElem) discPriceElem.textContent = php(discountedPrice);
}

/**
 * Re-renders ONLY the inside of the open Create/Edit Promotion modal.
 * Unlike renderAdminApp() it never rebuilds the whole page, so the modal does not
 * "pop up" again, the open animation does not replay, and the scroll positions
 * and the focused control are kept.
 */
function refreshPromoModal() {
  const host = $('#admin-root #promo-modal');
  const oldCard = host ? host.querySelector('.adm-promo-modal-card') : null;
  if (!oldCard) {
    renderAdminApp();
    return;
  }

  // Preserve typed values from the current DOM into AdminState.promoModalData
  if (AdminState.promoModalData) {
    const tEl = oldCard.querySelector('#promo-title');
    if (tEl) AdminState.promoModalData.title = tEl.value;
    const dEl = oldCard.querySelector('#promo-desc');
    if (dEl) AdminState.promoModalData.desc = dEl.value;
    const vEl = oldCard.querySelector('#promo-val');
    if (vEl) AdminState.promoModalData.value = vEl.value;
    const sEl = oldCard.querySelector('#promo-start');
    if (sEl) AdminState.promoModalData.start = sEl.value;
    const eEl = oldCard.querySelector('#promo-end');
    if (eEl && !AdminState.promoModalData.noEndDate) AdminState.promoModalData.end = eEl.value;
    const noEndEl = oldCard.querySelector('#promo-no-end');
    if (noEndEl) AdminState.promoModalData.noEndDate = noEndEl.checked;
    const qEl = oldCard.querySelector('#promo-prod-search');
    if (qEl && document.activeElement === qEl) AdminState.promoSearchQuery = qEl.value;
  }

  // Save scroll positions
  const cardTop = oldCard.scrollTop;
  const oldList = oldCard.querySelector('.adm-picker-list');
  const listTop = oldList ? oldList.scrollTop : 0;

  // Save active element & caret position
  const active = document.activeElement;
  let focusSel = null;
  let caret = null;
  if (active && oldCard.contains(active)) {
    if (active.id) {
      focusSel = '#' + active.id;
    } else if (active.dataset && active.dataset.action) {
      focusSel = '[data-action="' + active.dataset.action + '"]' +
        (active.dataset.type ? '[data-type="' + active.dataset.type + '"]' : '') +
        (active.dataset.cat ? '[data-cat="' + active.dataset.cat + '"]' : '') +
        (active.dataset.id ? '[data-id="' + active.dataset.id + '"]' : '');
    }
    try {
      if (typeof active.selectionStart === 'number') {
        caret = [active.selectionStart, active.selectionEnd];
      }
    } catch (err) {
      caret = null;
    }
  }

  // Render fresh modal markup and replace only the card's innerHTML
  const tmp = document.createElement('div');
  tmp.innerHTML = renderPromotionModal();
  const newCard = tmp.querySelector('.adm-promo-modal-card');
  if (!newCard) {
    renderAdminApp();
    return;
  }
  oldCard.innerHTML = newCard.innerHTML;

  // Restore scroll positions
  oldCard.scrollTop = cardTop;
  const newList = oldCard.querySelector('.adm-picker-list');
  if (newList) newList.scrollTop = listTop;

  // Restore focus and caret
  if (focusSel) {
    const el = oldCard.querySelector(focusSel);
    if (el) {
      el.focus({ preventScroll: true });
      if (caret && caret[0] !== null && caret[0] !== undefined) {
        try {
          el.setSelectionRange(caret[0], caret[1]);
        } catch (err) { }
      }
    }
  }
}

// Note: Old refreshEditProductModal has been replaced by refreshProductModal() for unified #product-modal.

function renderPromotionModal() {
  if (!AdminState.editingPromoId) return '';
  const isNew = AdminState.editingPromoId === 'new';
  const data = AdminState.promoModalData || {};
  const products = StorageService.getProducts();
  const errors = data.errors || {};

  const {
    badgeText: previewDiscountBadge,
    previewProduct,
    discountedPrice,
    datePreviewText,
    countText
  } = computePromoPreviewSummary(data, products);

  // Filter products for the picker
  let pickerProducts = products;
  if (AdminState.promoCategoryFilter && AdminState.promoCategoryFilter !== 'All') {
    pickerProducts = pickerProducts.filter(p => p.cat === AdminState.promoCategoryFilter);
  }
  if (AdminState.promoSearchQuery && AdminState.promoSearchQuery.trim()) {
    const q = AdminState.promoSearchQuery.trim().toLowerCase();
    pickerProducts = pickerProducts.filter(p => p.n.toLowerCase().includes(q));
  }

  return `
    <div id="promo-modal" class="on" role="dialog" aria-modal="true" aria-labelledby="promo-modal-heading">
      <div class="card adm-modal-card adm-promo-modal-card">
        <!-- Modal Top Bar -->
        <div class="adm-modal-header" style="display:flex;justify-content:space-between;align-items:center;padding:18px 24px;border-bottom:1px solid var(--line)">
          <h2 id="promo-modal-heading" style="margin:0;font-size:20px;color:var(--ink)">
            ${isNew ? 'Create Promotion' : 'Edit Promotion'}
          </h2>
          <button type="button" class="btn-icon" data-action="close-promo-modal" aria-label="Close dialog" style="font-size:18px;min-height:44px;min-width:44px">
            ✕
          </button>
        </div>

        <!-- 2-Col Grid on Desktop (Form on Left, Storefront Preview on Right) -->
        <div class="adm-promo-modal-grid">
          <!-- Left Column: Form -->
          <div class="adm-promo-form-col">
            <!-- Title -->
            <div class="adm-form-field" style="margin-bottom:14px">
              <label class="adm-form-label" for="promo-title">Title <span class="req">*</span></label>
              <input type="text" id="promo-title" value="${esc(data.title || '')}" placeholder="e.g. Summer Lemon Sale" style="font-size:15px;padding:10px 12px" ${errors.title ? 'aria-invalid="true"' : ''}>
              ${errors.title ? `<span class="adm-field-error" role="alert">${esc(errors.title)}</span>` : ''}
            </div>

            <!-- Description -->
            <div class="adm-form-field" style="margin-bottom:14px">
              <label class="adm-form-label" for="promo-desc">Description <span class="opt">(Optional)</span></label>
              <textarea id="promo-desc" rows="2" placeholder="e.g. Cool down with 20% off all lemonades." style="font-size:14px;padding:8px 12px">${esc(data.desc || '')}</textarea>
            </div>

            <!-- Picture Selection -->
            <div style="margin-bottom:16px">
              <span class="adm-label-text" style="display:block;font-size:13px;font-weight:700;margin-bottom:6px">Picture</span>
              <div style="display:flex;gap:10px;flex-wrap:wrap">
                <label class="btn o sm" style="cursor:pointer;flex:1;min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:6px">
                  Upload banner
                  <input type="file" id="input-promo-banner" accept="image/*" style="display:none">
                </label>
                <button type="button" class="btn o sm" data-action="toggle-product-photo-picker" style="flex:1;min-height:44px">
                  Use a product photo
                </button>
              </div>

              <!-- Product Photo Picker Drawer -->
              ${data.showProductPhotoPicker ? `
                <div class="adm-photo-picker-box" style="margin-top:10px;padding:12px;background:var(--cream2);border-radius:12px;border:1px solid var(--line)">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                    <b style="font-size:12px">Choose a photo from products:</b>
                    <button type="button" class="btn-text sm" data-action="toggle-product-photo-picker">Cancel</button>
                  </div>
                  <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(70px, 1fr));gap:8px">
                    ${products.map(p => `
                      <button type="button" class="adm-photo-picker-item" data-action="select-product-photo" data-id="${p.id}" style="all:unset;cursor:pointer;aspect-ratio:1;border-radius:8px;border:2px solid ${data.imageProductId === p.id ? 'var(--brand)' : 'var(--line)'};overflow:hidden;background:var(--surface);display:grid;place-items:center;touch-action:manipulation" aria-label="Use photo of ${esc(p.n)}">
                        ${renderProductArt(p, 'picker-thumb')}
                      </button>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              <!-- Image Active Thumbnail Preview / Artwork Source Indicator -->
              ${(() => {
      if (data.image && (data.image.startsWith('/uploads/') || data.image.startsWith('data:image/'))) {
        return `
                    <div class="img-preview-wrap" style="margin-top:10px">
                      <img src="${esc(data.image)}" class="img-preview-thumb" alt="Promotion Banner Thumbnail">
                      <div class="img-preview-info">
                        <b>Uploaded banner active</b>
                        <span>Shown on the promotion card and storefront</span>
                      </div>
                      <button type="button" class="btn o sm danger" data-action="remove-promo-banner" style="min-height:40px">Remove</button>
                    </div>
                  `;
      }
      const artProd = getPromoArtProduct(data);
      if (!artProd) return '';
      const isChosen = Boolean(data.imageProductId);
      return `
                  <div class="img-preview-wrap" style="margin-top:10px">
                    <span class="img-preview-thumb" style="display:grid;place-items:center;width:56px;height:56px;border-radius:10px;overflow:hidden;background:var(--surface);${getProductBgVars(artProd)}">${renderProductArt(artProd)}</span>
                    <div class="img-preview-info">
                      <b>${isChosen ? 'Using photo of ' + esc(artProd.n) : 'Automatic: ' + esc(artProd.n)}</b>
                      <span>${isChosen ? 'Chosen by you' : 'Uses the first selected product. Pick another one or upload a banner to change it.'}</span>
                    </div>
                    ${isChosen ? `
                      <button type="button" class="btn o sm" data-action="remove-promo-banner" style="min-height:40px">Use automatic</button>
                    ` : ''}
                  </div>
                `;
    })()}
            </div>

            <!-- Discount Section -->
            <div style="margin-bottom:16px">
              <span class="adm-label-text" style="display:block;font-size:13px;font-weight:700;margin-bottom:6px">Discount</span>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                <div class="adm-segmented-control" role="radiogroup" aria-label="Discount Type">
                  <button type="button" class="adm-seg-btn ${data.type === 'pct' ? 'active' : ''}" data-action="set-promo-type" data-type="pct" role="radio" aria-checked="${data.type === 'pct'}">
                    % off
                  </button>
                  <button type="button" class="adm-seg-btn ${data.type === 'off' ? 'active' : ''}" data-action="set-promo-type" data-type="off" role="radio" aria-checked="${data.type === 'off'}">
                    ₱ off
                  </button>
                  <button type="button" class="adm-seg-btn ${data.type === 'fix' ? 'active' : ''}" data-action="set-promo-type" data-type="fix" role="radio" aria-checked="${data.type === 'fix'}">
                    Fixed price
                  </button>
                </div>

                <div style="flex:1;min-width:100px">
                  <label class="sr" for="promo-val">Discount Value</label>
                  <input type="number" id="promo-val" min="1" value="${data.value || ''}" placeholder="${data.type === 'pct' ? 'e.g. 20' : (data.type === 'off' ? 'e.g. 15' : 'e.g. 55')}" style="font-size:15px;padding:9px 12px;width:100%" inputmode="numeric" ${errors.value ? 'aria-invalid="true"' : ''}>
                </div>
              </div>
              ${errors.value ? `<span class="adm-field-error" role="alert">${esc(errors.value)}</span>` : ''}
            </div>

            <!-- Products Picker -->
            <div style="margin-bottom:16px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <span class="adm-label-text" style="font-size:13px;font-weight:700">
                  Products · ${(data.productIds || []).length} selected
                </span>
                <span class="mu sm">${(data.productIds || []).length === products.length ? 'All selected' : ''}</span>
              </div>

              <input type="search" id="promo-prod-search" placeholder="Search products..." value="${esc(AdminState.promoSearchQuery || '')}" style="font-size:14px;padding:8px 12px;margin-bottom:8px">

              <div class="adm-picker-chips" style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap">
                <button type="button" class="chip sm" data-action="toggle-select-all-promo-prods" style="cursor:pointer">
                  ${(data.productIds || []).length === pickerProducts.length && pickerProducts.length > 0 ? 'Deselect all' : 'Select all'}
                </button>
                <button type="button" class="chip sm ${AdminState.promoCategoryFilter === 'Lemonade' ? 'ok' : ''}" data-action="set-promo-cat-filter" data-cat="Lemonade" style="cursor:pointer">
                  Lemonade
                </button>
                <button type="button" class="chip sm ${AdminState.promoCategoryFilter === 'Cake' ? 'ok' : ''}" data-action="set-promo-cat-filter" data-cat="Cake" style="cursor:pointer">
                  Cake
                </button>
                ${AdminState.promoCategoryFilter !== 'All' ? `
                  <button type="button" class="chip sm" data-action="set-promo-cat-filter" data-cat="All" style="cursor:pointer">All</button>
                ` : ''}
              </div>

              <!-- Product Checkboxes Scrollable List -->
              <div class="adm-picker-list" style="max-height:220px;overflow-y:auto;background:var(--cream2);padding:8px;border-radius:12px;border:1px solid ${errors.products ? 'var(--bad)' : 'var(--line)'};display:grid;gap:6px">
                ${pickerProducts.map(p => {
      const isChecked = (data.productIds || []).includes(p.id);
      const isHidden = !p.avail;
      const isSoldOut = p.avail && p.stock <= 0;
      const cannotBuy = !p.avail || p.stock <= 0;
      return `
                    <label class="adm-picker-item ${isChecked ? 'checked' : ''}" for="prod-pick-${p.id}" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;background:var(--surface);border-radius:8px;border:1px solid ${isChecked ? 'var(--brand)' : 'var(--line)'};cursor:pointer;min-height:44px">
                      <div style="display:flex;align-items:center;gap:10px">
                        <input type="checkbox" id="prod-pick-${p.id}" data-action="toggle-product-pick" data-id="${p.id}" ${isChecked ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--brand)">
                        <div>
                          <span style="font-size:14px;font-weight:600">${esc(p.n)} · ${php(p.price)}</span>
                          ${isChecked && cannotBuy ? `<div style="font-size:11px;color:var(--status-bad-ink);font-weight:700">Customers cannot buy this right now</div>` : ''}
                        </div>
                      </div>
                      ${isHidden ? '<span class="chip sm low">Hidden</span>' : (isSoldOut ? '<span class="chip sm low">Sold out</span>' : '')}
                    </label>
                  `;
    }).join('')}
              </div>
              ${errors.products ? `<span class="adm-field-error" role="alert">${esc(errors.products)}</span>` : ''}
            </div>

            <!-- Schedule -->
            <div style="margin-bottom:16px">
              <span class="adm-label-text" style="display:block;font-size:13px;font-weight:700;margin-bottom:6px">Schedule</span>
              <div class="adm-form-row-2">
                <div class="adm-form-field">
                  <label class="adm-form-label" for="promo-start">Start date</label>
                  <input type="date" id="promo-start" value="${data.start || ''}" style="font-size:14px;padding:8px 10px">
                </div>
                <div class="adm-form-field">
                  <label class="adm-form-label" for="promo-end">End date</label>
                  <input type="date" id="promo-end" value="${data.end || ''}" ${data.noEndDate ? 'disabled style="opacity:0.5"' : ''} style="font-size:14px;padding:8px 10px">
                </div>
              </div>
              <label class="adm-checkbox-label" for="promo-no-end" style="display:inline-flex;align-items:center;gap:8px;margin-top:6px;cursor:pointer;min-height:44px">
                <input type="checkbox" id="promo-no-end" data-action="toggle-no-end-date" ${data.noEndDate ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--brand)">
                <span style="font-size:13px;font-weight:600">No end date</span>
              </label>
              ${errors.dates ? `<span class="adm-field-error" role="alert">${esc(errors.dates)}</span>` : ''}
            </div>
          </div>

          <!-- Right Column: Live Storefront Preview -->
          <div class="adm-promo-preview-col">
            <div class="adm-storefront-preview">
              <span class="adm-preview-eyebrow">STOREFRONT PREVIEW</span>

              <!-- Live Banner Box -->
              <div class="adm-preview-banner ${promoBannerClass(data, 'bg-yellow')}" id="preview-banner-box">
                ${renderPromoBannerContent(data)}
              </div>

              <!-- Deal Summary Details -->
              <div class="adm-preview-details">
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
                  <span class="chip sm" id="preview-badge-elem" style="background:var(--accent);color:var(--ink);font-weight:800">${previewDiscountBadge}</span>
                </div>
                <b id="preview-desc-elem" style="font-size:14px;color:var(--ink);display:block;line-height:1.4">${esc(data.desc || data.title || 'Cool down with 20% off all lemonades.')}</b>
                <span class="mu sm" id="preview-meta-elem" style="display:block;margin-top:4px">${datePreviewText} · ${countText}</span>
              </div>

              <!-- Example Product Card Preview -->
              <div class="adm-preview-product-card">
                <div style="font-size:11px;font-weight:800;color:var(--muted);text-transform:uppercase">Example Item Preview</div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
                  <b id="preview-prod-name" style="font-size:14px">${esc(previewProduct.n)}</b>
                  <div>
                    <s id="preview-orig-price" style="color:var(--muted)">${php(previewProduct.price)}</s>
                    <b id="preview-disc-price" style="color:var(--brand);font-size:15px;margin-left:6px">${php(discountedPrice)}</b>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Sticky Footer Action Bar -->
        <div class="adm-promo-modal-footer">
          <button type="button" class="btn o" data-action="close-promo-modal">Cancel</button>
          <button type="button" class="btn o" data-action="save-promo-draft">Save as draft</button>
          <button type="button" class="btn" data-action="publish-promo" style="font-weight:800">
            Publish promotion
          </button>
        </div>
      </div>
    </div>
  `;
}

/* ==========================================================================
   GCASH PAYMENT RECEIPT MODAL RENDERER
   Displays full-resolution customer screenshot, reference comparison & quick action
   ========================================================================== */
function renderReceiptModal() {
  if (!AdminState.receiptModalOrderId) return '';
  const o = StorageService.getOrderById(AdminState.receiptModalOrderId);
  if (!o) return '';

  const total = StorageService.getOrderTotal(o);
  const items = StorageService.normalizeOrderItems(o.items);
  const safeProof = (o.proof && (o.proof.startsWith('/uploads/') || o.proof.startsWith('data:image/')))
    ? esc(o.proof)
    : '';

  return `
    <div class="adm-modal-overlay" id="receipt-modal-overlay" style="position:fixed;inset:0;background:rgba(15,23,42,0.72);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(4px);animation:fadeIn 0.15s ease">
      <div class="adm-modal-card" style="background:var(--surface);width:100%;max-width:540px;max-height:92vh;border-radius:18px;box-shadow:0 24px 48px rgba(0,0,0,0.35);display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--line);position:relative">
        
        <!-- Modal Header -->
        <div style="padding:16px 20px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;background:var(--surface)">
          <div>
            <h3 style="margin:0;font-size:17px;color:var(--ink)">
              GCash Receipt Verification
            </h3>
            <span class="mu sm" style="font-size:12px">Order #${o.id} · ${esc(o.who || o.name)} · Pickup: <b>${esc(o.time)}</b></span>
          </div>
          <button type="button" class="adm-modal-close" data-action="close-receipt-modal" aria-label="Close modal" style="background:none;border:none;font-size:26px;line-height:1;cursor:pointer;color:var(--mu);padding:4px 8px">&times;</button>
        </div>

        <!-- Modal Scrollable Content -->
        <div style="padding:18px 20px;overflow-y:auto;display:flex;flex-direction:column;gap:14px">
          
          <!-- GCash Reference Callout -->
          <div style="background:var(--lemon-s);border:1px solid #e5d8a8;border-radius:12px;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
            <div>
              <span class="mu sm" style="text-transform:uppercase;font-size:11px;font-weight:700;letter-spacing:0.5px">Customer Ref Number</span>
              <div style="font-size:18px;font-weight:800;color:var(--green-d);font-family:monospace;letter-spacing:1px;margin-top:2px">
                ${esc(o.ref || 'No Ref Number')}
              </div>
            </div>
            ${o.ref ? `
              <button type="button" class="btn sm o" data-action="copy-gcash-ref" data-ref="${esc(o.ref)}" style="font-size:12px;padding:6px 12px;background:#fff">
                Copy Ref
              </button>
            ` : ''}
          </div>

          <!-- Order Summary Badges -->
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <span class="chip" style="font-size:12px">Total: <b>${php(total)}</b></span>
            <span class="chip ${o.st === 0 ? 'info' : (o.st === 1 ? 'low' : (o.st === 2 ? 'ok' : ''))}" style="font-size:12px">Status: <b>${ORDER_STATUS_LABELS[o.st]}</b></span>
            ${o.phone ? `<a href="tel:${esc(o.phone)}" class="chip" style="font-size:12px;text-decoration:none">${esc(o.phone)}</a>` : ''}
          </div>

          <!-- Order Items preview -->
          <div style="background:var(--surface-2);border:1px solid var(--line);border-radius:10px;padding:8px 12px;font-size:13px;line-height:1.4">
            <span class="mu sm" style="display:block;font-size:11px;font-weight:700;margin-bottom:2px">ORDER ITEMS:</span>
            ${items.map(i => `${i.q}× ${esc(i.n)}`).join(', ')}
          </div>

          <!-- Receipt Screenshot Viewer -->
          ${safeProof ? `
            <div style="text-align:center;background:#0f172a;border-radius:12px;padding:12px;border:1px solid #1e293b">
              <a href="${safeProof}" target="_blank" rel="noopener" title="Click to view full image in new tab">
                <img src="${safeProof}" alt="GCash Receipt Screenshot" style="max-height:400px;width:auto;max-width:100%;object-fit:contain;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,0.5);cursor:zoom-in">
              </a>
              <div style="margin-top:8px">
                <a href="${safeProof}" target="_blank" rel="noopener" style="color:#93c5fd;font-size:12px;text-decoration:underline;display:inline-flex;align-items:center;gap:4px">
                  <span>Open Full High-Res Photo in New Tab ↗</span>
                </a>
              </div>
            </div>
          ` : `
            <div style="padding:28px 16px;text-align:center;background:var(--surface-2);border-radius:12px;border:1px dashed var(--line)">
              <b style="color:var(--ink)">No Receipt Screenshot Attached</b>
              <p class="mu sm" style="margin:4px 0 0">The customer only entered the GCash reference number above without uploading a screenshot.</p>
            </div>
          `}
        </div>

        <!-- Modal Footer Actions -->
        <div style="padding:14px 20px;border-top:1px solid var(--line);background:var(--surface);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn o" data-action="close-receipt-modal">Close</button>
            ${o.st < 2 ? `
              <button type="button" class="btn o danger" data-action="order-cancel" data-id="${o.id}">
                Reject &amp; Cancel Order
              </button>
            ` : ''}
          </div>
          ${o.st < 3 ? `
            <button type="button" class="btn" data-action="modal-order-advance" data-id="${o.id}">
              ✓ Verified · ${ORDER_NEXT_ACTIONS[o.st]}
            </button>
          ` : `
            <span class="chip ok">Order Picked Up</span>
          `}
        </div>
      </div>
    </div>
  `;
}

function renderCancelOrderModal() {
  if (!AdminState.cancelModalOrderId) return '';
  const o = StorageService.getOrderById(AdminState.cancelModalOrderId);
  if (!o) return '';

  const presets = o.st === 2
    ? [
        'Order prepared & paid via GCash — Unclaimed by customer at closing time (No-show)',
        'Customer did not arrive at scheduled pickup time (No-show)',
        'Customer requested order cancellation'
      ]
    : [
        'GCash payment not received in store account',
        'Invalid or unreadable GCash receipt screenshot',
        'Amount sent does not match order total',
        'Customer did not arrive at scheduled pickup time (No-show)',
        'Customer requested order cancellation',
        'Requested item is currently unavailable'
      ];

  return `
    <div class="adm-modal-overlay" id="cancel-modal-overlay" style="position:fixed;inset:0;background:rgba(15,23,42,0.72);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(4px);animation:fadeIn 0.15s ease">
      <div class="adm-modal-card" style="background:var(--surface);width:100%;max-width:480px;max-height:92vh;border-radius:18px;box-shadow:0 24px 48px rgba(0,0,0,0.35);display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--line);position:relative">
        <div style="padding:16px 20px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;background:var(--surface)">
          <div>
            <h3 style="margin:0;font-size:17px;color:var(--status-bad-ink)">${o.st === 2 ? `Mark Order #${o.id} as Unclaimed (No-Show)` : `Cancel Order #${o.id}`}</h3>
            <span class="mu sm" style="font-size:12px">${esc(o.who || o.name)} · ${php(StorageService.getOrderTotal(o))}</span>
          </div>
          <button type="button" class="adm-modal-close" data-action="close-cancel-modal" aria-label="Close modal" style="background:none;border:none;font-size:26px;line-height:1;cursor:pointer;color:var(--mu);padding:4px 8px">&times;</button>
        </div>

        <div style="padding:18px 20px;overflow-y:auto;display:flex;flex-direction:column;gap:12px">
          <p class="mu sm" style="margin:0;line-height:1.5">
            ${o.st === 2
              ? 'This order is already paid via GCash and prepared by the kitchen. Closing it as an Unclaimed No-Show records the paid GCash sale in Today\'s Sales and keeps the prepared stock deducted.'
              : 'Select the reason for cancelling this order. This reason will be shown on the customer\'s order tracking screen.'}
          </p>

          <div style="display:flex;flex-direction:column;gap:8px" role="radiogroup" aria-label="Cancellation reason">
            ${presets.map(r => {
              const isSelected = AdminState.cancelReasonPreset === r;
              return `
                <button type="button"
                  data-action="select-cancel-preset"
                  data-reason="${esc(r)}"
                  style="text-align:left;padding:10px 12px;border-radius:10px;border:1.5px solid ${isSelected ? 'var(--status-bad-ink)' : 'var(--line)'};background:${isSelected ? '#FEF2F2' : 'var(--surface-2)'};color:var(--ink);font-size:13px;font-weight:${isSelected ? '700' : '500'};cursor:pointer;display:flex;align-items:center;gap:10px">
                  <span style="width:16px;height:16px;border-radius:50%;border:2px solid ${isSelected ? 'var(--status-bad-ink)' : 'var(--mu)'};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0">
                    ${isSelected ? '<span style="width:8px;height:8px;border-radius:50%;background:var(--status-bad-ink)"></span>' : ''}
                  </span>
                  <span>${esc(r)}</span>
                </button>
              `;
            }).join('')}
          </div>

          <label style="font-size:12px;font-weight:700;color:var(--ink);margin-top:4px">
            Additional Note / Custom Reason (Optional)
            <input type="text" id="input-cancel-reason-custom" value="${esc(AdminState.cancelReasonCustom || '')}" maxlength="120" placeholder="e.g. Reference # does not match GCash SMS" style="margin-top:6px;width:100%;font-size:14px;padding:10px 12px;box-sizing:border-box">
          </label>
        </div>

        <div style="padding:14px 20px;border-top:1px solid var(--line);background:var(--surface);display:flex;justify-content:flex-end;align-items:center;gap:10px">
          <button type="button" class="btn o" data-action="close-cancel-modal">Keep Order</button>
          <button type="button" class="btn danger" data-action="confirm-order-cancel" data-id="${o.id}" style="background:var(--status-bad-ink);color:#fff;border-color:var(--status-bad-ink)">
            Confirm Cancellation
          </button>
        </div>
      </div>
    </div>
  `;
}

function renderChangePasswordModal() {
  if (!AdminState.showChangePasswordModal) return '';
  return `
    <div class="adm-modal-overlay" id="change-pw-modal-overlay" style="position:fixed;inset:0;background:rgba(15,23,42,0.72);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(4px);animation:fadeIn 0.15s ease">
      <div class="adm-modal-card" style="background:var(--surface);width:100%;max-width:440px;border-radius:18px;box-shadow:0 24px 48px rgba(0,0,0,0.35);display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--line)">
        <div style="padding:16px 20px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center">
          <div>
            <h3 style="margin:0;font-size:17px;color:var(--green-d)">Change Owner Password</h3>
            <span class="mu sm" style="font-size:12px">Updates your admin login without signing you out.</span>
          </div>
          <button type="button" class="adm-modal-close" data-action="close-change-password-modal" aria-label="Close modal" style="background:none;border:none;font-size:26px;line-height:1;cursor:pointer;color:var(--mu);padding:4px 8px">&times;</button>
        </div>

        <form id="form-change-owner-pw" style="padding:18px 20px;display:flex;flex-direction:column;gap:12px">
          <label style="margin:0">
            <span style="font-size:12px;font-weight:700;display:block;margin-bottom:4px">Current Password</span>
            <input type="password" name="currentPw" required autocomplete="current-password" placeholder="Enter current password" style="margin:0;width:100%;box-sizing:border-box">
          </label>
          <label style="margin:0">
            <span style="font-size:12px;font-weight:700;display:block;margin-bottom:4px">New Password (min. 8 characters)</span>
            <input type="password" name="newPw" required minlength="8" autocomplete="new-password" placeholder="Enter new password" style="margin:0;width:100%;box-sizing:border-box">
          </label>
          <label style="margin:0">
            <span style="font-size:12px;font-weight:700;display:block;margin-bottom:4px">Confirm New Password</span>
            <input type="password" name="confirmPw" required minlength="8" autocomplete="new-password" placeholder="Re-enter new password" style="margin:0;width:100%;box-sizing:border-box">
          </label>
          <div class="err" id="change-pw-error">${esc(AdminState.changePasswordError || '')}</div>
          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:6px">
            <button type="button" class="btn o" data-action="close-change-password-modal">Cancel</button>
            <button type="submit" class="btn" id="btn-submit-change-pw">Update Password</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function csvSafeCell(val) {
  let str = String(val === null || val === undefined ? '' : val);
  // Prevent CSV formula injection when opened in Excel/Sheets
  if (/^[=+\-@\t\r]/.test(str)) str = "'" + str;
  return '"' + str.replace(/"/g, '""') + '"';
}

function exportSalesCsv() {
  const period = AdminState.salesPeriod || 'Daily';
  const series = StorageService.getSales(period);
  const products = [...StorageService.getProducts()].sort((a, b) => (b.sold || 0) - (a.sold || 0));
  const orders = StorageService.getOrders();
  const todayStr = typeof getManilaDateFromMs === 'function' ? getManilaDateFromMs() : new Date().toISOString().slice(0, 10);

  const lines = [];
  lines.push([csvSafeCell(`Country Lemons Sales Report (${period})`), csvSafeCell(`Exported ${todayStr}`)].join(','));
  lines.push('');
  lines.push([csvSafeCell(`${period} Period`), csvSafeCell('Revenue (PHP)')].join(','));
  series.forEach(([label, amt]) => {
    lines.push([csvSafeCell(label), csvSafeCell(Number(amt) || 0)].join(','));
  });
  lines.push('');
  lines.push([csvSafeCell('Product'), csvSafeCell('Category'), csvSafeCell('Price (PHP)'), csvSafeCell('Current Stock'), csvSafeCell('Units Sold')].join(','));
  products.forEach(p => {
    lines.push([csvSafeCell(p.n), csvSafeCell(p.cat), csvSafeCell(p.price), csvSafeCell(p.stock), csvSafeCell(p.sold || 0)].join(','));
  });
  lines.push('');
  lines.push([csvSafeCell('Order #'), csvSafeCell('Customer'), csvSafeCell('Pickup Slot'), csvSafeCell('Status'), csvSafeCell('Total (PHP)'), csvSafeCell('GCash Ref'), csvSafeCell('Notes / Reason')].join(','));
  orders.forEach(o => {
    lines.push([
      csvSafeCell(o.id),
      csvSafeCell(o.who || o.name),
      csvSafeCell(o.time),
      csvSafeCell(ORDER_STATUS_LABELS[o.st] || ''),
      csvSafeCell(StorageService.getOrderTotal(o)),
      csvSafeCell(o.ref || ''),
      csvSafeCell(o.st === 4 ? (o.cancelReason || '') : (o.note || ''))
    ].join(','));
  });

  // Prefix UTF-8 BOM so Excel displays Philippine Peso / accented characters cleanly
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `country-lemons-sales-${period.toLowerCase()}-${todayStr}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(`Exported ${period} sales report CSV!`);
}

/* ==========================================================================
   PRIMARY ADMIN DASHBOARD RENDERER (Clean, Responsive, No Mockups!)
   ========================================================================== */
let lastObservedAdminStoreOpenState = null;

function renderAdminApp() {
  const root = $('#admin-root');
  if (!root) return;

  const storeStatus = StorageService.getStoreStatus();
  lastObservedAdminStoreOpenState = storeStatus.isOpen;
  const storeMode = storeStatus.mode || 'auto';
  const currentView = AdminState.view || 'dash';
  const renderer = AdminViews[currentView] || AdminViews.dash;

  // Real-time badge count calculations
  const pendingOrdersCount = StorageService.getOrders().filter(o => o.st === 0).length;
  let prepTodoCount = 0;
  StorageService.getOrders().filter(o => o.st === 1).forEach(o => {
    StorageService.normalizeOrderItems(o.items).forEach((it, idx) => {
      if (!(o.done || [])[idx]) prepTodoCount += it.q;
    });
  });
  const lowStockCount = StorageService.getProducts().filter(StorageService.isLowStock).length;

  const formatBadge = count => count > 99 ? '99+' : count;

  let viewHtml = '';
  try {
    viewHtml = renderer();
  } catch (err) {
    console.error(`Error rendering admin view "${currentView}":`, err);
    viewHtml = `
      <div class="adm-view-error" style="padding:48px 24px;text-align:center;max-width:540px;margin:40px auto;background:var(--surface);border-radius:16px;border:1px solid var(--line);box-shadow:var(--admin-sh)">
        <h3 style="margin:0 0 8px;font-size:20px;color:var(--ink)">This page failed to load</h3>
        <p style="margin:0 0 20px;color:var(--mu);font-size:14px">An error occurred while loading this section. You can reload or select another tab from the navigation.</p>
        <button type="button" class="btn sm" data-action="reload-page" style="font-size:13px;padding:8px 20px">Reload</button>
      </div>
    `;
  }

  root.innerHTML = `
    <div class="adm-app-shell">
      <!-- Desktop Sidebar Navigation (≥900px) -->
      <aside class="adm-desktop-sidebar" aria-label="Admin Navigation">
        <div class="adm-sidebar-brand">
          <img src="${APP_LOGO_SVG}" alt="Country Lemons Logo" width="48" height="36">
          <div>
            <span class="adm-sidebar-title">Country Lemons</span>
            <span class="adm-sidebar-badge">Owner Admin</span>
          </div>
        </div>

        <nav class="adm-sidebar-nav" role="tablist">
          <!-- Home Tab at Top -->
          <button class="adm-sidebar-tab ${currentView === 'dash' ? 'active' : ''}" data-action="go-tab" data-tab="dash" role="tab" aria-selected="${currentView === 'dash'}">
            <div class="adm-tab-icon-wrap">
              <svg viewBox="0 0 24 24" aria-hidden="true">${ADMIN_HOME_ITEM.icon}</svg>
            </div>
            <span class="adm-tab-label">${ADMIN_HOME_ITEM.label}</span>
          </button>

          <!-- Grouped Sections (Operations, Catalog, Insights) -->
          ${ADMIN_NAV_GROUPS.map(grp => `
            <div class="adm-sidebar-group-title">${grp.group}</div>
            ${grp.items.map(item => {
    const isActive = currentView === item.key;
    let badgeHtml = '';
    if (item.hasBadge === 'pending' && pendingOrdersCount > 0) {
      badgeHtml = `<span class="adm-nav-badge">${formatBadge(pendingOrdersCount)}</span>`;
    } else if (item.hasBadge === 'prep' && prepTodoCount > 0) {
      badgeHtml = `<span class="adm-nav-badge prep">${formatBadge(prepTodoCount)}</span>`;
    } else if (item.hasBadge === 'lowstock' && lowStockCount > 0) {
      badgeHtml = `<span class="adm-nav-badge lowstock">${formatBadge(lowStockCount)}</span>`;
    }

    return `
                <button class="adm-sidebar-tab ${isActive ? 'active' : ''}" data-action="go-tab" data-tab="${item.key}" role="tab" aria-selected="${isActive}">
                  <div class="adm-tab-icon-wrap">
                    <svg viewBox="0 0 24 24" aria-hidden="true">${item.icon}</svg>
                  </div>
                  <span class="adm-tab-label">${item.label}</span>
                  ${badgeHtml}
                </button>
              `;
  }).join('')}
          `).join('')}
        </nav>

        <div class="adm-sidebar-footer">
          <!-- Store Ordering Mode Control -->
          <div class="adm-sidebar-store-status ${storeStatus.isOpen ? 'is-open' : 'is-closed'}">
            <div class="adm-sss-head">
              <span class="adm-sss-icon" aria-hidden="true">${getStoreStatusIconSvg(storeStatus.isOpen)}</span>
              <span class="adm-sss-title">${storeStatus.isOpen ? 'Store Open' : 'Store Closed'}</span>
              <span class="adm-sss-time">${esc(storeStatus.manilaTimeLabel || '')}</span>
            </div>
            <div class="adm-sidebar-mode-pills" role="group" aria-label="Store ordering mode">
              <button type="button" class="${storeStatus.isOpen && storeMode === 'open_today' ? 'active is-open' : ''}" data-action="set-store-mode" data-mode="open_today" title="Open today · Auto-closes 5 PM PHT">Open 5P</button>
              <button type="button" class="${storeStatus.isOpen && storeMode === 'open' ? 'active is-open' : ''}" data-action="set-store-mode" data-mode="open" title="Manual Overtime / Sunday Open">Force</button>
              <button type="button" class="${!storeStatus.isOpen ? 'active is-closed' : ''}" data-action="set-store-mode" data-mode="closed" title="Manual Close pause">Close</button>
            </div>
          </div>

          <!-- POS Audio Chime Controls (Phase 5) -->
          <div class="adm-sidebar-sound-row">
            <button type="button" class="adm-sidebar-sound-btn" data-action="toggle-pos-sound" title="Click to toggle incoming order chime (${SoundService.isEnabled() ? 'ON' : 'OFF'})">
              <span class="adm-sound-text">Order Chime: <b>${SoundService.isEnabled() ? 'ON' : 'OFF'}</b></span>
            </button>
          </div>

          <a class="adm-sidebar-store-link" href="index.html">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M20 4H4v2h16V4zm1 10v-2l-1-5H4l-1 5v2h1v6h10v-6h4v6h2v-6h1zm-9 4H6v-4h6v4z"/></svg>
            Customer Store
          </a>
          <button type="button" class="adm-sidebar-logout-btn" data-action="open-change-password-modal" style="background:var(--surface-2);color:var(--ink);border-color:var(--line)">
            Change Password
          </button>
          <button type="button" class="adm-sidebar-logout-btn" data-action="admin-logout">
            Log Out
          </button>
        </div>
      </aside>

      <!-- Main Responsive Area -->
      <div class="adm-main-container">
        <!-- Sticky Mobile/Tablet Header (<900px) -->
        <header class="adm-mobile-header">
          <div class="adm-header-bar">
            <div class="adm-header-brand">
              <img src="${APP_LOGO_SVG}" alt="Country Lemons Logo" width="44" height="33">
              <div>
                <span class="adm-header-title">Country Lemons</span>
                <span class="adm-header-subtitle">Owner Admin</span>
              </div>
            </div>
            <div class="adm-header-actions">
              <button class="adm-icon-btn ${SoundService.isEnabled() ? 'sound-active' : 'sound-muted'}" data-action="toggle-pos-sound" aria-label="Toggle POS Chime" title="Order Chime: ${SoundService.isEnabled() ? 'ON' : 'OFF'}">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                  ${SoundService.isEnabled()
      ? '<path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z"/>'
      : '<path d="M20 18.69L7.84 6.53 6.27 4.96 4.7 3.39 3.29 4.8 6.44 7.95C6.17 8.89 6 9.92 6 11v5l-2 2v1h13.17l2.02 2.02 1.41-1.41-2.6-2.92zM8 17l1.5-1.5H8v1.5zm4 5c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6.5-6.32V11c0-2.48-1.51-4.5-4-4.5-.41 0-.8.06-1.18.16l5.06 5.06.12.96zM12 4c.83 0 1.5.67 1.5 1.5v.68c1.63.68 2.89 1.94 3.44 3.52L19.2 7.44C18.24 5.36 16.31 3.79 14 3.26V2.5c0-.83-.67-1.5-1.5-1.5S11 1.67 11 2.5v.76c-.63.14-1.22.37-1.78.68l1.48 1.48c.41-.26.85-.42 1.3-.42z"/>'
    }
                </svg>
              </button>
              <button class="adm-icon-btn" data-action="toggle-admin-search" aria-label="Toggle Quick Search">
                <svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
              </button>
              <a class="adm-icon-btn" href="index.html" aria-label="Customer Storefront" title="Customer Storefront">
                <svg viewBox="0 0 24 24"><path d="M20 4H4v2h16V4zm1 10v-2l-1-5H4l-1 5v2h1v6h10v-6h4v6h2v-6h1zm-9 4H6v-4h6v4z"/></svg>
              </a>
            </div>
          </div>

          <div class="adm-search-dropdown ${AdminState.showSearchBar ? 'show' : ''}">
            <input type="search" id="input-global-admin-search" placeholder="Search admin..." aria-label="Search orders, customers, products" value="${esc(AdminState.searchQuery)}" style="font-size:16px;padding:10px 14px;width:100%;box-sizing:border-box">
          </div>
        </header>

        <!-- Main Content Area -->
        <main class="adm-content-wrapper" id="adm-main-content">
          ${storeStatus.isOpen && storeMode === 'open' ? `
            <div style="background:#FFFBEB;border:1.5px solid #F59E0B;border-radius:12px;padding:12px 16px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px" role="status">
              <div style="font-size:13px;color:#92400E;line-height:1.45">
                <b style="color:#78350F">Force Open (Overtime Override) Active</b> · Auto-closes in <b>${esc(storeStatus.forceRemLabel || '2h')}</b><br>
                <span>Customers can place live GCash orders right now. If you forget to close the app, the store will automatically close when the 2-hour timer expires.</span>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn sm o" data-action="set-store-mode" data-mode="open" style="font-size:12px;padding:6px 12px;background:#fff;border-color:#F59E0B;color:#78350F">Extend +2h</button>
                <button type="button" class="btn sm" data-action="set-store-mode" data-mode="closed" style="font-size:12px;padding:6px 12px;background:#B45309;color:#fff;border-color:#B45309">Close Store Now</button>
              </div>
            </div>
          ` : ''}
          ${viewHtml}
        </main>
      </div>

      <!-- Fixed Mobile Bottom Navigation Bar (<900px) -->
      <nav class="adm-mobile-bottom-nav" role="tablist" aria-label="Mobile Navigation">
        <button class="adm-bottom-tab ${currentView === 'dash' ? 'active' : ''}" data-action="go-tab" data-tab="dash" role="tab" aria-selected="${currentView === 'dash'}">
          <div class="adm-tab-icon-wrap">
            <svg viewBox="0 0 24 24" aria-hidden="true">${ADMIN_HOME_ITEM.icon}</svg>
          </div>
          <span class="adm-tab-label">Home</span>
        </button>
        <button class="adm-bottom-tab ${currentView === 'ord' ? 'active' : ''}" data-action="go-tab" data-tab="ord" role="tab" aria-selected="${currentView === 'ord'}">
          <div class="adm-tab-icon-wrap">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>
            ${pendingOrdersCount > 0 ? `<span class="adm-nav-badge">${formatBadge(pendingOrdersCount)}</span>` : ''}
          </div>
          <span class="adm-tab-label">Orders</span>
        </button>
        <button class="adm-bottom-tab ${currentView === 'prep' ? 'active' : ''}" data-action="go-tab" data-tab="prep" role="tab" aria-selected="${currentView === 'prep'}">
          <div class="adm-tab-icon-wrap">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>
            ${prepTodoCount > 0 ? `<span class="adm-nav-badge prep">${formatBadge(prepTodoCount)}</span>` : ''}
          </div>
          <span class="adm-tab-label">Prep</span>
        </button>
        <button class="adm-bottom-tab ${currentView === 'prod' ? 'active' : ''}" data-action="go-tab" data-tab="prod" role="tab" aria-selected="${currentView === 'prod'}">
          <div class="adm-tab-icon-wrap">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/></svg>
          </div>
          <span class="adm-tab-label">Products</span>
        </button>
        <button class="adm-bottom-tab ${['sched', 'inv', 'sales', 'promo', 'fb', 'menu'].includes(currentView) || AdminState.moreSheetOpen ? 'active' : ''}" data-action="toggle-more-sheet" role="tab" aria-label="More navigation options">
          <div class="adm-tab-icon-wrap">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm12 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>
            ${lowStockCount > 0 ? `<span class="adm-nav-dot"></span>` : ''}
          </div>
          <span class="adm-tab-label">More</span>
        </button>
      </nav>

      <!-- Mobile More Sheet Backdrop & Drawer -->
      <div class="adm-sheet-backdrop ${AdminState.moreSheetOpen ? 'open' : ''}" data-action="close-more-sheet" aria-hidden="${!AdminState.moreSheetOpen}"></div>
      <div class="adm-more-sheet ${AdminState.moreSheetOpen ? 'open' : ''}" role="dialog" aria-modal="true" aria-label="More navigation options">
        <div class="adm-sheet-handle"></div>
        <div class="adm-sheet-header">
          <div class="adm-sheet-headtext">
            <span class="adm-sheet-title">More</span>
            <span class="adm-sheet-sub">Store tools and reports</span>
          </div>
          <button type="button" class="adm-sheet-close" data-action="close-more-sheet" aria-label="Close menu">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
        </div>

        <div class="adm-sheet-group">
          <div class="adm-sheet-section-title">Operations</div>
          <div class="adm-sheet-list">
            ${renderMoreRow({ tab: 'sched', title: 'Kitchen schedule', sub: 'Timeline and prep clock', icon: 'sched', tint: 'var(--surface-2)', fg: 'var(--brand-d)', active: currentView === 'sched' })}
          </div>
        </div>

        <div class="adm-sheet-group">
          <div class="adm-sheet-section-title">Catalog</div>
          <div class="adm-sheet-list">
            ${renderMoreRow({ tab: 'inv', title: 'Inventory', sub: 'Restock and safety minimums', icon: 'inv', tint: 'var(--status-low-bg)', fg: 'var(--status-low-ink)', active: currentView === 'inv', end: lowStockCount > 0 ? `<span class="adm-sheet-pill">${lowStockCount} low</span>` : '' })}
            ${renderMoreRow({ tab: 'promo', title: 'Promotions', sub: 'Discounts and deals', icon: 'promo', tint: 'var(--brand-tint)', fg: 'var(--brand-d)', active: currentView === 'promo' })}
          </div>
        </div>

        <div class="adm-sheet-group">
          <div class="adm-sheet-section-title">Insights</div>
          <div class="adm-sheet-list">
            ${renderMoreRow({ tab: 'sales', title: 'Sales reports', sub: 'Revenue analytics', icon: 'sales', tint: 'var(--brand-tint)', fg: 'var(--brand-d)', active: currentView === 'sales' })}
            ${renderMoreRow({ tab: 'fb', title: 'Customer reviews', sub: `${StorageService.getAverageRating()} ★ store rating`, icon: 'fb', tint: 'var(--status-low-bg)', fg: 'var(--status-low-ink)', active: currentView === 'fb' })}
          </div>
        </div>

        <div class="adm-sheet-group">
          <div class="adm-sheet-section-title">Store Ordering (${storeStatus.isOpen ? 'Open' : 'Closed'} · Auto-Closes 5 PM PHT)</div>
          <div class="adm-sheet-list">
            <div class="adm-sheet-store-box">
              <div class="adm-sheet-mode-pills" role="group" aria-label="Store ordering schedule mode">
                <button type="button" class="adm-mode-btn ${storeStatus.isOpen && storeMode === 'open_today' ? 'active is-open' : ''}" data-action="set-store-mode" data-mode="open_today">Open (5 PM)</button>
                <button type="button" class="adm-mode-btn ${storeStatus.isOpen && storeMode === 'open' ? 'active is-open' : ''}" data-action="set-store-mode" data-mode="open">Force Open</button>
                <button type="button" class="adm-mode-btn ${!storeStatus.isOpen ? 'active is-closed' : ''}" data-action="set-store-mode" data-mode="closed">Close Store</button>
              </div>
            </div>
          </div>
        </div>

        <div class="adm-sheet-group">
          <div class="adm-sheet-section-title">POS Audio Alerts</div>
          <div class="adm-sheet-list">
            <button type="button" class="adm-sheet-row" data-action="toggle-pos-sound">
              <span class="adm-sheet-ico" style="--tint:${SoundService.isEnabled() ? '#dcfce7' : 'var(--surface-2)'};--fg:${SoundService.isEnabled() ? '#15803d' : 'var(--mu)'}">
                <svg viewBox="0 0 24 24" aria-hidden="true">${MORE_ICONS.bolt}</svg>
              </span>
              <span class="adm-sheet-txt">
                <b>Incoming Order Chime</b>
                <small>${SoundService.isEnabled() ? 'Audio alert active · Tap to mute' : 'Audio muted · Tap to enable & test'}</small>
              </span>
              <span class="adm-sheet-end">
                <span class="chip ${SoundService.isEnabled() ? 'ok' : ''}" style="font-size:11px">${SoundService.isEnabled() ? 'ON' : 'MUTED'}</span>
              </span>
            </button>
          </div>
        </div>

        <div class="adm-sheet-footer-actions">
          <a class="adm-sheet-store-link" href="index.html">
            <svg viewBox="0 0 24 24" aria-hidden="true">${MORE_ICONS.store}</svg>
            Open customer storefront
          </a>
          <button type="button" class="adm-sheet-store-link" data-action="open-change-password-modal" style="width:100%;justify-content:center;cursor:pointer">
            Change Owner Password
          </button>
          <button type="button" class="adm-sheet-logout-btn" data-action="admin-logout">
            <svg viewBox="0 0 24 24" aria-hidden="true">${MORE_ICONS.logout}</svg>
            Log out
          </button>
        </div>
      </div>

      <!-- GCash Receipt Verification & Account Modals -->
      ${renderReceiptModal()}
      ${renderCancelOrderModal()}
      ${renderChangePasswordModal()}
    </div>
  `;
}

/* ==========================================================================
   EVENT DELEGATION (Admin Actions)
   ========================================================================== */
document.addEventListener('click', e => {
  // Product modal backdrop click dismissal
  if (e.target.id === 'product-modal') {
    closeProductModal();
    return;
  }

  // Promotion modal backdrop click dismissal
  if (e.target.id === 'promo-modal') {
    AdminState.editingPromoId = null;
    AdminState.promoModalData = null;
    renderAdminApp();
    return;
  }

  // Confirmation modal (#modal) backdrop click dismissal
  if (e.target.id === 'modal') {
    e.target.classList.remove('on');
    return;
  }

  // Receipt & Forgot Credentials modal backdrop click dismissal (only outside card)
  if (e.target.id === 'receipt-modal-overlay') {
    AdminState.receiptModalOrderId = null;
    renderAdminApp();
    return;
  }
  if (e.target.id === 'cancel-modal-overlay') {
    AdminState.cancelModalOrderId = null;
    renderAdminApp();
    return;
  }
  if (e.target.id === 'change-pw-modal-overlay') {
    AdminState.showChangePasswordModal = false;
    AdminState.changePasswordError = '';
    renderAdminApp();
    return;
  }
  if (e.target.id === 'forgot-modal-overlay') {
    AdminState.showForgotModal = false;
    renderAdminLogin();
    return;
  }

  // Close catalog product card menu if clicking outside
  if (AdminState.prodCardMenuOpenId !== null && !e.target.closest('.adm-prods-menu-wrap')) {
    AdminState.prodCardMenuOpenId = null;
    document.querySelectorAll('.adm-prods-dropdown-menu').forEach(m => m.remove());
    document.querySelectorAll('.adm-prods-menu-trigger.active').forEach(t => t.classList.remove('active'));
  }

  const btn = e.target.closest('[data-action]');
  if (!btn) return;

  const action = btn.dataset.action;
  const id = btn.dataset.id;
  const tab = btn.dataset.tab;

  if (action === 'reload-page') {
    location.reload();
    return;
  }

  // Sales CSV Export & Change Owner Password Modal
  if (action === 'export-sales-csv') {
    exportSalesCsv();
    return;
  } else if (action === 'open-change-password-modal') {
    AdminState.moreSheetOpen = false;
    AdminState.showChangePasswordModal = true;
    AdminState.changePasswordError = '';
    renderAdminApp();
    return;
  } else if (action === 'close-change-password-modal') {
    AdminState.showChangePasswordModal = false;
    AdminState.changePasswordError = '';
    renderAdminApp();
    return;
  }

  // Forgot Credentials Modal
  if (action === 'toggle-forgot-modal') {
    AdminState.showForgotModal = !AdminState.showForgotModal;
    AdminState.recoverError = '';
    renderAdminLogin();
    return;
  } else if (action === 'close-forgot-modal') {
    AdminState.showForgotModal = false;
    AdminState.recoverError = '';
    renderAdminLogin();
    return;
  }

  // Toggle Password Visibility in Login
  if (action === 'toggle-login-password') {
    const pwInput = $('#login-password');
    if (!pwInput) return;
    const isPassword = pwInput.type === 'password';
    pwInput.type = isPassword ? 'text' : 'password';
    btn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
    btn.setAttribute('title', isPassword ? 'Hide password' : 'Show password');
    btn.innerHTML = isPassword
      ? `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.44-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/></svg>`
      : `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>`;
    pwInput.focus();
    return;
  }

  // GCash Receipt Verification Modal Actions
  if (action === 'view-receipt-proof') {
    AdminState.receiptModalOrderId = Number(id);
    renderAdminApp();
    return;
  } else if (action === 'close-receipt-modal') {
    AdminState.receiptModalOrderId = null;
    renderAdminApp();
    return;
  } else if (action === 'copy-gcash-ref') {
    const ref = btn.dataset.ref || '';
    if (navigator.clipboard && ref) {
      navigator.clipboard.writeText(ref).then(() => {
        toast(`Copied GCash Ref: ${ref}`);
      }).catch(() => {
        toast(`GCash Ref: ${ref}`);
      });
    } else {
      toast(`GCash Ref: ${ref}`);
    }
    return;
  } else if (action === 'modal-order-advance') {
    const orderId = Number(id);
    const res = StorageService.advanceOrderStatus(orderId);
    if (res && res.success) {
      AdminState.receiptModalOrderId = null;
      toast(`Order #${orderId} verified → ${ORDER_STATUS_LABELS[res.order.st]}`);
      if (AdminState.newOrderHighlightId === orderId) {
        AdminState.newOrderHighlightId = null;
      }
      renderAdminApp();
    } else {
      toast((res && res.error) || 'Cannot advance order status');
    }
    return;
  }

  // Store Open / Closed Mode Control
  if (action === 'set-store-mode') {
    const targetMode = btn.dataset.mode;
    btn.disabled = true;
    StorageService.setStoreMode(targetMode).then(res => {
      if (res && res.success) {
        const st = res.storeStatus || StorageService.getStoreStatus();
        toast(`Store ordering: ${st.statusLabel}`);
      } else {
        toast((res && res.error) || 'Failed to update store ordering mode.');
      }
      renderAdminApp();
    }).catch(() => {
      toast('Unable to update store ordering mode.');
      renderAdminApp();
    });
    return;
  }

  // POS Audio Chime Actions (Phase 5)
  if (action === 'toggle-pos-sound') {
    const isNowOn = SoundService.toggle();
    toast(isNowOn ? 'POS Audio Chime: ENABLED' : 'POS Audio Chime: MUTED');
    renderAdminApp();
    return;
  }

  // View navigation
  if (action === 'go-tab') {
    AdminState.moreSheetOpen = false;
    navigateAdmin(tab);
  } else if (action === 'toggle-more-sheet') {
    AdminState.moreSheetOpen = !AdminState.moreSheetOpen;
    renderAdminApp();
  } else if (action === 'close-more-sheet') {
    AdminState.moreSheetOpen = false;
    renderAdminApp();
  } else if (action === 'toggle-demo-tools') {
    AdminState.demoToolsOpen = !AdminState.demoToolsOpen;
    renderAdminApp();
  } else if (action === 'set-inv-filter') {
    AdminState.invFilter = btn.dataset.filter;
    renderAdminApp();
  } else if (action === 'quick-restock-add') {
    const amt = Number(btn.dataset.amt) || 10;
    const p = StorageService.getProductById(id);
    if (p) {
      StorageService.updateProduct(id, { stock: p.stock + amt });
      StorageService.addLog(`Quick restocked +${amt} for ${p.n}`);
      toast(`Restocked +${amt} for ${p.n}`);
      renderAdminApp();
    }
  } else if (action === 'restock-all-low') {
    const low = StorageService.getProducts().filter(StorageService.isLowStock);
    low.forEach(p => {
      StorageService.updateProduct(p.id, { stock: p.stock + 10 });
    });
    StorageService.addLog(`Restocked +10 to all ${low.length} low-stock items`);
    toast(`Restocked +10 to ${low.length} low-stock items`);
    renderAdminApp();
  } else if (action === 'toggle-admin-search') {
    AdminState.showSearchBar = !AdminState.showSearchBar;
    renderAdminApp();
    if (AdminState.showSearchBar) {
      setTimeout(() => {
        const input = $('#input-global-admin-search');
        if (input) input.focus();
      }, 50);
    }
  }

  // Admin Logout
  else if (action === 'admin-logout') {
    StorageService.logoutOwner();
    toast('Logged out of admin session');
    renderAdminLogin();
  }

  // Reset demo data
  else if (action === 'reset-admin-data') {
    ask('Reset all store, products, and order data back to factory defaults?', () => {
      StorageService.resetToDefaults();
      toast('Demo data reset successfully');
      renderAdminApp();
    });
  }

  // Order status advance & cancellation
  else if (action === 'order-advance') {
    if (AdminState.newOrderHighlightId === Number(id)) {
      AdminState.newOrderHighlightId = null;
    }
    const targetOrder = StorageService.getOrderById(id);
    if (targetOrder && targetOrder.st === 0) {
      AdminState.receiptModalOrderId = Number(id);
      toast('Please verify the GCash receipt & reference number before accepting.');
      renderAdminApp();
      return;
    }
    const res = StorageService.advanceOrderStatus(id);
    if (res.success) {
      toast(`Order #${id} → ${ORDER_STATUS_LABELS[res.order.st]}`);
      renderAdminApp();
    } else {
      toast(res.error || 'Cannot advance status');
    }
  } else if (action === 'order-cancel') {
    if (AdminState.newOrderHighlightId === Number(id)) {
      AdminState.newOrderHighlightId = null;
    }
    const o = StorageService.getOrderById(id);
    if (!o) return;
    AdminState.receiptModalOrderId = null;
    AdminState.cancelModalOrderId = Number(id);
    AdminState.cancelReasonPreset = o.st === 2
      ? 'Order prepared & paid via GCash — Unclaimed by customer at closing time (No-show)'
      : 'GCash payment not received in store account';
    AdminState.cancelReasonCustom = '';
    renderAdminApp();
  } else if (action === 'close-cancel-modal') {
    AdminState.cancelModalOrderId = null;
    renderAdminApp();
  } else if (action === 'select-cancel-preset') {
    const customInp = $('#input-cancel-reason-custom');
    if (customInp) AdminState.cancelReasonCustom = customInp.value;
    AdminState.cancelReasonPreset = btn.dataset.reason || 'GCash payment not received in store account';
    renderAdminApp();
  } else if (action === 'confirm-order-cancel') {
    const orderId = Number(id);
    const customInp = $('#input-cancel-reason-custom');
    const customText = customInp ? customInp.value.trim() : '';
    const presetText = AdminState.cancelReasonPreset || 'GCash payment not received in store account';
    const finalReason = customText ? `${presetText} (${customText})` : presetText;
    AdminState.cancelModalOrderId = null;
    StorageService.cancelOrder(orderId, finalReason);
    toast(`Order #${orderId} cancelled: ${presetText}`);
    renderAdminApp();
  } else if (action === 'set-order-filter') {
    AdminState.orderFilter = btn.dataset.filter;
    renderAdminApp();
  } else if (action === 'set-prep-filter') {
    AdminState.prepFilter = btn.dataset.filter;
    renderAdminApp();
  }

  // Product operations
  else if (action === 'toggle-list-row') {
    if (window.innerWidth >= 900) return;
    const prodId = Number(id);
    const wasOpen = AdminState.prodExpandedRowId === prodId;

    document.querySelectorAll('.adm-prods-list-row.is-expanded').forEach(r => {
      r.classList.remove('is-expanded');
      const hdr = r.querySelector('[data-action="toggle-list-row"]');
      if (hdr) hdr.setAttribute('aria-expanded', 'false');
    });

    if (!wasOpen) {
      const thisRow = btn.closest('.adm-prods-list-row');
      if (thisRow) {
        thisRow.classList.add('is-expanded');
        btn.setAttribute('aria-expanded', 'true');
        AdminState.prodExpandedRowId = prodId;
      }
    } else {
      AdminState.prodExpandedRowId = null;
    }
  } else if (action === 'toggle-avail') {
    handleToggleAvail(Number(id));
  } else if (action === 'quick-restock') {
    const p = StorageService.getProductById(id);
    if (p) {
      StorageService.updateProduct(id, { stock: p.stock + 10 });
      StorageService.addLog(`Quick restock +10 for ${p.n}`);
      toast(`${p.n}: +10 added → ${p.stock} in stock`);
      renderAdminApp();
    }
  } else if (action === 'step-stock-inc') {
    handleStockStep(Number(id), 1);
  } else if (action === 'step-stock-dec') {
    handleStockStep(Number(id), -1);
  } else if (action === 'batch-restock') {
    const input = $(`#restock-qty-${id}`);
    const qty = Math.floor(Number(input ? input.value : 10));
    const p = StorageService.getProductById(id);
    if (p && qty > 0) {
      StorageService.updateProduct(id, { stock: p.stock + qty });
      StorageService.addLog(`Restocked +${qty} ${p.n}`);
      toast(`${p.n}: +${qty} added → ${p.stock} in stock`);
      renderAdminApp();
    }
  } else if (action === 'batch-deduct') {
    const input = $(`#restock-qty-${id}`);
    const qty = Math.floor(Number(input ? input.value : 10));
    const p = StorageService.getProductById(id);
    if (p && qty > 0) {
      const newStock = Math.max(0, p.stock - qty);
      StorageService.updateProduct(id, { stock: newStock });
      StorageService.addLog(`Deducted −${qty} ${p.n}`);
      toast(`${p.n}: −${qty} deducted → ${newStock} in stock`);
      renderAdminApp();
    }
  } else if (action === 'delete-prod') {
    const p = StorageService.getProductById(id);
    if (!p) return;
    AdminState.prodCardMenuOpenId = null;
    document.querySelectorAll('.adm-prods-dropdown-menu').forEach(m => m.remove());
    ask(`Delete "${p.n}" from the catalog? This action cannot be undone.`, () => {
      const res = StorageService.deleteProduct(id);
      if (res && res.success) {
        toast(`Product "${p.n}" deleted`);
        renderAdminApp();
      } else {
        toast((res && res.error) || 'Failed to delete product');
      }
    });
  }

  // Open Edit / Add Product Modal & Catalog Controls
  else if (action === 'open-edit-modal') {
    openProductModal(Number(id));
  } else if (action === 'open-add-product') {
    openProductModal(null);
  } else if (action === 'toggle-prod-menu') {
    const pId = Number(id);
    const wrap = btn.closest('.adm-prods-menu-wrap');
    if (!wrap) return;
    const wasOpen = wrap.querySelector('.adm-prods-dropdown-menu');
    document.querySelectorAll('.adm-prods-dropdown-menu').forEach(m => m.remove());
    document.querySelectorAll('.adm-prods-menu-trigger.active').forEach(t => {
      t.classList.remove('active');
      t.setAttribute('aria-expanded', 'false');
    });
    if (!wasOpen) {
      AdminState.prodCardMenuOpenId = pId;
      btn.classList.add('active');
      btn.setAttribute('aria-expanded', 'true');
      const menu = document.createElement('div');
      menu.className = 'adm-prods-dropdown-menu';
      menu.setAttribute('role', 'menu');
      menu.innerHTML = `
        <button type="button" class="adm-prods-menu-item danger" role="menuitem" data-action="delete-prod" data-id="${pId}">
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
          <span>Delete product</span>
        </button>
      `;
      wrap.appendChild(menu);
      const delBtn = menu.querySelector('button');
      if (delBtn) delBtn.focus();
    } else {
      AdminState.prodCardMenuOpenId = null;
    }
  } else if (action === 'set-prod-filter') {
    AdminState.prodFilter = btn.dataset.filter || 'All';
    renderAdminApp();
  } else if (action === 'clear-prod-filters') {
    AdminState.prodFilter = 'All';
    AdminState.prodSearchQuery = '';
    renderAdminApp();
    const searchInp = document.getElementById('input-admin-prod-search');
    if (searchInp) searchInp.focus();
  } else if (action === 'set-prod-view-mode') {
    AdminState.prodViewMode = btn.dataset.mode || 'cards';
    renderAdminApp();
  } else if (action === 'clear-prod-search') {
    AdminState.prodSearchQuery = '';
    renderAdminApp();
    const searchInp = document.getElementById('input-admin-prod-search');
    if (searchInp) searchInp.focus();
  } else if (action === 'modal-close-prod') {
    closeProductModal();
  } else if (action === 'modal-save-prod') {
    saveProductModal();
  } else if (action === 'modal-reset-art') {
    if (AdminState.productModalData) {
      AdminState.productModalData.image = null;
      refreshProductModal();
      toast('Using default vector illustration');
    }
  } else if (action === 'manage-promotions') {
    const go = () => {
      closeProductModal(true);
      navigateAdmin('promo');
    };
    if (isProductModalDirty()) {
      ask('You have unsaved changes to this product. Leave without saving and go to Promotions?', go);
    } else {
      go();
    }
  }

  // Promotions Management Actions
  else if (action === 'open-create-promo-modal') {
    AdminState.editingPromoId = 'new';
    AdminState.promoModalData = {
      title: '',
      desc: '',
      image: null,
      imageProductId: null,
      type: 'pct',
      value: 20,
      productIds: StorageService.getProducts().slice(0, 3).map(p => p.id),
      start: StorageService.getManilaDateString(),
      end: '',
      noEndDate: true,
      active: true,
      published: true,
      errors: {}
    };
    renderAdminApp();
  } else if (action === 'open-edit-promo-modal') {
    const promo = StorageService.getPromotionById(id);
    if (promo) {
      AdminState.editingPromoId = promo.id;
      AdminState.promoModalData = {
        ...JSON.parse(JSON.stringify(promo)),
        imageProductId: promo.imageProductId ? Number(promo.imageProductId) : null,
        noEndDate: !promo.end,
        errors: {}
      };
      AdminState.promoCardMenuOpenId = null;
      renderAdminApp();
    }
  } else if (action === 'close-promo-modal') {
    AdminState.editingPromoId = null;
    AdminState.promoModalData = null;
    renderAdminApp();
  } else if (action === 'set-promo-filter') {
    AdminState.promoFilter = btn.dataset.filter || 'All';
    renderAdminApp();
  } else if (action === 'set-promo-view-tab') {
    AdminState.promoViewTab = btn.dataset.tab || 'promos';
    renderAdminApp();
  } else if (action === 'set-promo-all-prods-filter') {
    AdminState.promoAllProdsFilter = btn.dataset.filter || 'All';
    renderAdminApp();
  } else if (action === 'clear-all-prods-filter') {
    AdminState.promoAllProdsFilter = 'All';
    AdminState.promoAllProdsSearch = '';
    renderAdminApp();
  } else if (action === 'toggle-promo-prod-select') {
    const prodId = Number(id);
    const isChecked = btn.type === 'checkbox' ? btn.checked : !AdminState.promoSelectedProdIds.includes(prodId);
    if (isChecked) {
      if (!AdminState.promoSelectedProdIds.includes(prodId)) {
        AdminState.promoSelectedProdIds.push(prodId);
      }
    } else {
      AdminState.promoSelectedProdIds = AdminState.promoSelectedProdIds.filter(x => x !== prodId);
    }
    renderAdminApp();
  } else if (action === 'toggle-select-all-filtered-prods') {
    let prods = StorageService.getProducts();
    const search = (AdminState.promoAllProdsSearch || '').trim().toLowerCase();
    const filter = AdminState.promoAllProdsFilter || 'All';
    if (search) {
      prods = prods.filter(p => p.n.toLowerCase().includes(search) || (p.desc || '').toLowerCase().includes(search));
    }
    if (filter === 'Promoted') {
      prods = prods.filter(p => getProductPromotionDisplay(p).isPromoted);
    } else if (filter === 'Not promoted') {
      prods = prods.filter(p => !getProductPromotionDisplay(p).isPromoted);
    } else if (filter === 'Lemonade') {
      prods = prods.filter(p => p.cat === 'Lemonade');
    } else if (filter === 'Cake') {
      prods = prods.filter(p => p.cat === 'Cake');
    }
    const filteredIds = prods.map(p => p.id);
    const allSelected = filteredIds.length > 0 && filteredIds.every(pid => AdminState.promoSelectedProdIds.includes(pid));
    if (allSelected) {
      AdminState.promoSelectedProdIds = AdminState.promoSelectedProdIds.filter(pid => !filteredIds.includes(pid));
    } else {
      const merged = new Set([...AdminState.promoSelectedProdIds, ...filteredIds]);
      AdminState.promoSelectedProdIds = Array.from(merged);
    }
    renderAdminApp();
  } else if (action === 'clear-promo-prod-select') {
    AdminState.promoSelectedProdIds = [];
    renderAdminApp();
  } else if (action === 'create-promo-from-selection') {
    AdminState.promoSearchQuery = '';
    AdminState.promoCategoryFilter = 'All';
    AdminState.editingPromoId = 'new';
    AdminState.promoModalData = {
      title: '',
      desc: '',
      image: null,
      imageProductId: null,
      type: 'pct',
      value: 20,
      productIds: [...AdminState.promoSelectedProdIds],
      start: StorageService.getManilaDateString(),
      end: '',
      noEndDate: true,
      active: true,
      published: true,
      errors: {}
    };
    renderAdminApp();
  } else if (action === 'promote-single-prod') {
    const prodId = Number(id);
    AdminState.promoSearchQuery = '';
    AdminState.promoCategoryFilter = 'All';
    AdminState.editingPromoId = 'new';
    AdminState.promoModalData = {
      title: '',
      desc: '',
      image: null,
      imageProductId: null,
      type: 'pct',
      value: 20,
      productIds: [prodId],
      start: StorageService.getManilaDateString(),
      end: '',
      noEndDate: true,
      active: true,
      published: true,
      errors: {}
    };
    renderAdminApp();
  } else if (action === 'toggle-promo-live') {
    const res = StorageService.togglePromotionLive(id);
    if (res.success) {
      toast(`Promotion "${res.promo.title}" is now ${res.promo.active ? 'Live' : 'Paused'}`);
      renderAdminApp();
    }
  } else if (action === 'toggle-promo-menu') {
    AdminState.promoCardMenuOpenId = AdminState.promoCardMenuOpenId === Number(id) ? null : Number(id);
    renderAdminApp();
  } else if (action === 'duplicate-promo') {
    const res = StorageService.duplicatePromotion(id);
    if (res.success) {
      toast(`Promotion duplicated as draft`);
      AdminState.promoCardMenuOpenId = null;
      renderAdminApp();
    }
  } else if (action === 'delete-promo') {
    const promo = StorageService.getPromotionById(id);
    if (promo) {
      ask(`Delete promotion "${promo.title}"? This action cannot be undone.`, () => {
        StorageService.deletePromotion(id);
        toast(`Promotion "${promo.title}" deleted`);
        AdminState.promoCardMenuOpenId = null;
        renderAdminApp();
      });
    }
  } else if (action === 'set-promo-type') {
    if (AdminState.promoModalData) {
      AdminState.promoModalData.type = btn.dataset.type;
      refreshPromoModal();
    }
  } else if (action === 'toggle-no-end-date') {
    if (AdminState.promoModalData) {
      if (btn.type === 'checkbox') {
        AdminState.promoModalData.noEndDate = btn.checked;
      } else {
        AdminState.promoModalData.noEndDate = !AdminState.promoModalData.noEndDate;
      }
      if (AdminState.promoModalData.noEndDate) {
        AdminState.promoModalData.end = '';
      }
      refreshPromoModal();
    }
  } else if (action === 'toggle-product-pick') {
    if (AdminState.promoModalData) {
      const prodId = Number(id);
      let ids = AdminState.promoModalData.productIds || [];
      const shouldInclude = btn.type === 'checkbox' ? btn.checked : !ids.includes(prodId);
      if (shouldInclude) {
        if (!ids.includes(prodId)) ids = [...ids, prodId];
      } else {
        ids = ids.filter(x => x !== prodId);
      }
      AdminState.promoModalData.productIds = ids;
      if (AdminState.promoModalData.errors && ids.length > 0) {
        delete AdminState.promoModalData.errors.products;
      }
      refreshPromoModal();
    }
  } else if (action === 'toggle-select-all-promo-prods') {
    if (AdminState.promoModalData) {
      let prods = StorageService.getProducts();
      if (AdminState.promoCategoryFilter && AdminState.promoCategoryFilter !== 'All') {
        prods = prods.filter(p => p.cat === AdminState.promoCategoryFilter);
      }
      const matchingIds = prods.map(p => p.id);
      const allSelected = matchingIds.every(pid => (AdminState.promoModalData.productIds || []).includes(pid));
      if (allSelected) {
        AdminState.promoModalData.productIds = (AdminState.promoModalData.productIds || []).filter(pid => !matchingIds.includes(pid));
      } else {
        const merged = new Set([...(AdminState.promoModalData.productIds || []), ...matchingIds]);
        AdminState.promoModalData.productIds = Array.from(merged);
      }
      if (AdminState.promoModalData.errors && AdminState.promoModalData.productIds.length > 0) {
        delete AdminState.promoModalData.errors.products;
      }
      refreshPromoModal();
    }
  } else if (action === 'set-promo-cat-filter') {
    AdminState.promoCategoryFilter = btn.dataset.cat || 'All';
    refreshPromoModal();
  } else if (action === 'toggle-product-photo-picker') {
    if (AdminState.promoModalData) {
      AdminState.promoModalData.showProductPhotoPicker = !AdminState.promoModalData.showProductPhotoPicker;
      refreshPromoModal();
    }
  } else if (action === 'select-product-photo') {
    if (AdminState.promoModalData) {
      const prod = StorageService.getProductById(id);
      if (prod) {
        AdminState.promoModalData.image = null;
        AdminState.promoModalData.imageProductId = prod.id;
        AdminState.promoModalData.showProductPhotoPicker = false;
        refreshPromoModal();
      }
    }
  } else if (action === 'remove-promo-banner') {
    if (AdminState.promoModalData) {
      AdminState.promoModalData.image = null;
      AdminState.promoModalData.imageProductId = null;
      refreshPromoModal();
    }
  } else if (action === 'save-promo-draft') {
    if (AdminState.promoModalData) {
      const titleVal = $('#promo-title') ? $('#promo-title').value.trim() : (AdminState.promoModalData.title || '');
      const descVal = $('#promo-desc') ? $('#promo-desc').value.trim() : (AdminState.promoModalData.desc || '');
      const numVal = $('#promo-val') ? Number($('#promo-val').value) : AdminState.promoModalData.value;
      const startVal = $('#promo-start') ? $('#promo-start').value : (AdminState.promoModalData.start || '');
      const endVal = AdminState.promoModalData.noEndDate ? '' : ($('#promo-end') ? $('#promo-end').value : (AdminState.promoModalData.end || ''));

      AdminState.promoModalData.title = titleVal;
      AdminState.promoModalData.desc = descVal;
      AdminState.promoModalData.value = numVal;
      AdminState.promoModalData.start = startVal;
      AdminState.promoModalData.end = endVal;

      if (!titleVal) {
        AdminState.promoModalData.errors = { title: 'Promotion title is required to save draft.' };
        refreshPromoModal();
        $('#promo-title')?.focus();
        return;
      }

      StorageService.savePromotion({
        ...AdminState.promoModalData,
        published: false,
        active: false
      });

      toast('Promotion saved as draft');
      AdminState.editingPromoId = null;
      AdminState.promoModalData = null;
      AdminState.promoSelectedProdIds = [];
      renderAdminApp();
    }
  } else if (action === 'publish-promo') {
    if (AdminState.promoModalData) {
      const titleVal = $('#promo-title') ? $('#promo-title').value.trim() : (AdminState.promoModalData.title || '');
      const descVal = $('#promo-desc') ? $('#promo-desc').value.trim() : (AdminState.promoModalData.desc || '');
      const numVal = $('#promo-val') ? Number($('#promo-val').value) : AdminState.promoModalData.value;
      const startVal = $('#promo-start') ? $('#promo-start').value : (AdminState.promoModalData.start || '');
      const endVal = AdminState.promoModalData.noEndDate ? '' : ($('#promo-end') ? $('#promo-end').value : (AdminState.promoModalData.end || ''));

      AdminState.promoModalData.title = titleVal;
      AdminState.promoModalData.desc = descVal;
      AdminState.promoModalData.value = numVal;
      AdminState.promoModalData.start = startVal;
      AdminState.promoModalData.end = endVal;

      const errors = validatePromotionModalData(AdminState.promoModalData);
      if (Object.keys(errors).length > 0) {
        AdminState.promoModalData.errors = errors;
        refreshPromoModal();
        setTimeout(() => {
          if (errors.title) $('#promo-title')?.focus();
          else if (errors.value) $('#promo-val')?.focus();
          else if (errors.products) $('#promo-prod-search')?.focus();
          else if (errors.dates) $('#promo-end')?.focus();
        }, 50);
        return;
      }

      StorageService.savePromotion({
        ...AdminState.promoModalData,
        published: true,
        active: true
      });

      toast('Promotion published successfully!');
      AdminState.editingPromoId = null;
      AdminState.promoModalData = null;
      AdminState.promoSelectedProdIds = [];
      renderAdminApp();
    }
  }

  // Review & Sales Filters
  else if (action === 'set-review-filter') {
    AdminState.reviewFilter = Number(btn.dataset.rating) || 0;
    renderAdminApp();
  } else if (action === 'set-sales-period') {
    AdminState.salesPeriod = btn.dataset.period;
    renderAdminApp();
  }
});

// Specific input & form change handlers
document.addEventListener('input', e => {
  const target = e.target;

  // Catalog search input
  if (target.id === 'input-admin-prod-search') {
    AdminState.prodSearchQuery = target.value;
    const caret = [target.selectionStart, target.selectionEnd];
    renderAdminApp();
    const newInp = document.getElementById('input-admin-prod-search');
    if (newInp) {
      newInp.focus();
      try { newInp.setSelectionRange(caret[0], caret[1]); } catch (err) { }
    }
    return;
  }

  // Global search input & orders search
  if (target.id === 'input-global-admin-search' || target.id === 'input-admin-order-search') {
    AdminState.searchQuery = target.value;
    renderAdminApp();
    return;
  }

  // Live promotion input updates for instant storefront preview
  if (['promo-title', 'promo-desc', 'promo-val', 'promo-start', 'promo-end'].includes(target.id)) {
    if (AdminState.promoModalData) {
      if (target.id === 'promo-title') AdminState.promoModalData.title = target.value;
      if (target.id === 'promo-desc') AdminState.promoModalData.desc = target.value;
      if (target.id === 'promo-val') AdminState.promoModalData.value = target.value === '' ? '' : Number(target.value);
      if (target.id === 'promo-start') AdminState.promoModalData.start = target.value;
      if (target.id === 'promo-end') AdminState.promoModalData.end = target.value;
      updateStorefrontPreview();
    }
  }

  // Promotion product search filter
  if (target.id === 'promo-prod-search') {
    AdminState.promoSearchQuery = target.value;
    refreshPromoModal();
  }

  // Promotions All products search
  if (target.id === 'input-promo-all-prods-search') {
    AdminState.promoAllProdsSearch = target.value;
    renderAdminApp();
  }
});

document.addEventListener('change', async e => {
  const target = e.target;
  const action = target.dataset.action;
  const id = target.dataset.id;

  // Sort select for product catalog
  if (target.id === 'select-prod-sort') {
    AdminState.prodSort = target.value;
    renderAdminApp();
    return;
  }

  // Quick promotion discount type inside product modal
  if (target.id === 'edit-prod-promo-type') {
    if (AdminState.productModalData) {
      AdminState.productModalData.promoType = target.value;
      refreshProductModal();
    }
    return;
  }

  // Product photo file upload inside unified product modal
  if (target.id === 'input-product-photo' && target.files && target.files[0]) {
    const file = target.files[0];
    const validationError = validateImageFile(file);
    if (validationError) {
      toast(validationError);
      target.value = '';
      return;
    }
    try {
      toast('Processing photo preview...');
      const dataUrl = await compressImage(file, 480, 480, 0.82);
      if (AdminState.productModalData) {
        AdminState.productModalData.image = dataUrl;
        if (AdminState.productModalData.errors) delete AdminState.productModalData.errors.photo;
        refreshProductModal();
        toast('Photo ready for product');
      }
    } catch (err) {
      toast('Failed to process image file: ' + (err.message || 'Error'));
    }
    return;
  }

  // Inline Price & Stock edits in catalog (change event fallback)
  if (action === 'inline-price') {
    handleInlinePriceBlurOrEnter(target);
    return;
  } else if (action === 'inline-stock') {
    handleInlineStockBlurOrEnter(target);
    return;
  } else if (action === 'inline-min') {
    const val = Math.max(1, Number(target.value) || 10);
    StorageService.updateProduct(id, { min: val });
    toast('Safety threshold updated');
  } else if (action === 'reschedule-order') {
    StorageService.rescheduleOrder(id, target.value);
    toast(`Order #${id} rescheduled to ${target.value}`);
    renderAdminApp();
  } else if (action === 'toggle-item-done') {
    const itemIndex = Number(target.dataset.idx);
    StorageService.toggleOrderItemDone(id, itemIndex, target.checked);
  }

  // Promotion date change via native date picker
  if (target.id === 'promo-start' || target.id === 'promo-end') {
    if (AdminState.promoModalData) {
      if (target.id === 'promo-start') AdminState.promoModalData.start = target.value;
      if (target.id === 'promo-end') AdminState.promoModalData.end = target.value;
      updateStorefrontPreview();
    }
  }

  // Promotion Banner Upload
  if (target.id === 'input-promo-banner' && target.files && target.files[0]) {
    const file = target.files[0];
    const validationError = validateImageFile(file);
    if (validationError) {
      toast(validationError);
      target.value = '';
      return;
    }
    try {
      toast('Processing banner image...');
      const dataUrl = await compressImage(file, 1200, 800, 0.82);
      if (AdminState.promoModalData) {
        AdminState.promoModalData.image = dataUrl;
        AdminState.promoModalData.imageProductId = null;
        refreshPromoModal();
        toast('Banner image attached!');
      }
    } catch (err) {
      toast('Failed to process banner image.');
    }
  }
});

// Capture-phase listener for inline price & stock edits
document.addEventListener('blur', e => {
  const target = e.target;
  if (!target || !target.dataset) return;
  const action = target.dataset.action;
  if (action === 'inline-price') {
    handleInlinePriceBlurOrEnter(target);
  } else if (action === 'inline-stock') {
    handleInlineStockBlurOrEnter(target);
  }
}, true);

// Dropdown dismissal and miscellaneous click handlers
document.addEventListener('click', e => {
  // Close promo card overflow dropdown when clicking outside
  if (!e.target.closest('.adm-overflow-wrap') && AdminState.promoCardMenuOpenId !== null) {
    AdminState.promoCardMenuOpenId = null;
    renderAdminApp();
  }
});

// Accessible Keydown Handler
document.addEventListener('keydown', e => {
  // Enter or Space key handling
  if (e.key === 'Enter' || e.key === ' ') {
    const active = document.activeElement;
    if (active && active.dataset) {
      if (active.dataset.action === 'inline-price' || active.dataset.action === 'inline-stock') {
        if (e.key === 'Enter') {
          e.preventDefault();
          active.blur();
          return;
        }
      } else if (active.dataset.action === 'toggle-list-row') {
        e.preventDefault();
        active.click();
        return;
      }
    }
  }

  // Escape key handling
  if (e.key === 'Escape') {
    if (AdminState.prodCardMenuOpenId !== null) {
      AdminState.prodCardMenuOpenId = null;
      document.querySelectorAll('.adm-prods-dropdown-menu').forEach(m => m.remove());
      document.querySelectorAll('.adm-prods-menu-trigger.active').forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-expanded', 'false');
        t.focus();
      });
      return;
    }
    if (AdminState.receiptModalOrderId !== null) {
      AdminState.receiptModalOrderId = null;
      renderAdminApp();
      return;
    }
    if (AdminState.productModalData !== null) {
      closeProductModal();
      return;
    }
    if (AdminState.promoCardMenuOpenId !== null) {
      AdminState.promoCardMenuOpenId = null;
      renderAdminApp();
      return;
    }
    if (AdminState.editingPromoId !== null) {
      AdminState.editingPromoId = null;
      AdminState.promoModalData = null;
      renderAdminApp();
      return;
    }
    if (AdminState.moreSheetOpen) {
      AdminState.moreSheetOpen = false;
      renderAdminApp();
      return;
    }
    if (AdminState.editingProductId) {
      AdminState.editingProductId = null;
      renderAdminApp();
      return;
    }
  }

  // Focus trap inside Product Modal
  if (e.key === 'Tab') {
    const host = document.getElementById('product-modal');
    if (host && host.style.display !== 'none' && AdminState.productModalData) {
      const focusables = Array.from(host.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )).filter(el => el.offsetWidth > 0 || el.offsetHeight > 0);
      if (focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !host.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !host.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    }
  }
});

/* ==========================================================================
   REAL-TIME POS AUDIO CHIME & VISUAL ALERTS (Phase 5)
   Listens for incoming orders placed via mobile or online checkout
   ========================================================================== */
window.addEventListener('lemonotw:new-order', e => {
  const newOrder = e.detail;
  if (!newOrder || !StorageService.isOwnerLoggedIn()) return;

  const orderId = Number(newOrder.id);

  // 1. Synthesize and play POS incoming order chime via Web Audio API
  SoundService.playOrderChime();

  // 2. Set pulsating highlight on the newly arrived order card
  AdminState.newOrderHighlightId = orderId;
  if (AdminState._highlightTimeout) {
    clearTimeout(AdminState._highlightTimeout);
  }
  AdminState._highlightTimeout = setTimeout(() => {
    if (AdminState.newOrderHighlightId === orderId) {
      AdminState.newOrderHighlightId = null;
      if (AdminState.view === 'ord') {
        renderAdminApp();
      }
    }
  }, 25000);

  // 3. Bounce order badges in sidebar & bottom navigation
  document.querySelectorAll('.adm-nav-badge').forEach(badge => {
    badge.classList.remove('bounce');
    void badge.offsetWidth; // trigger reflow
    badge.classList.add('bounce');
  });

  // 4. Pop up high-visibility interactive toast alert
  const who = esc(newOrder.who || newOrder.name || 'Customer');
  const total = php(newOrder.amt || StorageService.getOrderTotal(newOrder));
  toast(`New Order #${orderId} from ${who} (${total})! Click to view`, {
    className: 'order-alert-toast',
    duration: 6500,
    onClick: () => {
      navigateAdmin('ord');
      AdminState.orderFilter = 'All';
      AdminState.newOrderHighlightId = orderId;
      renderAdminApp();
    }
  });

  // 5. If owner is currently looking at Orders queue, re-render to display the pulsating card immediately
  if (AdminState.view === 'ord') {
    renderAdminApp();
  }
});

/* ==========================================================================
   INITIALIZATION & BOOTSTRAP
   ========================================================================== */
function initAdminApp() {
  const favicon = document.createElement('link');
  favicon.rel = 'icon';
  favicon.href = APP_LOGO_SVG;
  document.head.appendChild(favicon);

  window.addEventListener('hashchange', () => {
    syncAdminRoute();
  });

  syncAdminRoute();

  // Lightweight check every 15s for Manila 10:00 AM / 5:00 PM schedule transitions
  setInterval(() => {
    const currentOpen = StorageService.getStoreStatus().isOpen;
    if (lastObservedAdminStoreOpenState !== null && currentOpen !== lastObservedAdminStoreOpenState) {
      lastObservedAdminStoreOpenState = currentOpen;
      if (StorageService.isOwnerLoggedIn()) {
        renderAdminApp();
      }
      toast(currentOpen
        ? 'Store is now open for online orders (10:00 AM PHT).'
        : 'Store auto-closed for the day (5:00 PM PHT).');
    }
  }, 15000);
}

// Delegated submit handler for in-app Change Owner Password modal
document.addEventListener('submit', async e => {
  if (e.target && e.target.id === 'form-change-owner-pw') {
    e.preventDefault();
    const form = e.target;
    const currentPassword = form.elements.currentPw.value;
    const newPassword = form.elements.newPw.value;
    const confirmPw = form.elements.confirmPw.value;
    const errEl = $('#change-pw-error');
    const submitBtn = $('#btn-submit-change-pw');

    if (newPassword !== confirmPw) {
      AdminState.changePasswordError = 'New password and confirmation do not match.';
      if (errEl) errEl.textContent = AdminState.changePasswordError;
      return;
    }
    if (newPassword.length < 8) {
      AdminState.changePasswordError = 'New password must be at least 8 characters long.';
      if (errEl) errEl.textContent = AdminState.changePasswordError;
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Updating...';
    }
    const res = await StorageService.changeOwnerPassword({ currentPassword, newPassword });
    if (res && res.success) {
      AdminState.showChangePasswordModal = false;
      AdminState.changePasswordError = '';
      toast('Owner password updated successfully!');
      renderAdminApp();
    } else {
      AdminState.changePasswordError = (res && res.error) || 'Failed to update password.';
      if (errEl) errEl.textContent = AdminState.changePasswordError;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Update Password';
      }
    }
  }
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdminApp);
} else {
  initAdminApp();
}
