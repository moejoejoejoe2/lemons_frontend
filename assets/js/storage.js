/**
 * LemonOTW — Pure Frontend Storage & Live Cross-Tab Sync Layer (storage.js)
 * 100% browser-only HTML/CSS/JS edition — zero backend, zero database server.
 * Persists state in localStorage and syncs live between Storefront & Admin tabs
 * via BroadcastChannel and the browser storage event.
 */

const STORAGE_KEYS = {
  APP_DATA: 'lemonotw_fe_app_data_v1',
  CUSTOMER_CART: 'lemonotw_fe_customer_cart_v1',
  MY_ORDERS: 'lemonotw_fe_my_orders_v1',
  OWNER_CREDS: 'lemonotw_fe_owner_creds_v1',
  OWNER_SESSION: 'lemonotw_fe_owner_session_v1'
};

const FE_DEFAULT_OWNER = {
  username: 'owner',
  password: 'lemonotw-demo',
  recoveryKey: 'LEMON-2026'
};

class StorageService {
  static _state = null;
  static _syncStarted = false;
  static _channel = null;
  static _knownOrderIds = null;
  static _lastRawSnapshot = '';

  /* ========================================================================
     0. PURE FRONTEND STATE PERSISTENCE & CROSS-TAB REAL-TIME SYNC
     ======================================================================== */

  static _generateAccessToken() {
    const chars = '0123456789abcdef';
    let out = '';
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const bytes = new Uint8Array(32);
      crypto.getRandomValues(bytes);
      for (const b of bytes) out += b.toString(16).padStart(2, '0');
      return out;
    }
    for (let i = 0; i < 64; i++) {
      out += chars[Math.floor(Math.random() * 16)];
    }
    return out;
  }

  static _loadMyOrdersMap() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.MY_ORDERS);
      if (raw) return JSON.parse(raw) || {};
    } catch (e) {}
    return {};
  }

  static _saveMyOrderDetails(order) {
    if (!order || !order.id) return;
    try {
      const map = this._loadMyOrdersMap();
      const prev = map[String(order.id)] || {};
      map[String(order.id)] = {
        id: order.id,
        who: order.who || order.name || prev.who || 'Customer',
        name: order.name || order.who || prev.name || 'Customer',
        phoneLast4: order.phoneLast4 || (order.phone ? String(order.phone).slice(-4) : (prev.phoneLast4 || '')),
        ref: order.ref || prev.ref || '',
        note: order.note !== undefined ? order.note : (prev.note || ''),
        hasProof: Boolean(order.proof || order.hasProof || prev.hasProof),
        accessToken: order.accessToken || prev.accessToken || this._generateAccessToken()
      };
      localStorage.setItem(STORAGE_KEYS.MY_ORDERS, JSON.stringify(map));
    } catch (e) {}
  }

  static getMyOrderTokens() {
    const map = this._loadMyOrdersMap();
    return [...new Set(
      Object.values(map)
        .map(entry => String((entry && entry.accessToken) || '').trim())
        .filter(t => /^[a-f0-9]{64}$/i.test(t))
    )];
  }

  static getMyOrderAccessToken(orderId) {
    if (!orderId) return '';
    const map = this._loadMyOrdersMap();
    const saved = map[String(orderId)];
    return (saved && saved.accessToken) ? String(saved.accessToken) : '';
  }

  static getMyOrderPhoneLast4(orderId) {
    if (!orderId) return '';
    const map = this._loadMyOrdersMap();
    const saved = map[String(orderId)];
    if (saved && saved.phoneLast4) return String(saved.phoneLast4);
    const ord = this.getOrderById(orderId);
    if (ord) return String(ord.phoneLast4 || (ord.phone ? String(ord.phone).slice(-4) : ''));
    return '';
  }

  static async fetchMyOrdersFromBackend() {
    this.init();
    return this.getMyOrders();
  }

  static async lookupOrder(orderId, phoneLast4) {
    this.init();
    const cleanId = Number(String(orderId || '').replace(/[^0-9]/g, '').trim());
    const cleanLast4 = String(phoneLast4 || '').replace(/[^0-9]/g, '').trim();
    if (!cleanId || cleanLast4.length !== 4) {
      return { success: false, error: 'Order # and the last 4 digits of your mobile number did not match.' };
    }
    const found = this.getOrderById(cleanId);
    const expectedLast4 = found ? String(found.phoneLast4 || (found.phone ? String(found.phone).slice(-4) : '')) : '';
    if (!found || (expectedLast4 && expectedLast4 !== cleanLast4)) {
      return { success: false, error: 'Order # and the last 4 digits of your mobile number did not match.' };
    }
    this.claimMyOrder({ ...found, phoneLast4: cleanLast4 });
    return { success: true, order: found };
  }

  static _loadCartFromStorage() {
    try {
      const rawCart = localStorage.getItem(STORAGE_KEYS.CUSTOMER_CART);
      if (rawCart) return JSON.parse(rawCart) || {};
    } catch (e) {}
    return {};
  }

  static _saveCartToStorage() {
    try {
      localStorage.setItem(STORAGE_KEYS.CUSTOMER_CART, JSON.stringify((this._state && this._state.cart) || {}));
    } catch (e) {}
  }

  static _getDefaultState() {
    const todayStr = typeof getManilaDateFromMs === 'function' ? getManilaDateFromMs() : this.getManilaDateString();
    const forceUntilMs = Date.now() + 2 * 60 * 60 * 1000;
    const seededOrders = JSON.parse(JSON.stringify(INITIAL_ORDERS)).map(o => ({
      ...o,
      phoneLast4: o.phone ? String(o.phone).slice(-4) : '',
      accessToken: this._generateAccessToken()
    }));

    return {
      version: 4,
      products: JSON.parse(JSON.stringify(INITIAL_PRODUCTS)),
      promotions: JSON.parse(JSON.stringify(INITIAL_PROMOTIONS)),
      orders: seededOrders,
      feedback: JSON.parse(JSON.stringify(INITIAL_FEEDBACK)),
      sales: JSON.parse(JSON.stringify(INITIAL_SALES)),
      log: JSON.parse(JSON.stringify(INITIAL_LOG)),
      cart: {},
      storeClockMinutes: 915,
      // Frontend-only edition starts open (2-hr Force Open window) so visitors can try ordering immediately;
      // Owner POS (/admin.html) can switch between Open Today, Force Open, and Closed anytime.
      storeMode: 'open',
      storeOpenDate: `${todayStr}|${forceUntilMs}`
    };
  }

  static _notifyNewOrder(order) {
    if (typeof window === 'undefined') return;
    try {
      window.dispatchEvent(new CustomEvent('lemonotw:new-order', { detail: order }));
    } catch (err) {}
  }

  static _refreshActiveUI(forceStoreAvailabilityRefresh = false) {
    if (typeof window === 'undefined') return;
    try {
      const activeTag = document.activeElement ? document.activeElement.tagName : '';
      const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

      if (typeof renderCustomerApp === 'function') {
        const currentView = (typeof CustomerState !== 'undefined') ? CustomerState.view : '';
        const isCustomerFormView = ['checkout', 'pay', 'feedback'].includes(currentView);
        const allowAvailabilitySwap = Boolean(
          forceStoreAvailabilityRefresh &&
          ['checkout', 'pay', 'cart', 'home', 'menu', 'product', 'promo'].includes(currentView)
        );
        if ((!isTyping && !isCustomerFormView) || allowAvailabilitySwap) {
          renderCustomerApp({ soft: true });
        }
      }

      if (typeof renderAdminApp === 'function' && this.isOwnerLoggedIn()) {
        const hasOpenModal = (typeof AdminState !== 'undefined') &&
          (AdminState.productModalData !== null ||
            AdminState.editingPromoId !== null ||
            AdminState.receiptModalOrderId !== null ||
            AdminState.cancelModalOrderId !== null ||
            AdminState.showChangePasswordModal);
        if (!hasOpenModal && !isTyping) {
          renderAdminApp();
        }
      }
    } catch (err) {
      console.warn('StorageService: UI refresh error:', err);
    }
  }

  static _applyExternalSnapshot(rawJson) {
    if (!rawJson || rawJson === this._lastRawSnapshot) return;
    let parsed = null;
    try {
      parsed = JSON.parse(rawJson);
    } catch (e) {
      return;
    }
    if (!parsed || !Array.isArray(parsed.products)) return;

    const prevState = this._state;
    const prevOrders = prevState && Array.isArray(prevState.orders) ? prevState.orders : [];
    const incomingOrders = Array.isArray(parsed.orders) ? parsed.orders : [];
    const myOrdersMap = this._loadMyOrdersMap();
    const isAdminPage = typeof renderAdminApp === 'function';

    // Detect newly arrived pending orders for Admin POS live chime
    const newlyArrived = [];
    if (this._knownOrderIds === null) {
      this._knownOrderIds = new Set(incomingOrders.map(o => Number(o.id)));
    } else {
      for (const ord of incomingOrders) {
        const oid = Number(ord.id);
        if (!this._knownOrderIds.has(oid)) {
          this._knownOrderIds.add(oid);
          if (ord.st === 0) newlyArrived.push(ord);
        }
      }
    }

    // Detect live status transitions on the customer's own orders (e.g. Ready for pickup chime!)
    const customerTransitions = [];
    if (!isAdminPage && prevOrders.length > 0) {
      const prevStatusById = new Map(prevOrders.map(o => [Number(o.id), Number(o.st)]));
      for (const ord of incomingOrders) {
        if (!myOrdersMap[String(ord.id)]) continue;
        const oldSt = prevStatusById.get(Number(ord.id));
        if (oldSt !== undefined && oldSt !== Number(ord.st)) {
          customerTransitions.push({ order: ord, oldStatus: oldSt, newStatus: Number(ord.st) });
        }
      }
    }

    const prevOpen = prevState && typeof computeStoreAvailability === 'function'
      ? computeStoreAvailability(prevState.storeMode, prevState.storeOpenDate).isOpen
      : null;

    this._lastRawSnapshot = rawJson;
    this._state = {
      ...parsed,
      cart: (this._state && this._state.cart) ? this._state.cart : this._loadCartFromStorage()
    };

    const nextOpen = typeof computeStoreAvailability === 'function'
      ? computeStoreAvailability(this._state.storeMode, this._state.storeOpenDate).isOpen
      : null;
    const availabilityChanged = prevOpen !== null && nextOpen !== null && prevOpen !== nextOpen;

    if (isAdminPage) {
      for (const newOrd of newlyArrived) this._notifyNewOrder(newOrd);
    } else {
      for (const tr of customerTransitions) {
        try {
          window.dispatchEvent(new CustomEvent('lemonotw:customer-order-status', { detail: tr }));
        } catch (e) {}
      }
    }

    this._refreshActiveUI(availabilityChanged);
  }

  static _startCrossTabSync() {
    if (this._syncStarted || typeof window === 'undefined') return;
    this._syncStarted = true;

    // 1. Standard cross-tab storage event (fires automatically in other tabs)
    window.addEventListener('storage', ev => {
      if (ev.key === STORAGE_KEYS.APP_DATA && ev.newValue) {
        this._applyExternalSnapshot(ev.newValue);
      } else if (ev.key === STORAGE_KEYS.CUSTOMER_CART && ev.newValue) {
        try {
          if (this._state) this._state.cart = JSON.parse(ev.newValue) || {};
          this._refreshActiveUI(false);
        } catch (e) {}
      }
    });

    // 2. BroadcastChannel for instant low-latency cross-tab updates on HTTP/HTTPS
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this._channel = new BroadcastChannel('lemonotw_fe_sync');
        this._channel.onmessage = () => {
          try {
            const latest = localStorage.getItem(STORAGE_KEYS.APP_DATA);
            if (latest) this._applyExternalSnapshot(latest);
          } catch (e) {}
        };
      } catch (e) {}
    }

    // 3. Lightweight 1.5s localStorage check fallback (helpful under file:// in some browsers)
    setInterval(() => {
      try {
        const latest = localStorage.getItem(STORAGE_KEYS.APP_DATA);
        if (latest && latest !== this._lastRawSnapshot) {
          this._applyExternalSnapshot(latest);
        }
      } catch (e) {}
    }, 1500);
  }

  static init() {
    if (!this._state) {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.APP_DATA);
        if (raw) {
          this._state = JSON.parse(raw);
          this._lastRawSnapshot = raw;
        }
      } catch (err) {
        console.warn('StorageService: Unable to read localStorage; using default seed state.', err);
      }

      if (!this._state || !Array.isArray(this._state.products)) {
        this._state = this._getDefaultState();
        this._persist(false);
      }

      if (!Array.isArray(this._state.promotions)) {
        this._state.promotions = JSON.parse(JSON.stringify(INITIAL_PROMOTIONS));
      }

      const savedCart = this._loadCartFromStorage();
      this._state.cart = (savedCart && Object.keys(savedCart).length > 0)
        ? savedCart
        : (this._state.cart || {});

      this._knownOrderIds = new Set((this._state.orders || []).map(o => Number(o.id)));
    }

    this._startCrossTabSync();
  }

  static _persist(broadcast = true) {
    this._saveCartToStorage();
    try {
      const toStore = { ...this._state, cart: undefined };
      const serialized = JSON.stringify(toStore);
      localStorage.setItem(STORAGE_KEYS.APP_DATA, serialized);
      this._lastRawSnapshot = serialized;
      if (broadcast && this._channel) {
        try {
          this._channel.postMessage({ ts: Date.now() });
        } catch (e) {}
      }
      return { success: true };
    } catch (err) {
      console.error('StorageService: localStorage quota exceeded.', err);
      if (typeof toast === 'function') {
        toast('Browser storage limit reached. Please use a smaller image or reset demo data.');
      }
      return { success: false, error: 'QuotaExceededError' };
    }
  }

  /* ========================================================================
     1. PROMOTIONS DATA MODEL & DYNAMIC STATUS COMPUTATION
     ======================================================================== */

  static getManilaDateString(date = new Date()) {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(date);
    } catch (e) {
      const d = new Date(date.getTime() + 8 * 3600 * 1000);
      return d.toISOString().slice(0, 10);
    }
  }

  static getPromotionStatus(promo) {
    if (!promo || !promo.published) return 'draft';
    const todayStr = this.getManilaDateString();
    if (promo.end && todayStr > promo.end) return 'ended';
    if (promo.start && todayStr < promo.start) return 'scheduled';
    if (!promo.active) return 'paused';
    return 'active';
  }

  static getPromotions(filter = 'all') {
    this.init();
    let list = [...this._state.promotions];
    if (filter) {
      const f = filter.toLowerCase();
      if (f !== 'all') {
        if (f === 'active') {
          list = list.filter(p => ['active', 'paused'].includes(this.getPromotionStatus(p)));
        } else {
          list = list.filter(p => this.getPromotionStatus(p) === f);
        }
      }
    }
    return list.sort((a, b) => (b.createdAt || b.id) - (a.createdAt || a.id));
  }

  static getPromotionById(id) {
    this.init();
    return this._state.promotions.find(p => p.id === Number(id)) || null;
  }

  static savePromotion(promoInput) {
    this.init();
    const isNew = !promoInput.id;
    const promoId = isNew ? Date.now() : Number(promoInput.id);

    const newPromo = {
      id: promoId,
      title: String(promoInput.title || 'Untitled Promotion').trim(),
      desc: String(promoInput.desc || '').trim(),
      image: promoInput.image || null,
      imageProductId: promoInput.imageProductId ? Number(promoInput.imageProductId) : null,
      type: ['pct', 'off', 'fix'].includes(promoInput.type) ? promoInput.type : 'pct',
      value: Math.max(0, Number(promoInput.value) || 0),
      productIds: Array.isArray(promoInput.productIds) ? promoInput.productIds.map(Number) : [],
      start: promoInput.start ? String(promoInput.start).trim() : '',
      end: promoInput.end ? String(promoInput.end).trim() : '',
      active: promoInput.active !== undefined ? Boolean(promoInput.active) : true,
      published: promoInput.published !== undefined ? Boolean(promoInput.published) : true,
      createdAt: promoInput.createdAt || (isNew ? Date.now() : undefined)
    };

    if (isNew) {
      this._state.promotions.unshift(newPromo);
      this.addLog(`Created promotion "${newPromo.title}"`);
    } else {
      const idx = this._state.promotions.findIndex(p => p.id === promoId);
      if (idx !== -1) {
        newPromo.createdAt = this._state.promotions[idx].createdAt || newPromo.createdAt;
        this._state.promotions[idx] = newPromo;
        this.addLog(`Updated promotion "${newPromo.title}"`);
      } else {
        this._state.promotions.unshift(newPromo);
        this.addLog(`Created promotion "${newPromo.title}"`);
      }
    }

    this._persist();
    return newPromo;
  }

  static duplicatePromotion(id) {
    this.init();
    const original = this.getPromotionById(id);
    if (!original) return { success: false, error: 'Promotion not found' };

    const copy = {
      ...JSON.parse(JSON.stringify(original)),
      id: Date.now(),
      title: `${original.title} (Copy)`,
      published: false,
      active: false,
      createdAt: Date.now()
    };

    this._state.promotions.unshift(copy);
    this.addLog(`Duplicated promotion "${original.title}"`);
    this._persist();
    return { success: true, promo: copy };
  }

  static deletePromotion(id) {
    this.init();
    const promo = this.getPromotionById(id);
    if (!promo) return { success: false, error: 'Promotion not found' };
    this._state.promotions = this._state.promotions.filter(p => p.id !== Number(id));
    this.addLog(`Deleted promotion "${promo.title}"`);
    this._persist();
    return { success: true };
  }

  static togglePromotionLive(id) {
    this.init();
    const promo = this.getPromotionById(id);
    if (!promo) return { success: false, error: 'Promotion not found' };
    promo.active = !promo.active;
    this.addLog(`Toggled promotion "${promo.title}" ${promo.active ? 'Live' : 'Paused'}`);
    this._persist();
    return { success: true, promo };
  }

  static getEffectivePrice(product) {
    if (!product) return 0;
    this.init();
    let effective = product.price;
    if (!this._state || !Array.isArray(this._state.promotions)) return effective;

    const activePromos = this._state.promotions.filter(promo =>
      this.getPromotionStatus(promo) === 'active' &&
      Array.isArray(promo.productIds) &&
      promo.productIds.includes(product.id)
    );
    if (!activePromos.length) return effective;

    for (const promo of activePromos) {
      let promoPrice = product.price;
      const val = Number(promo.value) || 0;
      if (promo.type === 'pct') promoPrice = Math.round(product.price * (1 - val / 100));
      else if (promo.type === 'off') promoPrice = Math.max(0, product.price - val);
      else if (promo.type === 'fix') promoPrice = Math.min(product.price, Math.max(0, val));
      if (promoPrice < effective) effective = promoPrice;
    }

    return Math.max(0, Math.min(product.price, effective));
  }

  static getProductPromoInfo(product) {
    if (!product) return { hasPromo: false, effectivePrice: 0, regularPrice: 0, badgeText: '', promo: null };
    this.init();
    const eff = this.getEffectivePrice(product);
    if (eff >= product.price) {
      return {
        hasPromo: false,
        effectivePrice: product.price,
        regularPrice: product.price,
        discountAmount: 0,
        badgeText: '',
        promo: null
      };
    }

    let winningPromo = null;
    const activePromos = (this._state.promotions || []).filter(promo =>
      this.getPromotionStatus(promo) === 'active' &&
      Array.isArray(promo.productIds) &&
      promo.productIds.includes(product.id)
    );

    for (const promo of activePromos) {
      let calcPrice = product.price;
      const val = Number(promo.value) || 0;
      if (promo.type === 'pct') calcPrice = Math.round(product.price * (1 - val / 100));
      else if (promo.type === 'off') calcPrice = Math.max(0, product.price - val);
      else if (promo.type === 'fix') calcPrice = Math.min(product.price, Math.max(0, val));
      if (calcPrice === eff) {
        winningPromo = promo;
        break;
      }
    }

    let badgeText = 'PROMO';
    if (winningPromo) {
      if (winningPromo.type === 'pct') badgeText = `${winningPromo.value}% OFF`;
      else if (winningPromo.type === 'off') badgeText = `₱${winningPromo.value} OFF`;
      else if (winningPromo.type === 'fix') badgeText = `₱${winningPromo.value} DEAL`;
    }

    return {
      hasPromo: true,
      effectivePrice: eff,
      regularPrice: product.price,
      discountAmount: product.price - eff,
      badgeText,
      promo: winningPromo
    };
  }

  static getPromotionDiscountSummary(promo) {
    if (!promo) return '';
    let disc = '';
    if (promo.type === 'pct') disc = `${promo.value}% off`;
    else if (promo.type === 'off') disc = `₱${promo.value} off`;
    else if (promo.type === 'fix') disc = `Fixed price ₱${promo.value}`;

    const count = Array.isArray(promo.productIds) ? promo.productIds.length : 0;
    if (count === 0) return disc;

    const prods = (promo.productIds || []).map(id => this.getProductById(id)).filter(Boolean);
    const allLemonades = prods.length > 0 && prods.every(p => p.cat === 'Lemonade');
    const allCakes = prods.length > 0 && prods.every(p => p.cat === 'Cake');

    let prodLabel = `${count} product${count === 1 ? '' : 's'}`;
    if (allLemonades) prodLabel = `${count} lemonade${count === 1 ? '' : 's'}`;
    else if (allCakes) prodLabel = `${count} cake${count === 1 ? '' : 's'}`;

    return `${disc} · ${prodLabel}`;
  }

  static formatPromotionDateRange(promo) {
    if (!promo.start && !promo.end) return 'No dates set';
    if (promo.start && !promo.end) return `Starts ${formatDateReadable(promo.start)} · No end date`;
    if (!promo.start && promo.end) return `Until ${formatDateReadable(promo.end)}`;
    return `${formatDateReadable(promo.start)} – ${formatDateReadable(promo.end)}`;
  }

  static isPromotionAllSoldOut(promo) {
    if (!promo || !Array.isArray(promo.productIds) || !promo.productIds.length) return true;
    return promo.productIds.every(id => {
      const p = this.getProductById(id);
      return !p || !p.avail || p.stock <= 0;
    });
  }

  static setProductPromotion(productId, type, value) {
    this.init();
    const product = this.getProductById(productId);
    if (!product) return false;
    const val = Number(value) || 0;
    if (val <= 0) return false;

    let promo = this._state.promotions.find(p =>
      Array.isArray(p.productIds) && p.productIds.length === 1 && p.productIds[0] === product.id
    );

    if (promo) {
      promo.type = type;
      promo.value = val;
      promo.active = true;
      promo.published = true;
      if (promo.end && this.getPromotionStatus(promo) === 'ended') promo.end = '';
    } else {
      promo = {
        id: Date.now(),
        title: `${product.n} Promo`,
        desc: `Special discount on ${product.n}`,
        image: null,
        type,
        value: val,
        productIds: [product.id],
        start: this.getManilaDateString(),
        end: '',
        active: true,
        published: true,
        createdAt: Date.now()
      };
      this._state.promotions.unshift(promo);
    }

    this.addLog(`Updated single-product promotion for "${product.n}"`);
    this._persist();
    return true;
  }

  static removeProductPromotion(productId) {
    this.init();
    const product = this.getProductById(productId);
    if (!product) return false;

    this._state.promotions = this._state.promotions.filter(p => {
      if (Array.isArray(p.productIds) && p.productIds.length === 1 && p.productIds[0] === product.id) {
        return false;
      }
      if (Array.isArray(p.productIds) && p.productIds.includes(product.id)) {
        p.productIds = p.productIds.filter(id => id !== product.id);
      }
      return true;
    });

    this.addLog(`Removed promotions for "${product.n}"`);
    this._persist();
    return true;
  }

  /* ========================================================================
     2. PRODUCTS CRUD & CATALOG
     ======================================================================== */

  static getProducts(filters = {}) {
    this.init();
    let list = [...this._state.products];

    if (filters.cat && filters.cat !== 'All') {
      list = list.filter(p => p.cat === filters.cat);
    }
    if (filters.inStockOnly) {
      list = list.filter(p => p.avail && p.stock > 0);
    }
    if (filters.query && filters.query.trim()) {
      const q = filters.query.trim().toLowerCase();
      list = list.filter(p => (p.n + ' ' + (p.desc || '')).toLowerCase().includes(q));
    }
    if (filters.sortBy) {
      switch (filters.sortBy) {
        case 'pop': list.sort((a, b) => (b.sold || 0) - (a.sold || 0)); break;
        case 'lo': list.sort((a, b) => this.getEffectivePrice(a) - this.getEffectivePrice(b)); break;
        case 'hi': list.sort((a, b) => this.getEffectivePrice(b) - this.getEffectivePrice(a)); break;
        case 'az': list.sort((a, b) => a.n.localeCompare(b.n)); break;
        case 'def':
        default: list.sort((a, b) => a.id - b.id); break;
      }
    }
    return list;
  }

  static getProductById(id) {
    this.init();
    return this._state.products.find(p => p.id === Number(id)) || null;
  }

  static isProductAvailable(product) {
    return Boolean(product && product.avail && product.stock > 0);
  }

  static isLowStock(product) {
    return Boolean(product && product.stock <= (product.min || 10));
  }

  static addProduct(productInput) {
    this.init();
    const newProduct = {
      id: Date.now(),
      n: String(productInput.n || 'New Product').trim(),
      cat: productInput.cat === 'Cake' ? 'Cake' : 'Lemonade',
      price: Math.max(0, Number(productInput.price) || 0),
      stock: Math.max(0, Number(productInput.stock) || 0),
      min: Math.max(1, Number(productInput.min) || 10),
      sold: 0,
      avail: true,
      desc: String(productInput.desc || '').trim(),
      image: productInput.image || null
    };
    this._state.products.push(newProduct);
    this.addLog(`Product "${newProduct.n}" added to catalog`);
    this._persist();
    return newProduct;
  }

  static updateProduct(id, updates) {
    this.init();
    const product = this.getProductById(id);
    if (!product) return null;

    if (updates.n !== undefined) product.n = String(updates.n).trim();
    if (updates.cat !== undefined) product.cat = updates.cat;
    if (updates.price !== undefined) product.price = Math.max(0, Number(updates.price));
    if (updates.stock !== undefined) product.stock = Math.max(0, Number(updates.stock));
    if (updates.min !== undefined) product.min = Math.max(0, Number(updates.min));
    if (updates.avail !== undefined) product.avail = Boolean(updates.avail);
    if (updates.desc !== undefined) product.desc = String(updates.desc).trim();
    if (updates.image !== undefined) product.image = updates.image;

    this._persist();
    return product;
  }

  static deleteProduct(id) {
    this.init();
    const product = this.getProductById(id);
    if (!product) return { success: false, error: 'Product not found.' };

    const hasActiveOrders = this._state.orders.some(o =>
      o.st < 3 && this.normalizeOrderItems(o.items).some(i => i.id === product.id)
    );
    if (hasActiveOrders) {
      return { success: false, error: 'Cannot delete: Product is part of an active order.' };
    }

    this._state.products = this._state.products.filter(p => p.id !== product.id);
    if (this._state.cart[product.id]) delete this._state.cart[product.id];
    this._state.promotions.forEach(promo => {
      if (Array.isArray(promo.productIds)) {
        promo.productIds = promo.productIds.filter(pid => pid !== product.id);
      }
    });

    this.addLog(`Deleted product "${product.n}"`);
    this._persist();
    return { success: true };
  }

  /* ========================================================================
     3. SHOPPING CART OPERATIONS
     ======================================================================== */

  static getCart() {
    this.init();
    return { ...this._state.cart };
  }

  static getCartItems() {
    this.init();
    const items = [];
    for (const [idStr, qty] of Object.entries(this._state.cart)) {
      const product = this.getProductById(idStr);
      if (product && product.avail && product.stock > 0) {
        const unitPrice = this.getEffectivePrice(product);
        items.push({ product, qty, unitPrice, subtotal: unitPrice * qty });
      }
    }
    return items;
  }

  static getCartCount() {
    return this.getCartItems().reduce((total, item) => total + item.qty, 0);
  }

  static getCartTotal() {
    return this.getCartItems().reduce((total, item) => total + item.subtotal, 0);
  }

  static getCartRegularTotal() {
    return this.getCartItems().reduce((total, item) => total + (item.product.price * item.qty), 0);
  }

  static setCartQuantity(productId, qty) {
    this.init();
    const product = this.getProductById(productId);
    if (!product || !this.isProductAvailable(product)) {
      delete this._state.cart[productId];
      this._persist();
      return { success: false, message: 'Item is currently unavailable.' };
    }

    let targetQty = Math.floor(Number(qty) || 0);
    if (targetQty > product.stock) {
      targetQty = product.stock;
      this._state.cart[productId] = targetQty;
      this._persist();
      return { success: true, message: `Only ${product.stock} left in stock for ${product.n}.`, qty: targetQty };
    }

    if (targetQty <= 0) delete this._state.cart[productId];
    else this._state.cart[productId] = targetQty;

    this._persist();
    return { success: true, qty: targetQty };
  }

  static clearCart() {
    this.init();
    this._state.cart = {};
    this._persist();
  }

  /* ========================================================================
     4. ORDERS WORKFLOW & STRICT FORWARD-ONLY LIFECYCLE
     ======================================================================== */

  static normalizeOrderItems(items) {
    if (!Array.isArray(items)) return [];
    return items.map(it => {
      if (Array.isArray(it)) {
        const product = this.getProductById(it[0]);
        const snapPrice = it[2] !== undefined ? Number(it[2]) : (product ? this.getEffectivePrice(product) : 0);
        return {
          id: it[0],
          n: product ? product.n : `Product #${it[0]}`,
          q: Number(it[1]) || 1,
          u: snapPrice
        };
      }
      if (typeof it === 'object' && it !== null) {
        const prodId = it.id || it.p;
        const product = this.getProductById(prodId);
        return {
          id: prodId,
          n: it.n || (product ? product.n : `Product #${prodId}`),
          q: Number(it.q) || 1,
          u: it.u !== undefined ? Number(it.u) : (product ? this.getEffectivePrice(product) : 0)
        };
      }
      return it;
    });
  }

  static getOrderTotal(order) {
    if (order.amt != null && order.amt > 0) return order.amt;
    return this.normalizeOrderItems(order.items).reduce((sum, item) => sum + (item.u || 0) * item.q, 0);
  }

  static getOrders(filterStatus = 'All', searchQuery = '') {
    this.init();
    let list = [...this._state.orders];
    if (filterStatus && filterStatus !== 'All') {
      if (filterStatus === 'Cancelled') list = list.filter(o => o.st === 4);
      else list = list.filter(o => ORDER_STATUS_LABELS[o.st] === filterStatus);
    }
    if (searchQuery && searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(o => (String(o.id) + ' ' + (o.who || o.name || '')).toLowerCase().includes(q));
    }
    return list.sort((a, b) => b.id - a.id);
  }

  static _generateRandomOrderId() {
    this.init();
    const maxId = (this._state.orders || []).reduce((max, o) => Math.max(max, Number(o.id) || 0), 104000);
    return maxId + 17 + Math.floor(Math.random() * 78);
  }

  static getOrderById(id) {
    this.init();
    return this._state.orders.find(o => o.id === Number(id)) || null;
  }

  static isMyOrder(orderId) {
    if (!orderId) return false;
    const map = this._loadMyOrdersMap();
    return Boolean(map[String(orderId)]);
  }

  static claimMyOrder(orderOrId) {
    const order = (typeof orderOrId === 'object' && orderOrId !== null)
      ? orderOrId
      : this.getOrderById(orderOrId);
    if (!order) return null;
    this._saveMyOrderDetails(order);
    return order;
  }

  static getMyOrders() {
    this.init();
    const map = this._loadMyOrdersMap();
    const myIds = new Set(Object.keys(map).map(Number));
    return this.getOrders().filter(o => myIds.has(Number(o.id)));
  }

  static async createOrder(orderData) {
    this.init();
    const cartItems = this.getCartItems();
    if (!cartItems.length) {
      return { success: false, error: 'Cannot create order: Cart is empty.' };
    }

    const storeStatus = this.getStoreStatus();
    if (!storeStatus.isOpen) {
      return {
        success: false,
        code: 'STORE_CLOSED',
        error: storeStatus.bannerTitle
          ? `${storeStatus.bannerTitle}. ${storeStatus.bannerDetail}`
          : 'The store is currently closed for online orders.'
      };
    }

    const cleanRef = String(orderData.ref || '').replace(/\s+/g, '').trim();
    const refErr = typeof validateGcashReference === 'function' ? validateGcashReference(cleanRef) : null;
    if (refErr) {
      return { success: false, code: 'INVALID_GCASH_REF', error: refErr };
    }

    if (!orderData.proof) {
      return {
        success: false,
        code: 'MISSING_GCASH_PROOF',
        error: 'Please upload a screenshot of your GCash payment receipt so the store can verify your payment.'
      };
    }

    if (this._state.orders.some(o => String(o.ref || '').trim() === cleanRef)) {
      return {
        success: false,
        code: 'DUPLICATE_GCASH_REF',
        error: 'This GCash reference number has already been used. Please enter the reference number from your new payment receipt.'
      };
    }

    const totalAmount = this.getCartTotal();
    const cleanPhone = String(orderData.phone || '').trim();
    const newOrder = {
      id: this._generateRandomOrderId(),
      who: orderData.name.trim(),
      name: orderData.name.trim(),
      phone: cleanPhone,
      phoneLast4: cleanPhone.slice(-4),
      items: cartItems.map(item => [item.product.id, item.qty, item.unitPrice]),
      amt: totalAmount,
      time: orderData.time || '3:30 PM',
      pay: 'GCash',
      st: 0,
      ref: cleanRef,
      proof: orderData.proof,
      note: (orderData.note || '').trim(),
      done: [],
      accessToken: this._generateAccessToken()
    };

    // Stock deducts only after owner inspects GCash receipt and accepts into Preparing (1)
    this._state.orders.unshift(newOrder);
    if (this._knownOrderIds) this._knownOrderIds.add(Number(newOrder.id));
    this._saveMyOrderDetails(newOrder);
    this._state.cart = {};
    this.addLog(`New order #${newOrder.id} from ${newOrder.who} (Pending Verification)`);
    this._persist();

    return { success: true, order: newOrder };
  }

  static updateOrderStatus(orderId, nextStatus) {
    this.init();
    const order = this.getOrderById(orderId);
    if (!order) return { success: false, error: 'Order not found.' };

    const oldStatus = Number(order.st);
    const targetStatus = Number(nextStatus);
    if (oldStatus >= 3) {
      return { success: false, error: 'Completed or cancelled orders cannot be changed.' };
    }
    if (targetStatus < oldStatus) {
      return { success: false, error: 'Order status can only move forward.' };
    }

    if (oldStatus === 0 && targetStatus >= 1 && targetStatus < 4) {
      const normalized = this.normalizeOrderItems(order.items);
      for (const i of normalized) {
        const product = this.getProductById(i.id);
        if (!product || product.stock < i.q) {
          return {
            success: false,
            error: `Insufficient stock for ${i.n || 'item'} (${product ? product.stock : 0} left). Please restock or cancel the order.`
          };
        }
      }
      normalized.forEach(i => {
        const product = this.getProductById(i.id);
        if (product) {
          product.stock = Math.max(0, product.stock - i.q);
          product.sold = (product.sold || 0) + i.q;
        }
      });
    }

    order.st = targetStatus;
    if (oldStatus !== 3 && targetStatus === 3) {
      this.recordSale(this.getOrderTotal(order));
    }

    this.addLog(`Order #${order.id} status changed to ${ORDER_STATUS_LABELS[order.st]}`);
    this._persist();
    return { success: true, order };
  }

  static advanceOrderStatus(orderId) {
    const order = this.getOrderById(orderId);
    if (!order || order.st >= 3) return { success: false, error: 'Cannot advance status.' };
    const items = this.normalizeOrderItems(order.items);
    if (order.st === 1 && !items.every((_, idx) => (order.done || [])[idx])) {
      return { success: false, error: 'Please check off all items in the preparation checklist first.' };
    }
    return this.updateOrderStatus(orderId, order.st + 1);
  }

  static cancelOrder(orderId, reason = '') {
    this.init();
    const order = this.getOrderById(orderId);
    if (!order) return { success: false, error: 'Order not found.' };
    if (order.st >= 3) return { success: false, error: 'Completed or already cancelled orders cannot be cancelled.' };

    if (order.st === 1) {
      this.normalizeOrderItems(order.items).forEach(i => {
        const product = this.getProductById(i.id);
        if (product) {
          product.stock += i.q;
          product.sold = Math.max(0, (product.sold || 0) - i.q);
        }
      });
    } else if (order.st === 2) {
      this.recordSale(this.getOrderTotal(order));
    }

    const defaultReason = order.st === 2
      ? 'Order prepared & paid via GCash — Unclaimed by customer at closing time (No-show)'
      : 'GCash payment could not be verified by store';
    const cleanReason = String(reason || '').trim().slice(0, 200) || defaultReason;
    order.st = 4;
    order.cancelReason = cleanReason;
    this.addLog(`Cancelled Order #${order.id} (${cleanReason})`);
    this._persist();
    return { success: true, order };
  }

  static rescheduleOrder(orderId, newTime) {
    this.init();
    const order = this.getOrderById(orderId);
    if (!order) return false;
    order.time = newTime;
    this.addLog(`Order #${order.id} rescheduled to ${newTime}`);
    this._persist();
    return true;
  }

  static toggleOrderItemDone(orderId, itemIndex, isChecked) {
    this.init();
    const order = this.getOrderById(orderId);
    if (!order) return false;
    order.done = order.done || [];
    order.done[itemIndex] = Boolean(isChecked);
    this._persist();
    return true;
  }

  static simulateTestOrder() {
    this.init();
    const availableProducts = this._state.products.filter(p => p.avail && p.stock > 0);
    if (!availableProducts.length) return null;

    const names = ['Rica M.', 'Paolo T.', 'Gina V.', 'Carlo B.', 'Melissa S.', 'Daniel K.'];
    const selectedP = availableProducts[Math.floor(Math.random() * availableProducts.length)];
    const newId = this._generateRandomOrderId();
    const baseClock = Math.max(600, this.getStoreClock());
    const simTime = formatTime(Math.min(1020, Math.ceil((baseClock + 15) / 15) * 15 + 15 * Math.floor(Math.random() * 4)));
    const unitPrice = this.getEffectivePrice(selectedP);
    const qty = 1 + Math.floor(Math.random() * 2);
    const simRef = '9' + Date.now().toString().slice(-12).padStart(12, '4');
    const simAmt = unitPrice * qty;
    const customerName = names[Math.floor(Math.random() * names.length)];

    const simOrder = {
      id: newId,
      who: customerName,
      name: customerName,
      phone: '09170000000',
      phoneLast4: '0000',
      items: [[selectedP.id, qty, unitPrice]],
      time: simTime,
      pay: 'GCash',
      st: 0,
      amt: simAmt,
      ref: simRef,
      proof: typeof buildSampleGcashReceiptDataUrl === 'function'
        ? buildSampleGcashReceiptDataUrl(simAmt, simRef, simTime)
        : '',
      note: 'Simulated customer test order',
      done: [],
      accessToken: this._generateAccessToken()
    };

    this._state.orders.unshift(simOrder);
    if (this._knownOrderIds) this._knownOrderIds.add(Number(simOrder.id));
    this.addLog(`Simulated order #${simOrder.id} from ${simOrder.who}`);
    this._persist();
    return simOrder;
  }

  /* ========================================================================
     5. REVIEWS & FEEDBACK
     ======================================================================== */

  static getFeedback(ratingFilter = 0) {
    this.init();
    let list = [...this._state.feedback];
    if (ratingFilter > 0) list = list.filter(f => f.r === ratingFilter);
    return list;
  }

  static getAverageRating() {
    this.init();
    if (!this._state.feedback.length) return '5.0';
    const sum = this._state.feedback.reduce((acc, f) => acc + f.r, 0);
    return (sum / this._state.feedback.length).toFixed(1);
  }

  static async addFeedback(feedbackData, orderId = null) {
    this.init();
    const targetOrderId = orderId ? Number(orderId) : (feedbackData.orderId ? Number(feedbackData.orderId) : null);
    const resolvedPhoneLast4 = String(
      feedbackData.phoneLast4 || (targetOrderId ? this.getMyOrderPhoneLast4(targetOrderId) : '') || ''
    ).replace(/[^0-9]/g, '').trim();

    let verifiedOrder = null;
    if (targetOrderId) {
      verifiedOrder = this.getOrderById(targetOrderId);
      if (!verifiedOrder) {
        return { success: false, error: 'Order # and the last 4 digits of your mobile number did not match a completed order.' };
      }
      const expectedLast4 = String(verifiedOrder.phoneLast4 || (verifiedOrder.phone ? String(verifiedOrder.phone).slice(-4) : ''));
      const savedToken = this.getMyOrderAccessToken(targetOrderId);
      const tokenMatches = Boolean(savedToken && verifiedOrder.accessToken && savedToken === verifiedOrder.accessToken);
      if (!feedbackData.allowUnverified && !tokenMatches && expectedLast4 && resolvedPhoneLast4 !== expectedLast4) {
        return { success: false, error: 'Order # and the last 4 digits of your mobile number did not match a completed order.' };
      }
      if (verifiedOrder.st !== 3) {
        return { success: false, error: `Order #${targetOrderId} must be marked as Picked Up before leaving a review.` };
      }
      if (verifiedOrder.rated) {
        return { success: false, error: `Order #${targetOrderId} has already been reviewed.` };
      }
    } else if (!feedbackData.allowUnverified) {
      return { success: false, error: 'Please enter a valid completed Order # to submit a verified customer review.' };
    }

    const fallbackName = verifiedOrder ? (verifiedOrder.who || verifiedOrder.name || 'Verified Customer') : 'Verified Customer';
    const newFb = {
      who: (feedbackData.name || '').trim().slice(0, 40) || fallbackName,
      r: Math.max(1, Math.min(5, Number(feedbackData.rating) || 5)),
      t: (feedbackData.text || '').trim().slice(0, 300)
    };
    this._state.feedback.unshift(newFb);
    if (verifiedOrder) verifiedOrder.rated = true;

    this.addLog(targetOrderId ? `New verified review for Order #${targetOrderId}` : 'New customer review recorded');
    this._persist();
    return { success: true, feedback: newFb };
  }

  static simulateTestFeedback() {
    this.init();
    const samples = [
      ['The lemonade was wonderfully crisp and refreshing!', 5],
      ['Cheesecake slice was soft, delicate and balanced.', 5],
      ['Prompt counter pickup. Love the online ordering experience!', 4],
      ['Cake was delicious, though lemonade could use slightly less sugar.', 4],
      ['Sold out of strawberry, but the classic was good.', 3]
    ];
    const picked = samples[Math.floor(Math.random() * samples.length)];
    const names = ['Rica M.', 'Paolo T.', 'Gina V.', 'Carlo B.', 'Melissa S.'];
    return this.addFeedback({
      name: names[Math.floor(Math.random() * names.length)],
      rating: picked[1],
      text: picked[0],
      allowUnverified: true
    });
  }

  /* ========================================================================
     6. SALES & REVENUE REPORTS
     ======================================================================== */

  static getSales(period = 'Daily') {
    this.init();
    return this._state.sales[period] || this._state.sales.Daily;
  }

  static recordSale(amount) {
    this.init();
    const amt = Number(amount) || 0;
    if (amt <= 0) return;
    Object.values(this._state.sales).forEach(series => {
      if (series.length) series[series.length - 1][1] += amt;
    });
    this._persist();
  }

  /* ========================================================================
     7. ACTIVITY LOGS & STORE HOURS CONTROL
     ======================================================================== */

  static getActivityLogs() {
    this.init();
    return [...this._state.log];
  }

  static addLog(message) {
    this.init();
    const timeStr = formatTime(this.getStoreClock());
    this._state.log.unshift({ t: timeStr, m: message });
    this._state.log.length = Math.min(this._state.log.length, 12);
    this._persist();
  }

  static getStoreClock() {
    this.init();
    if (typeof getManilaClockMinutes === 'function') return getManilaClockMinutes();
    return this._state.storeClockMinutes;
  }

  static advanceStoreClock(deltaMinutes) {
    this.init();
    this._state.storeClockMinutes = Math.min(1020, Math.max(600, this._state.storeClockMinutes + deltaMinutes));
    this._persist();
    return this._state.storeClockMinutes;
  }

  static getStoreMode() {
    this.init();
    return typeof normalizeStoreMode === 'function'
      ? normalizeStoreMode(this._state.storeMode)
      : (this._state.storeMode || 'closed');
  }

  static getStoreOpenDate() {
    this.init();
    return String(this._state.storeOpenDate || '').trim();
  }

  static getStoreStatus(nowInput = Date.now()) {
    this.init();
    const mode = this.getStoreMode();
    const openDate = this.getStoreOpenDate();
    if (typeof computeStoreAvailability === 'function') {
      return computeStoreAvailability(mode, openDate, nowInput);
    }
    return {
      mode,
      isOpen: mode !== 'closed',
      withinHours: true,
      hoursLabel: 'Mon–Sat · 10:00 AM – 5:00 PM (Closed Sundays)',
      statusLabel: mode === 'closed' ? 'Store Closed' : 'Store Open',
      bannerTitle: 'Store Currently Closed',
      bannerDetail: ''
    };
  }

  static async setStoreMode(mode) {
    this.init();
    const normalized = typeof normalizeStoreMode === 'function'
      ? normalizeStoreMode(mode)
      : (mode || 'closed');

    if (normalized === 'open_today' && typeof isManilaSunday === 'function' && isManilaSunday()) {
      return {
        success: false,
        error: 'Today is Sunday (regular rest day). Click "Force Open" if you want to open the store on a Sunday.'
      };
    }

    if (normalized === 'open_today' && typeof getManilaClockMinutes === 'function' && getManilaClockMinutes() >= 17 * 60) {
      return {
        success: false,
        error: 'It is already past 5:00 PM PHT closing time. Use "Force Open (Overtime)" to accept orders tonight.'
      };
    }

    const todayStr = typeof getManilaDateFromMs === 'function' ? getManilaDateFromMs() : this.getManilaDateString();
    const forceUntilMs = Date.now() + 2 * 60 * 60 * 1000;
    const nextOpenDate = normalized === 'closed'
      ? ''
      : (normalized === 'open' ? `${todayStr}|${forceUntilMs}` : todayStr);

    this._state.storeMode = normalized;
    this._state.storeOpenDate = nextOpenDate;
    const modeText = normalized === 'open_today'
      ? 'Open Today (Auto-closes 5 PM PHT)'
      : normalized === 'open'
        ? 'Force Open (2-Hour Overtime Window)'
        : 'Closed (Manual Pause)';
    this.addLog(`Store ordering set to ${modeText}`);
    this._persist();
    return { success: true, storeMode: normalized, storeOpenDate: nextOpenDate, storeStatus: this.getStoreStatus() };
  }

  /* ========================================================================
     8. CLIENT-SIDE OWNER AUTHENTICATION (LOCAL DEMO MODE)
     ======================================================================== */

  static _getOwnerCreds() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.OWNER_CREDS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.username && parsed.password) return parsed;
      }
    } catch (e) {}
    return { ...FE_DEFAULT_OWNER };
  }

  static _saveOwnerCreds(creds) {
    try {
      localStorage.setItem(STORAGE_KEYS.OWNER_CREDS, JSON.stringify(creds));
    } catch (e) {}
  }

  static isOwnerLoggedIn() {
    try {
      return sessionStorage.getItem(STORAGE_KEYS.OWNER_SESSION) === '1';
    } catch (e) {
      return false;
    }
  }

  static async loginOwner(username, password) {
    const u = String(username || '').trim();
    const p = String(password || '');
    const creds = this._getOwnerCreds();
    if (u.toLowerCase() === creds.username.toLowerCase() && p === creds.password) {
      try {
        sessionStorage.setItem(STORAGE_KEYS.OWNER_SESSION, '1');
      } catch (e) {}
      return true;
    }
    return false;
  }

  static logoutOwner() {
    try {
      sessionStorage.removeItem(STORAGE_KEYS.OWNER_SESSION);
    } catch (e) {}
  }

  static async recoverOwnerPassword({ gcashNumber, recoveryKey, newPassword }) {
    const cleanPhone = String(gcashNumber || '').replace(/[^0-9]/g, '');
    const expectedPhone = String((typeof STORE_CONFIG !== 'undefined' && STORE_CONFIG.gcashNumber) || '09937781038').replace(/[^0-9]/g, '');
    const creds = this._getOwnerCreds();
    const cleanKey = String(recoveryKey || '').trim().toUpperCase();
    const cleanPw = String(newPassword || '').trim();

    if (cleanPhone !== expectedPhone || cleanKey !== String(creds.recoveryKey || 'LEMON-2026').toUpperCase()) {
      return { success: false, error: 'Invalid Store GCash number or Owner Recovery Key.' };
    }
    if (cleanPw.length < 8) {
      return { success: false, error: 'New password must be at least 8 characters long.' };
    }
    this._saveOwnerCreds({ ...creds, password: cleanPw });
    this.addLog('Owner password recovered (local browser demo)');
    return { success: true, username: creds.username };
  }

  static async changeOwnerPassword({ currentPassword, newPassword }) {
    const creds = this._getOwnerCreds();
    if (String(currentPassword || '') !== creds.password) {
      return { success: false, error: 'Current password is incorrect.' };
    }
    const cleanPw = String(newPassword || '').trim();
    if (cleanPw.length < 8) {
      return { success: false, error: 'New password must be at least 8 characters long.' };
    }
    this._saveOwnerCreds({ ...creds, password: cleanPw });
    this.addLog('Owner password updated');
    return { success: true };
  }

  /* ========================================================================
     9. FACTORY RESET
     ======================================================================== */

  static resetToDefaults() {
    try {
      localStorage.removeItem(STORAGE_KEYS.APP_DATA);
      localStorage.removeItem(STORAGE_KEYS.CUSTOMER_CART);
      localStorage.removeItem(STORAGE_KEYS.MY_ORDERS);
    } catch (e) {}
    this._state = this._getDefaultState();
    this._knownOrderIds = new Set((this._state.orders || []).map(o => Number(o.id)));
    this._persist();
  }
}

if (typeof window !== 'undefined') {
  StorageService.init();
}
