/**
 * LemonOTW — Customer Interface Controller (customer.js)
 * Manages customer storefront routing, menu catalog, shopping cart,
 * checkout flow, GCash payment verification, order tracking, and reviews.
 */

const CUSTOMER_PROFILE_KEY = 'lemonotw_customer_profile_v1';

function loadSavedCustomerProfile() {
  try {
    const raw = localStorage.getItem(CUSTOMER_PROFILE_KEY);
    if (!raw) return { name: '', phone: '' };
    const parsed = JSON.parse(raw) || {};
    return {
      name: String(parsed.name || '').slice(0, 60),
      phone: String(parsed.phone || '').slice(0, 13)
    };
  } catch (e) {
    return { name: '', phone: '' };
  }
}

function saveCustomerProfile(name, phone) {
  try {
    localStorage.setItem(CUSTOMER_PROFILE_KEY, JSON.stringify({
      name: String(name || '').trim().slice(0, 60),
      phone: String(phone || '').trim().slice(0, 13)
    }));
  } catch (e) {}
}

const _savedProfile = loadSavedCustomerProfile();

// Customer UI State
const CustomerState = {
  view: 'home',
  cat: 'All',
  pid: null,
  oid: null,
  promoId: null,
  cachedCartPrices: {},
  searchQuery: '',
  sortBy: 'def',
  inStockOnly: false,
  freshOrderId: null,
  trackOrderId: '',
  trackPhoneLast4: '',
  form: { name: _savedProfile.name, phone: _savedProfile.phone, slot: '', note: '' },
  pay: { ref: '', proof: '', proofName: '', proofDataUrl: '' },
  feedbackForm: { name: _savedProfile.name, text: '', rating: 0, orderId: null, phoneLast4: '' },
  errors: {}
};

// SVG Icons for mobile navigation
const NAV_ICONS = {
  home: '<path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>',
  menu: '<path d="M20 3H4v10c0 2.21 1.79 4 4 4h6c2.21 0 4-1.79 4-4v-3h2c1.11 0 2-.89 2-2V5c0-1.11-.89-2-2-2zm0 5h-2V5h2v3zM4 19h16v2H4z"/>',
  cart: '<path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z"/>',
  orders: '<path d="M18 17H6v-2h12v2zm0-4H6v-2h12v2zm0-4H6V7h12v2zM3 22l1.5-1.5L6 22l1.5-1.5L9 22l1.5-1.5L12 22l1.5-1.5L15 22l1.5-1.5L18 22l1.5-1.5L21 22V2l-1.5 1.5L18 2l-1.5 1.5L15 2l-1.5 1.5L12 2l-1.5 1.5L9 2 7.5 3.5 6 2 4.5 3.5 3 2v20z"/>',
  feedback: '<path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>'
};

const ARROW_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

/* ==========================================================================
   ROUTING CONTROLLER
   ========================================================================== */
function syncCustomerRoute() {
  const hash = location.hash.replace(/^#\/?/, '');
  const [route, param] = hash.split('/');
  CustomerState.errors = {};

  if (!route) {
    CustomerState.view = 'home';
  } else if (route === 'promo' && param) {
    const promo = StorageService.getPromotionById(param);
    if (promo && StorageService.getPromotionStatus(promo) === 'active') {
      CustomerState.view = 'promo';
      CustomerState.promoId = Number(param);
    } else {
      CustomerState.view = 'promo';
      CustomerState.promoId = Number(param);
    }
  } else if (route === 'menu') {
    CustomerState.view = 'menu';
    CustomerState.cat = (param === 'Lemonade' || param === 'Cake') ? param : 'All';
  } else if (route === 'product') {
    const product = StorageService.getProductById(param);
    if (product) {
      CustomerState.view = 'product';
      CustomerState.pid = Number(param);
    } else {
      CustomerState.view = 'not_found';
    }
  } else if (route === 'cart') {
    CustomerState.view = 'cart';
  } else if (route === 'checkout') {
    CustomerState.view = 'checkout';
  } else if (route === 'pay') {
    CustomerState.view = 'pay';
  } else if (route === 'orders') {
    CustomerState.view = 'orders';
  } else if (route === 'order') {
    const order = StorageService.getOrderById(param);
    if (order) {
      if (StorageService.isMyOrder(order.id) || CustomerState.freshOrderId === order.id) {
        StorageService.claimMyOrder(order);
        CustomerState.view = 'order';
        CustomerState.oid = Number(param);
      } else {
        CustomerState.trackOrderId = String(order.id);
        CustomerState.view = 'orders';
        CustomerState.errors.trackOrder = `Enter the last 4 digits of the mobile number used for Order #${order.id} to view its details.`;
      }
    } else {
      CustomerState.view = 'not_found';
    }
  } else if (route === 'feedback') {
    CustomerState.view = 'feedback';
    if (param) {
      CustomerState.feedbackForm.orderId = Number(param);
      const savedLast4 = StorageService.getMyOrderPhoneLast4(Number(param));
      if (savedLast4) CustomerState.feedbackForm.phoneLast4 = savedLast4;
    }
  } else {
    CustomerState.view = 'not_found';
  }

  renderCustomerApp();
}

function navigateTo(hashPath) {
  if (location.hash === hashPath) {
    renderCustomerApp();
    window.scrollTo(0, 0);
  } else {
    location.hash = hashPath;
  }
}

/* ==========================================================================
   CUSTOMER VIEW RENDERERS & COMPONENTS
   ========================================================================== */

function renderPrice(p) {
  const info = StorageService.getProductPromoInfo(p);
  if (info.hasPromo) {
    return `<s>${php(p.price)}</s> <b>${php(info.effectivePrice)}</b>`;
  }
  return `<b>${php(p.price)}</b>`;
}

function getPromoBadge(p) {
  const info = StorageService.getProductPromoInfo(p);
  return info.hasPromo ? info.badgeText : '';
}

function getCustomerPickupSlots() {
  try {
    const storeStatus = StorageService.getStoreStatus();
    return generatePickupSlots(Date.now(), { allowOvertime: storeStatus.mode === 'open' }) || [];
  } catch (e) {
    return [];
  }
}

function renderStoreClosedBanner(options = {}) {
  const storeStatus = StorageService.getStoreStatus();
  if (storeStatus.isOpen) return '';
  const compact = Boolean(options.compact);
  const title = storeStatus.bannerTitle || 'Store Currently Closed';
  const detail = storeStatus.bannerDetail || 'Online ordering and payments are paused right now. Feel free to browse our menu.';
  const badgeText = storeStatus.reason === 'manual_closed'
    ? 'Ordering Paused'
    : (storeStatus.reason === 'sunday_closed'
      ? 'Closed Sunday'
      : (storeStatus.reason === 'awaiting_manual_open' ? 'Not Open Yet' : 'Closed Now'));

  return `
    <div class="cust-store-closed-banner ${compact ? 'is-compact' : ''}" role="status" aria-live="polite">
      <div class="cscb-main">
        <span class="cscb-icon-tile" aria-hidden="true">
          <svg class="cscb-badge-svg" viewBox="0 0 20 20" fill="none"><rect x="4" y="8.5" width="12" height="8" rx="1.6" stroke="currentColor" stroke-width="1.6"/><path d="M6.8 8.5V6.2a3.2 3.2 0 016.4 0v2.3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M10 11.5v2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
        </span>
        <div class="cscb-copy">
          <div class="cscb-head-row">
            <strong>${esc(title)}</strong>
            <span class="cscb-tag">${esc(badgeText)}</span>
          </div>
          <p>${esc(detail)}</p>
        </div>
      </div>
      <div class="cscb-meta">
        <span>Regular Hours: Mon–Sat · 10:00 AM – 5:00 PM PHT</span>
        ${storeStatus.manilaTimeLabel ? `<span class="cscb-time">Manila ${esc(storeStatus.manilaTimeLabel)}</span>` : ''}
      </div>
    </div>
  `;
}

function renderStoreClosedCheckoutView(stepLabel = 'Checkout & Payment') {
  const storeStatus = StorageService.getStoreStatus();
  const cartCount = StorageService.getCartCount();
  return `
    <div class="wrap page">
      <h1 class="pt">${esc(stepLabel)} Paused</h1>
      <p class="sub">Online ordering and GCash payments are currently unavailable.</p>
      ${renderStoreClosedBanner()}
      <div class="card empty cust-closed-gate-card" style="text-align:center;max-width:620px;margin:20px auto 0;padding:34px 24px">
        <h2 style="margin-bottom:8px;color:var(--ink)">${esc(storeStatus.bannerTitle || 'Store Closed')}</h2>
        <p class="mu" style="max-width:460px;margin:0 auto 20px;line-height:1.6">
          ${esc(storeStatus.bannerDetail || 'Online ordering is open Monday to Saturday from 10:00 AM – 5:00 PM PHT (closed Sundays).')}
          ${cartCount ? ` Your ${cartCount} saved item${cartCount === 1 ? '' : 's'} will stay safely in your cart until ordering reopens.` : ''}
        </p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
          <a class="btn" href="#/menu">Browse Menu</a>
          ${cartCount ? '<a class="btn o" href="#/cart">Return to Cart</a>' : ''}
          <a class="btn o" href="#/orders">Track My Orders</a>
        </div>
      </div>
    </div>
  `;
}

function renderProductCard(p, options = {}) {
  const cart = StorageService.getCart();
  const q = cart[p.id] || 0;
  const isAvailable = StorageService.isProductAvailable(p);
  const storeOpen = StorageService.getStoreStatus().isOpen;
  const promoInfo = StorageService.getProductPromoInfo(p);

  return `
    <article class="pc ${options.tall ? 'tall' : ''} ${isAvailable ? '' : 'so'} ${options.rv ? 'rv' : ''}"
             style="${getProductBgVars(p)};--i:${options.i || 0}">
      <div class="pic">
        ${renderProductArt(p)}
        ${!isAvailable ? '<span class="so-badge">Sold out</span>' : ''}
        ${options.editor ? '<span class="tag ed">House Favorite</span>' : options.best ? '<span class="tag">Best Seller</span>' : ''}
        ${promoInfo.hasPromo ? `<span class="tag pr">${promoInfo.badgeText}</span>` : ''}
      </div>
      <div class="pc-b">
        <span class="eyebrow">${CATEGORY_SINGULAR[p.cat] || p.cat}</span>
        <h3><a href="#/product/${p.id}">${esc(p.n)}</a></h3>
        <p class="d">${esc(p.desc || '')}</p>
        <div class="pr-row">
          <span>${renderPrice(p)}</span>
          ${isAvailable ? '<span class="chip ok">Available</span>' : '<span class="chip low">Sold out</span>'}
        </div>
        ${isAvailable && p.stock <= 5 ? `<span class="left">Only ${p.stock} left in store</span>` : ''}
        ${!isAvailable ? '<button class="btn" disabled>Sold out today</button>'
          : !storeOpen ? `<button class="btn cust-closed-btn" disabled title="Store closed · Browsing only">${q ? `${q} Saved in Cart · Closed` : 'Store Closed · Browse Only'}</button>`
          : q ? `
            <div class="qty">
              <button data-action="cart-dec" data-id="${p.id}" aria-label="Decrease quantity of ${esc(p.n)}">−</button>
              <span aria-live="polite">${q}</span>
              <button data-action="cart-inc" data-id="${p.id}" aria-label="Increase quantity of ${esc(p.n)}">+</button>
            </div>`
          : `<button class="btn" data-action="cart-add" data-id="${p.id}">Add to cart</button>`
        }
      </div>
    </article>
  `;
}

function renderSectionHeader(kick, title, linkHref, linkLabel = 'View All') {
  return `
    <div class="sec-h rv">
      <div><span class="kick">${kick}</span><h2>${title}</h2></div>
      <a class="va" href="${linkHref}">${linkLabel} ${ARROW_SVG}</a>
    </div>
  `;
}

function renderHeroSlide(p, index, total, isBestSeller) {
  const isCurrent = index === heroCarousel.index;
  const promoInfo = StorageService.getProductPromoInfo(p);
  const promoText = promoInfo.hasPromo ? promoInfo.badgeText : '';
  const isAvailable = StorageService.isProductAvailable(p);

  let promoSub = '';
  if (promoInfo.hasPromo && promoInfo.promo) {
    const promo = promoInfo.promo;
    if (promo.end) {
      promoSub = `${promo.title} · until ${formatDateReadable(promo.end)}`;
    } else {
      promoSub = promo.title;
    }
  }

  const hasUploadedBanner = Boolean(promoInfo.hasPromo && promoInfo.promo && promoInfo.promo.image);

  return `
    <article class="slide ${isCurrent ? 'on' : ''}" role="group" aria-roledescription="slide"
             aria-label="${index + 1} of ${total}" style="${getProductBgVars(p)}"
             ${isCurrent ? '' : 'inert aria-hidden="true"'}>
      <div class="s-txt">
        <span class="s-kick sa" style="--d:0">
          ${CATEGORY_SINGULAR[p.cat] || p.cat}${isBestSeller ? ' · Best seller' : ''}${promoText ? ' · ' + promoText : ''}
        </span>
        ${promoSub ? `<span class="s-promo-sub sa" style="--d:0.5">${esc(promoSub)}</span>` : ''}
        <h2 class="sa" style="--d:1">${esc(p.n)}</h2>
        <p class="sa" style="--d:2">${esc(p.desc || '')}</p>
        <div class="s-price sa" style="--d:3">
          ${promoInfo.hasPromo ? `<s>${php(p.price)}</s>` : ''}
          <span>${php(promoInfo.effectivePrice)}</span>
        </div>
        <div class="s-cta sa" style="--d:4">
          ${isAvailable ? `
            <a class="btn dk lg" href="#/product/${p.id}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.7a1 1 0 0 0 1-.8L20 7H6"/>
              </svg>
              ${StorageService.getStoreStatus().isOpen ? 'Order Now' : 'View Details'}
            </a>`
            : '<span class="chip low">Sold out</span>'
          }
        </div>
      </div>
      <div class="s-art">
        ${lemonWheelSvg('s-deco a')}
        ${lemonWheelSvg('s-deco b')}
        ${hasUploadedBanner && (promoInfo.promo.image.startsWith('/uploads/') || promoInfo.promo.image.startsWith('data:image/'))
          ? `<img src="${esc(promoInfo.promo.image)}" class="main" alt="${esc(promoInfo.promo.title || p.n)}" style="border-radius:18px;object-fit:cover;max-height:360px">`
          : renderProductArt(p, 'main')
        }
      </div>
    </article>
  `;
}

/* ==========================================================================
   VIEW TEMPLATES
   ========================================================================== */
const Views = {
  home() {
    const products = StorageService.getProducts();
    const available = products.filter(StorageService.isProductAvailable);
    const sortedBySold = [...available].sort((a, b) => b.sold - a.sold);
    const bestIds = sortedBySold.slice(0, 3).map(p => p.id);

    // Curate slides for hero:
    // 1. All available products in an active promotion, sorted by biggest discount first, then name
    const promotedAvailable = available.filter(p => StorageService.getProductPromoInfo(p).hasPromo);
    promotedAvailable.sort((a, b) => {
      const infoA = StorageService.getProductPromoInfo(a);
      const infoB = StorageService.getProductPromoInfo(b);
      const diffA = a.price - infoA.effectivePrice;
      const diffB = b.price - infoB.effectivePrice;
      if (diffB !== diffA) return diffB - diffA;
      return a.n.localeCompare(b.n);
    });

    const featuredSlides = [...promotedAvailable];

    // 2. If fewer than 3 slides, fill remaining slots with fallback logic
    const pushIfNew = p => {
      if (p && !featuredSlides.some(x => x.id === p.id)) {
        featuredSlides.push(p);
      }
    };
    if (featuredSlides.length < 3) pushIfNew(sortedBySold[0]);
    if (featuredSlides.length < 3) pushIfNew(sortedBySold.find(p => p.cat === 'Cake'));
    if (featuredSlides.length < 3) pushIfNew(sortedBySold.find(p => p.cat === 'Lemonade'));
    if (featuredSlides.length < 3) {
      sortedBySold.forEach(p => { if (featuredSlides.length < 3) pushIfNew(p); });
    }

    // 3. Maximum 5 slides
    const heroList = (featuredSlides.length ? featuredSlides : available).slice(0, 5);

    const lemonades = products.filter(p => p.cat === 'Lemonade');
    const cakes = products.filter(p => p.cat === 'Cake');
    const topSellers = sortedBySold.slice(0, 3);

    return `
      <h1 class="sr">Country Lemons – Fresh hand-squeezed lemonades and Japanese cakes, ordered ahead and picked up at the counter.</h1>

      <!-- Featured Carousel -->
      <section class="hero" id="hero" aria-roledescription="carousel" aria-label="Featured treats">
        <div class="hero-vp" id="hero-viewport">
          <div class="hero-track" id="hero-track">
            ${heroList.map((p, i) => renderHeroSlide(p, i, heroList.length, bestIds.includes(p.id))).join('')}
          </div>
        </div>
        <div class="hero-ctl">
          <div class="dots" role="group" aria-label="Select slide">
            ${heroList.map((p, i) => `
              <button class="dot ${i === heroCarousel.index ? 'on' : ''}" aria-label="Go to slide ${i + 1}: ${esc(p.n)}" ${i === heroCarousel.index ? 'aria-current="true"' : ''}>
                <i><b></b></i>
              </button>`).join('')}
          </div>
          <div class="arrows">
            <button class="ar" id="btn-hero-prev" aria-label="Previous slide">
              <svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>
            </button>
            <button class="ar" id="btn-hero-next" aria-label="Next slide">
              <svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>
            </button>
          </div>
        </div>
      </section>

      ${renderStoreClosedBanner() ? `<div class="wrap" style="margin-top:20px">${renderStoreClosedBanner()}</div>` : ''}

      <!-- House Favorites Section -->
      <section class="sec ed">
        <div class="wrap">
          ${renderSectionHeader('Fresh from our counter', 'House Favorites', '#/menu')}
          <div class="hs">
            ${heroList.map((p, i) => renderProductCard(p, { tall: 1, editor: 1, rv: 1, i })).join('')}
          </div>
        </div>
      </section>

      <!-- Fresh Lemonades Section -->
      <section class="sec lm">
        <div class="wrap">
          ${renderSectionHeader('Chilled &amp; Refreshing', 'Fresh Lemonades', '#/menu/Lemonade')}
          <div class="pg">
            ${lemonades.map((p, i) => renderProductCard(p, { best: bestIds.includes(p.id), rv: 1, i })).join('')}
          </div>
        </div>
      </section>

      <!-- Japanese Cakes Section -->
      <section class="sec jc">
        <div class="wrap">
          ${renderSectionHeader('Soft, Zesty &amp; Sweet', 'Japanese Cakes', '#/menu/Cake')}
          <div class="pg">
            ${cakes.map((p, i) => renderProductCard(p, { best: bestIds.includes(p.id), rv: 1, i })).join('')}
          </div>
        </div>
      </section>

      <!-- Top Sellers Ranking -->
      ${topSellers.length ? `
      <section class="sec">
        <div class="wrap">
          ${renderSectionHeader('Store favorites', 'Top Sellers', '#/menu', 'Full menu')}
          <div class="rk">
            ${topSellers.map((p, i) => `
              <a class="rv" style="${getProductBgVars(p)};--i:${i}" href="#/product/${p.id}">
                <span class="n" aria-hidden="true">${i + 1}</span>
                <span class="th">${renderProductArt(p)}</span>
                <span>
                  <b>${esc(p.n)}</b>
                  <span>${php(StorageService.getEffectivePrice(p))} · ${p.sold} satisfied orders</span>
                </span>
              </a>`).join('')}
          </div>
        </div>
      </section>` : ''}

      <!-- How Store Pickup Works -->
      <section class="sec">
        <div class="wrap">
          <div class="sec-h rv">
            <div><span class="kick">Simple &amp; Convenient</span><h2>Order ahead, pick up on the way</h2></div>
          </div>
          <div class="how">
            <div class="rv" style="--i:0">
              <h3>1. Choose your treats</h3>
              <p>Browse signature lemonades and Japanese cakes, then add your selections to the cart.</p>
            </div>
            <div class="rv" style="--i:1">
              <h3>2. Pay via GCash</h3>
              <p>GCash is our official online payment. Select your preferred pickup time slot at checkout.</p>
            </div>
            <div class="rv" style="--i:2">
              <h3>3. Pick up at counter</h3>
              <p>Visit us at <b>Esperanza St., Greater Lagro, Quezon City</b> (Mon–Sat, 10:00 AM – 5:00 PM). <a href="${esc(STORE_CONFIG.mapUrl)}" target="_blank" rel="noopener" style="color:var(--green-d);font-weight:700;text-decoration:underline">Google Maps ↗</a></p>
            </div>
          </div>
        </div>
      </section>

      <!-- Call to Action Banner -->
      <div class="cta rv">
        <div>
          <h2>It’s <i>Country Lemon</i> time.</h2>
          <a class="btn lg" href="#/menu">Explore the Full Menu</a>
        </div>
      </div>
    `;
  },

  menu() {
    const filters = {
      cat: CustomerState.cat,
      inStockOnly: CustomerState.inStockOnly,
      query: CustomerState.searchQuery,
      sortBy: CustomerState.sortBy
    };
    const list = StorageService.getProducts(filters);
    const sorted = [...StorageService.getProducts()].sort((a, b) => b.sold - a.sold);
    const bestIds = sorted.slice(0, 3).map(p => p.id);
    const title = CATEGORY_LABELS[CustomerState.cat] || 'Full Menu';

    return `
      <div class="wrap page">
        <h1 class="pt">${title}</h1>
        <p class="sub">Fresh hand-squeezed lemonades and Japanese cakes. Order ahead and pick up at the store.</p>

        ${renderStoreClosedBanner({ compact: true })}

        <!-- Category Filter Tabs -->
        <div class="tabs menu-cats" style="display:flex;gap:8px;margin:20px 0;flex-wrap:wrap">
          ${[['All', 'All products', '#/menu'], ['Lemonade', 'Lemonades', '#/menu/Lemonade'], ['Cake', 'Japanese Cakes', '#/menu/Cake']].map(([c, label, href]) => `
            <a class="pill ${c === CustomerState.cat ? 'on' : ''}" href="${href}">${label}</a>`).join('')}
        </div>

        <!-- Search & Sort Controls -->
        <div class="menu-tools">
          <label class="mt-search">Search menu
            <input type="search" id="input-menu-search" value="${esc(CustomerState.searchQuery)}" placeholder="Search by name or flavor..." autocomplete="off">
          </label>
          <label class="mt-sort">Sort by
            <select id="select-menu-sort">
              <option value="def" ${CustomerState.sortBy === 'def' ? 'selected' : ''}>Menu order</option>
              <option value="pop" ${CustomerState.sortBy === 'pop' ? 'selected' : ''}>Most popular</option>
              <option value="lo" ${CustomerState.sortBy === 'lo' ? 'selected' : ''}>Price: low to high</option>
              <option value="hi" ${CustomerState.sortBy === 'hi' ? 'selected' : ''}>Price: high to low</option>
              <option value="az" ${CustomerState.sortBy === 'az' ? 'selected' : ''}>Alphabetical A–Z</option>
            </select>
          </label>
          <label class="mt-stock">
            <input type="checkbox" id="check-instock" ${CustomerState.inStockOnly ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--green)"> In stock only
          </label>
        </div>

        <p class="mu sm" style="margin:0 0 18px" role="status">${list.length} item${list.length === 1 ? '' : 's'} available</p>

        ${list.length ? `
          <div class="pg">
            ${list.map((p, i) => renderProductCard(p, { best: bestIds.includes(p.id), i })).join('')}
          </div>`
          : `<div class="card empty">
              <p>No items matched your search filters.</p>
              <button class="btn" id="btn-clear-filters">Clear Filters</button>
            </div>`
        }
      </div>
    `;
  },

  product() {
    const p = StorageService.getProductById(CustomerState.pid);
    if (!p) return Views.not_found();

    const cart = StorageService.getCart();
    const q = cart[p.id] || 0;
    const isAvailable = StorageService.isProductAvailable(p);
    const related = StorageService.getProducts({ cat: p.cat }).filter(x => x.id !== p.id);
    const bestIds = [...StorageService.getProducts()].sort((a, b) => b.sold - a.sold).slice(0, 3).map(x => x.id);
    const promoInfo = StorageService.getProductPromoInfo(p);
    const storeOpen = StorageService.getStoreStatus().isOpen;

    return `
      <div class="wrap page">
        <nav class="crumbs" aria-label="Breadcrumb">
          <a href="#/">Home</a><span>/</span>
          <a href="#/menu/${p.cat}">${CATEGORY_LABELS[p.cat] || p.cat}</a><span>/</span>
          <span aria-current="page">${esc(p.n)}</span>
        </nav>

        ${renderStoreClosedBanner({ compact: true })}

        <div class="pd">
          <div class="pd-art ${isAvailable ? '' : 'so'}" style="${getProductBgVars(p)}">
            ${renderProductArt(p)}
            ${!isAvailable ? '<span class="so-badge">Sold out</span>' : ''}
            ${bestIds.includes(p.id) ? '<span class="tag">Best seller</span>' : ''}
            ${promoInfo.hasPromo ? `<span class="tag pr">${promoInfo.badgeText}</span>` : ''}
          </div>

          <div class="pd-info">
            <span class="eyebrow">${CATEGORY_SINGULAR[p.cat] || p.cat}</span>
            <h1>${esc(p.n)}</h1>
            <p class="lead">${esc(p.desc || '')}</p>

            <div class="pd-price">
              ${promoInfo.hasPromo ? `<s>${php(p.price)}</s>` : ''}
              <span>${php(promoInfo.effectivePrice)}</span>
              ${promoInfo.hasPromo ? `<span class="chip sm ok" style="margin-left:8px">${promoInfo.badgeText}</span>` : ''}
            </div>

            <div style="display:flex;gap:8px;align-items:center;margin-bottom:12px">
              ${isAvailable ? '<span class="chip ok">Ready to order</span>' : '<span class="chip low">Currently sold out</span>'}
              ${isAvailable && p.stock <= 5 ? `<span class="mu sm" style="color:var(--bad);font-weight:700">Only ${p.stock} left in stock</span>` : ''}
            </div>

            ${!isAvailable ? '<div class="so-note" role="status"><span>This item is sold out for now. Fresh batches are made daily, so check back soon or pick something else below.</span></div>' : ''}

            <div class="pd-act">
              ${!isAvailable ? `<button class="btn lg" disabled>Sold out</button><a class="btn o lg" href="#/menu/${p.cat}">See other ${p.cat === 'Cake' ? 'cakes' : 'lemonades'}</a>`
                : !storeOpen ? `
                  <button class="btn lg" disabled>Ordering Closed (10 AM–5 PM)</button>
                  ${q ? '<a class="btn o lg" href="#/cart">View Saved Cart</a>' : ''}
                  <a class="btn o lg" href="#/menu">Browse Menu</a>`
                : (q ? `
                  <div class="qty" style="height:48px">
                    <button data-action="cart-dec" data-id="${p.id}" aria-label="Decrease quantity">−</button>
                    <span aria-live="polite" style="font-size:18px">${q}</span>
                    <button data-action="cart-inc" data-id="${p.id}" aria-label="Increase quantity">+</button>
                  </div>`
                  : `<button class="btn lg" data-action="cart-add" data-id="${p.id}">Add to Cart</button>`
                ) + `
                <button class="btn dk lg" data-action="direct-order" data-id="${p.id}">
                  ${q ? 'View in Cart' : 'Order Now'}
                </button>`
              }
            </div>

            <ul class="facts">
              <li>Freshly prepared on pickup schedule</li>
              <li>Store pickup only at Country Lemons counter, no delivery fees</li>
              <li>Pay seamlessly with GCash Send Money / QR</li>
              <li>Store pickup open Mon–Sat · 10:00 AM – 5:00 PM (Closed Sundays)</li>
            </ul>
          </div>
        </div>

        ${related.length ? `
          <div class="sec-h" style="margin-top:56px">
            <div><span class="kick">Complete your treat</span><h2>More ${CATEGORY_LABELS[p.cat] || ''}</h2></div>
            <a class="va" href="#/menu/${p.cat}">View All ${ARROW_SVG}</a>
          </div>
          <div class="pg">
            ${related.map((x, i) => renderProductCard(x, { best: bestIds.includes(x.id), i })).join('')}
          </div>` : ''
        }
      </div>
    `;
  },

  promo() {
    const promo = StorageService.getPromotionById(CustomerState.promoId);
    if (!promo || StorageService.getPromotionStatus(promo) !== 'active') {
      return `
        <div class="wrap page" style="text-align:center;padding:64px 16px">
          <h2>Promotion Unavailable</h2>
          <p class="mu" style="margin-top:6px">This promotion has ended or is currently paused.</p>
          <a href="#/" class="btn lg" style="margin-top:20px">← Back to Menu</a>
        </div>
      `;
    }

    const prods = (promo.productIds || []).map(id => StorageService.getProductById(id)).filter(Boolean);
    const summary = StorageService.getPromotionDiscountSummary(promo);
    const dateRange = StorageService.formatPromotionDateRange(promo);

    let badgeText = 'PROMO DEAL';
    if (promo.type === 'pct') badgeText = `${promo.value}% OFF`;
    else if (promo.type === 'off') badgeText = `₱${promo.value} OFF`;
    else if (promo.type === 'fix') badgeText = `₱${promo.value} DEAL`;

    return `
      <div class="wrap page">
        <!-- Back Link -->
        <div style="margin-bottom:18px">
          <a href="#/" class="va" style="font-weight:700;display:inline-flex;align-items:center;gap:6px">
            ← Back to All Treats
          </a>
        </div>

        ${renderStoreClosedBanner({ compact: true })}

        <!-- Promo Hero Card -->
        <div class="cust-promo-hero-card" style="background:#fff;border:1px solid var(--line);border-radius:20px;overflow:hidden;box-shadow:var(--sh-sm);margin-bottom:32px">
          <div class="cust-promo-hero-banner ${promoBannerClass(promo)}" style="height:150px;width:100%;display:flex;align-items:center;justify-content:center;font-family:'Bricolage Grotesque',sans-serif;font-size:26px;font-weight:800;overflow:hidden">
            ${renderPromoBannerContent(promo)}
          </div>
          <div style="padding:22px 26px">
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
              <span class="tag pr" style="font-size:12px">${badgeText}</span>
              <h1 style="font-size:24px;margin:0;color:var(--ink)">${esc(promo.title)}</h1>
            </div>
            <p style="margin:0 0 10px;font-size:15px;color:var(--ink-soft);line-height:1.5">${esc(promo.desc || summary)}</p>
            <span class="mu sm" style="font-weight:700;display:block">Valid: ${esc(dateRange)} · ${prods.length} product${prods.length === 1 ? '' : 's'}</span>
          </div>
        </div>

        <!-- Filtered Promotion Products Grid -->
        <div class="sec-h" style="margin-bottom:18px">
          <div>
            <span class="kick">Special Offer Menu</span>
            <h2>Eligible Treats in this Promotion</h2>
          </div>
        </div>

        <div class="pg" style="display:grid;grid-template-columns:repeat(auto-fill, minmax(min(100%, 280px), 1fr));gap:20px">
          ${prods.map(p => renderProductCard(p)).join('')}
        </div>
      </div>
    `;
  },

  cart() {
    const items = StorageService.getCartItems();
    const gone = Object.keys(StorageService.getCart())
      .map(id => StorageService.getProductById(id))
      .filter(prod => prod && !StorageService.isProductAvailable(prod));
    if (!items.length) return Views.empty_cart(gone);

    CustomerState.cachedCartPrices = CustomerState.cachedCartPrices || {};
    let pricesChanged = false;
    items.forEach(it => {
      const prevPrice = CustomerState.cachedCartPrices[it.product.id];
      if (prevPrice !== undefined && prevPrice !== it.unitPrice) {
        pricesChanged = true;
      }
      CustomerState.cachedCartPrices[it.product.id] = it.unitPrice;
    });

    const storeOpen = StorageService.getStoreStatus().isOpen;

    return `
      <div class="wrap page">
        <h1 class="pt">Your Shopping Cart</h1>
        <p class="sub">Review your selected drinks and cake slices before checkout.</p>

        ${renderStoreClosedBanner()}

        ${gone.length ? `
          <div class="so-note" role="alert"><span>${gone.map(g => esc(g.n)).join(', ')} ${gone.length === 1 ? 'is' : 'are'} sold out and not included in this order.</span></div>
        ` : ''}

        ${pricesChanged ? `
          <div class="toast-inline-alert" style="background:#FFF8D9;border:1px solid #F0DE90;padding:12px 16px;border-radius:12px;font-size:13px;font-weight:600;margin-bottom:18px;display:flex;align-items:center;gap:10px;color:#855800" role="status">
            <span>Item prices have been updated to reflect active store promotions.</span>
          </div>
        ` : ''}

        <div class="two">
          <div class="card">
            ${items.map(item => `
              <div class="row cart-item-row" style="${getProductBgVars(item.product)}">
                <span class="th cart-th">${renderProductArt(item.product)}</span>
                <span class="nm cart-nm">
                  <a href="#/product/${item.product.id}"><b>${esc(item.product.n)}</b></a><br>
                  <span class="mu sm">
                    ${item.unitPrice < item.product.price ? `<s>${php(item.product.price)}</s> <b>${php(item.unitPrice)}</b> each` : `${php(item.unitPrice)} each`}
                  </span>
                </span>
                <div class="cart-bottom-row">
                  <span class="qty cart-qty">
                    <button data-action="cart-dec" data-id="${item.product.id}" aria-label="Decrease quantity">−</button>
                    <span>${item.qty}</span>
                    <button data-action="cart-inc" data-id="${item.product.id}" aria-label="Increase quantity" ${storeOpen ? '' : 'disabled title="Store closed — cannot add more items"'}>+</button>
                  </span>
                  <div class="cart-actions">
                    <b class="cart-subtot">${php(item.subtotal)}</b>
                    <button class="x cart-remove" data-action="cart-remove" data-id="${item.product.id}" aria-label="Remove item">✕</button>
                  </div>
                </div>
              </div>`).join('')}
          </div>

          ${renderCustomerOrderSummary(
            storeOpen
              ? '<a class="btn full lg" href="#/checkout">Proceed to Checkout</a>'
              : '<button class="btn full lg" type="button" disabled>Checkout Paused · Store Closed</button><p class="mu sm" style="margin:10px 0 0;text-align:center">Your selected items are saved. Come back when the store opens.</p>'
          )}
        </div>
      </div>
    `;
  },

  checkout() {
    if (!StorageService.getStoreStatus().isOpen) return renderStoreClosedCheckoutView('Checkout & Pickup');
    const items = StorageService.getCartItems();
    if (!items.length) return Views.empty_cart();

    const slots = getCustomerPickupSlots();

    const hasSlots = Array.isArray(slots) && slots.length > 0;
    const f = CustomerState.form;

    // Ensure dropdown always has a valid selected option
    if (hasSlots) {
      if (!slots.some(s => String(s.value) === String(f.slot))) {
        f.slot = slots[0].value;
      }
    } else {
      f.slot = '';
      CustomerState.errors.slot = CustomerState.errors.slot || 'No pickup time slots are currently available.';
    }

    // Earliest slot info notice: if store is closed or about to close today
    const earliestSlot = hasSlots ? slots[0] : null;
    const isClosedToday = earliestSlot && earliestSlot.label && earliestSlot.label.startsWith('Tomorrow');
    const earliestLabel = earliestSlot ? earliestSlot.label : 'Tomorrow · 10:00 AM';
    const slotError = CustomerState.errors.slot || '';

    return `
      <div class="wrap page">
        <h1 class="pt">Checkout &amp; Pickup</h1>
        <p class="sub">Tell us who is picking up your order and select your time.</p>

        <div class="two">
          <div class="card">
            <h2 style="color:var(--green-d);margin-bottom:16px">Pickup Information</h2>

            <label for="input-cust-name"><span>Your Full Name</span>
              <input id="input-cust-name" value="${esc(f.name)}" placeholder="e.g., Juan Dela Cruz" autocomplete="name" maxlength="60" aria-invalid="${!!CustomerState.errors.name}">
              <span class="err" id="err-cust-name" aria-live="polite">${esc(CustomerState.errors.name || '')}</span>
            </label>

            <label for="input-cust-phone"><span>Mobile Number (e.g., 09171234567)</span>
              <input id="input-cust-phone" type="tel" inputmode="numeric" value="${esc(f.phone)}" placeholder="09XXXXXXXXX" maxlength="13" aria-invalid="${!!CustomerState.errors.phone}">
              <span class="err" id="err-cust-phone" aria-live="polite">${esc(CustomerState.errors.phone || '')}</span>
            </label>

            <label for="select-cust-slot"><span>Preferred Pickup Time Slot</span>
              <div id="checkout-slot-notice" class="${isClosedToday ? 'slot-closed-notice' : ''}" role="status" style="${isClosedToday ? '' : 'display:none'}">
                ${isClosedToday ? `<span>The store is closed for today. The earliest pickup is ${esc(earliestLabel)}.</span>` : ''}
              </div>
              <select id="select-cust-slot" aria-invalid="${!!slotError}">
                ${hasSlots
                  ? slots.map(s => `<option value="${esc(s.value)}" ${String(s.value) === String(f.slot) ? 'selected' : ''}>${esc(s.label)}</option>`).join('')
                  : '<option value="" disabled selected>No slots available</option>'
                }
              </select>
              <span class="err" id="err-cust-slot" aria-live="polite">${esc(slotError || '')}</span>
            </label>

            <label for="textarea-cust-note"><span>Special Instructions for Store (Optional)</span>
              <textarea id="textarea-cust-note" rows="2" maxlength="140" placeholder="e.g., Less ice, separate cups...">${esc(f.note)}</textarea>
            </label>

            <div style="background:var(--cream2);padding:14px;border-radius:12px;margin:16px 0;display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap">
              <div style="flex:1;min-width:210px">
                <div>
                  <b>Store Counter Pickup Only</b><br>
                  <span class="mu sm" style="display:block;margin-top:2px;color:var(--ink)">${esc(STORE_CONFIG.pickupLocation)}</span>
                  <span class="mu sm">Mon–Sat · 10:00 AM – 5:00 PM PHT · Present Order ID on arrival</span>
                </div>
              </div>
              <a class="btn sm o" href="${esc(STORE_CONFIG.directionsUrl)}" target="_blank" rel="noopener" style="background:#fff;flex-shrink:0">Get Directions ↗</a>
            </div>

            <div style="background:var(--mint);border:1px solid var(--mint-border);padding:14px;border-radius:12px;display:flex;gap:12px;align-items:center">
              <span class="gc" style="margin:0">GCash</span>
              <div>
                <b>Online Payment via GCash</b><br>
                <span class="mu sm">Official online checkout. You will enter your receipt reference on the next step.</span>
              </div>
            </div>
          </div>

          ${renderCustomerOrderSummary(`<button class="btn full lg" id="btn-proceed-pay" ${!hasSlots ? 'disabled' : ''}>Continue to GCash Payment</button>`)}
        </div>
      </div>
    `;
  },

  pay() {
    if (!StorageService.getStoreStatus().isOpen) return renderStoreClosedCheckoutView('GCash Payment');
    const items = StorageService.getCartItems();
    if (!items.length) return Views.empty_cart();

    const total = StorageService.getCartTotal();
    const f = CustomerState.form;

    // Safely retrieve chosen slot details
    const slots = getCustomerPickupSlots();
    const selectedSlot = (Array.isArray(slots) && slots.length)
      ? (slots.find(s => String(s.value) === String(f.slot)) || slots[0])
      : null;
    const pickupSlotDisplay = selectedSlot ? selectedSlot.label : (f.slot || 'Store Counter Pickup');

    return `
      <div class="wrap page">
        <h1 class="pt">GCash Payment</h1>
        <p class="sub">Send ${php(total)} via GCash Send Money, then input your transaction reference.</p>

        <div class="two">
          <div class="card">
            <span class="gc">GCash Verified Merchant</span>

            <div style="background:var(--cream2);padding:12px 14px;border-radius:12px;margin:12px 0 16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
              <div>
                <span class="mu sm">Preferred Pickup</span><br>
                <b>${esc(pickupSlotDisplay)}</b> · <span class="mu sm">${esc(f.name || 'Customer')}</span>
              </div>
              <a href="#/checkout" class="sm" style="color:var(--green-d);font-weight:700">Change</a>
            </div>

            <div style="background:var(--lemon-s);border:1px solid var(--line);border-radius:12px;padding:14px;margin:0 0 18px">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px">
                <b>GCash Payment Instructions</b>
                <button type="button" class="btn sm o" data-action="copy-store-gcash" data-number="${esc(STORE_CONFIG.gcashNumber)}" style="font-size:12px;padding:4px 10px;background:#fff">
                  Copy ${esc(STORE_CONFIG.gcashNumber)}
                </button>
              </div>
              <ol style="margin:6px 0 0;padding-left:20px;line-height:1.7;font-size:14px">
                <li>Open your GCash app and select <b>Send Money (Express Send)</b>.</li>
                <li>Send exactly <b>${php(total)}</b> to <b>${esc(STORE_CONFIG.gcashAccountName)} (${esc(STORE_CONFIG.gcashNumber)})</b>.</li>
                <li>Copy the <b>13-digit Reference Number</b> from your GCash confirmation receipt or SMS.</li>
                <li>Paste the reference number and upload your <b>GCash receipt screenshot</b> below so the store can verify your payment.</li>
              </ol>
            </div>

            <label for="input-gcash-ref"><span>GCash Reference Number (Exact 13 Digits)</span>
              <input id="input-gcash-ref" inputmode="numeric" value="${esc(CustomerState.pay.ref)}" placeholder="e.g., 9012837465011" maxlength="13" aria-invalid="${!!CustomerState.errors.ref}">
              <span class="err">${esc(CustomerState.errors.ref || '')}</span>
            </label>

            <div style="margin-top:16px;margin-bottom:18px">
              <span style="font-size:13px;font-weight:700;display:block;margin-bottom:6px">Payment Receipt Screenshot (Required)</span>
              ${CustomerState.pay.proofDataUrl && CustomerState.pay.proofDataUrl.startsWith('data:image/') ? `
                <div class="gcash-proof-preview-card" style="display:flex;align-items:center;gap:12px;background:var(--surface-2);border:1px solid var(--line);border-radius:12px;padding:10px 14px">
                  <img src="${esc(CustomerState.pay.proofDataUrl)}" alt="GCash Receipt Preview" style="width:52px;height:52px;object-fit:cover;border-radius:8px;border:1px solid var(--line);box-shadow:0 1px 3px rgba(0,0,0,0.1)">
                  <div style="flex:1;min-width:0">
                    <div style="font-weight:700;font-size:13px;color:var(--green-d)">✓ Receipt Attached</div>
                    <div class="mu sm" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(CustomerState.pay.proofName || 'receipt.jpg')}</div>
                  </div>
                  <button type="button" class="btn sm o danger" data-action="remove-proof" style="padding:4px 10px;font-size:12px">Remove</button>
                </div>
              ` : `
                <label for="file-gcash-proof" style="cursor:pointer;display:block">
                  <div style="border:2px dashed ${CustomerState.errors.proof ? 'var(--bad)' : 'var(--line)'};border-radius:12px;padding:16px 12px;text-align:center;background:var(--surface);transition:all 0.2s">
                    <b style="font-size:13px;color:var(--ink);display:block">Upload GCash Receipt Screenshot</b>
                    <span class="mu sm" style="display:block;margin-top:2px;font-size:12px">Required for payment verification · JPEG, PNG, or WebP</span>
                    <input id="file-gcash-proof" type="file" accept="image/jpeg,image/png,image/webp" style="display:none">
                  </div>
                </label>
              `}
              <span class="err" style="display:block;margin-top:6px">${esc(CustomerState.errors.proof || '')}</span>
            </div>

            <div class="pay-actions-group" style="display:flex;gap:10px;justify-content:space-between;margin-top:20px">
              <a class="btn o" href="#/checkout">← Back to Details</a>
              <button class="btn lg" id="btn-submit-order">Submit Order · ${php(total)}</button>
            </div>
          </div>

          ${renderCustomerOrderSummary('')}
        </div>
      </div>
    `;
  },

  orders() {
    const list = StorageService.getMyOrders();
    return `
      <div class="wrap page">
        <h1 class="pt">My Orders</h1>
        <p class="sub">Real-time order tracking and pickup status for your device.</p>

        <div class="card" style="margin-bottom:18px;padding:16px">
          <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap">
            <label for="input-track-order-id" style="flex:1;min-width:170px;margin:0">
              <span style="font-size:13px;font-weight:700;display:block;margin-bottom:6px">6-Digit Order #</span>
              <input id="input-track-order-id" type="text" inputmode="numeric" value="${esc(CustomerState.trackOrderId || '')}" placeholder="e.g., 482915" maxlength="10" style="margin:0">
            </label>
            <label for="input-track-phone-last4" style="flex:1;min-width:170px;margin:0">
              <span style="font-size:13px;font-weight:700;display:block;margin-bottom:6px">Last 4 Digits of Mobile #</span>
              <input id="input-track-phone-last4" type="text" inputmode="numeric" value="${esc(CustomerState.trackPhoneLast4 || '')}" placeholder="e.g., 4501" maxlength="4" style="margin:0">
            </label>
            <button type="button" class="btn" id="btn-track-order" style="height:44px;flex-shrink:0">Find Order</button>
          </div>
          ${CustomerState.errors.trackOrder ? `<span class="err" style="display:block;margin-top:6px">${esc(CustomerState.errors.trackOrder)}</span>` : ''}
        </div>

        ${list.length
          ? list.map(o => renderOrderCard(o, false)).join('')
          : `<div class="card empty">
              <p>You have no orders saved on this device yet. Place an order or enter your 6-digit Order # and mobile last 4 digits above to track it.</p>
              <a class="btn" href="#/menu">Explore the Menu</a>
            </div>`
        }
      </div>
    `;
  },

  order() {
    const isAuthorized = StorageService.isMyOrder(CustomerState.oid);
    if (!isAuthorized) {
      return `
        <div class="wrap page">
          <div class="card empty" style="max-width:540px;margin:24px auto;text-align:center;padding:32px 24px">
            <h1 class="pt" style="font-size:24px;margin-bottom:8px">Order Verification Required</h1>
            <p class="mu" style="margin:0 0 18px;line-height:1.6">
              For customer privacy, order details can only be viewed on the device that placed the order or after verifying your 6-digit Order # and mobile last 4 digits.
            </p>
            <a class="btn" href="#/orders">Verify &amp; Track My Order</a>
          </div>
        </div>
      `;
    }
    const o = StorageService.getOrderById(CustomerState.oid);
    if (!o) return Views.not_found();

    const isFresh = CustomerState.freshOrderId === o.id;

    return `
      <div class="wrap page">
        <nav class="crumbs" aria-label="Breadcrumb">
          <a href="#/">Home</a><span>/</span>
          <a href="#/orders">My orders</a><span>/</span>
          <span aria-current="page">#${o.id}</span>
        </nav>

        <h1 class="pt">${isFresh ? 'Order Received!' : 'Order #' + o.id}</h1>
        <p class="sub">${isFresh ? 'Your order is recorded and waiting for kitchen verification.' : 'Order Status & Receipt'}</p>

        <div class="two">
          ${renderOrderCard(o, true)}
          <div class="card">
            <h2 style="color:var(--green-d)">Pickup Location &amp; What’s Next</h2>
            <div style="background:var(--cream2);border:1px solid var(--line);border-radius:12px;padding:13px 14px;margin:12px 0">
              <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:var(--green-d);margin-bottom:3px">Country Lemons Pickup Counter</div>
              <b style="display:block;font-size:14px;color:var(--ink);line-height:1.4">${esc(STORE_CONFIG.pickupLocation)}</b>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
                <a class="btn sm" href="${esc(STORE_CONFIG.directionsUrl)}" target="_blank" rel="noopener">OTW Directions</a>
                <a class="btn sm o" href="${esc(STORE_CONFIG.mapUrl)}" target="_blank" rel="noopener" style="background:#fff">View on Google Maps ↗</a>
              </div>
            </div>
            <ol style="margin:12px 0;padding-left:20px;line-height:1.7;color:var(--mu)">
              <li>Staff verifies your GCash reference number against the store account.</li>
              <li>Kitchen begins freshly preparing your lemonades and cakes.</li>
              <li>Head to our counter at <b>${esc(STORE_CONFIG.shortAddress)}</b> for your scheduled slot (${esc(o.time || 'store schedule')}).</li>
              <li>Show Order #${o.id} to our friendly staff for pickup!</li>
            </ol>
            <a class="btn o" href="#/menu" style="margin-top:10px">Order Something Else</a>
          </div>
        </div>
      </div>
    `;
  },

  feedback() {
    const feedbackList = StorageService.getFeedback();
    const count = feedbackList.length;
    const eligibleOrders = StorageService.getMyOrders().filter(o => o.st === 3 && !o.rated);
    if (!CustomerState.feedbackForm.orderId && eligibleOrders.length > 0) {
      CustomerState.feedbackForm.orderId = eligibleOrders[0].id;
    }
    if (CustomerState.feedbackForm.orderId && !CustomerState.feedbackForm.phoneLast4) {
      const savedLast4 = StorageService.getMyOrderPhoneLast4(CustomerState.feedbackForm.orderId);
      if (savedLast4) CustomerState.feedbackForm.phoneLast4 = savedLast4;
    }

    return `
      <div class="wrap page">
        <h1 class="pt">Customer Reviews &amp; Feedback</h1>
        <p class="sub">Share your Country Lemons experience and rate our treats.</p>

        <div class="two">
          <div class="card">
            <h2 style="color:var(--green-d)">Leave a Verified Review</h2>
            <p class="mu sm" style="margin-bottom:12px">Reviews are verified using your completed 6-digit Order # and the last 4 digits of your mobile number.</p>

            <div style="display:flex;gap:10px;flex-wrap:wrap">
              <label for="input-review-order-id" style="flex:1;min-width:150px">Completed Order #
                <input id="input-review-order-id" type="text" inputmode="numeric" value="${CustomerState.feedbackForm.orderId ? esc(String(CustomerState.feedbackForm.orderId)) : ''}" placeholder="e.g., 827164" maxlength="10" aria-invalid="${!!CustomerState.errors.reviewOrderId}">
              </label>
              <label for="input-review-phone-last4" style="flex:1;min-width:150px">Mobile Last 4 Digits
                <input id="input-review-phone-last4" type="text" inputmode="numeric" value="${esc(CustomerState.feedbackForm.phoneLast4 || '')}" placeholder="e.g., 4505" maxlength="4" aria-invalid="${!!CustomerState.errors.reviewOrderId}">
              </label>
            </div>
            <span class="err" style="display:block;margin-bottom:8px">${esc(CustomerState.errors.reviewOrderId || '')}</span>
            
            <div class="stars" role="group" aria-label="Star rating">
              ${[1, 2, 3, 4, 5].map(i => `
                <button data-action="rate-star" data-star="${i}" class="${i <= CustomerState.feedbackForm.rating ? 'on' : ''}" aria-label="${i} stars">★</button>`).join('')}
            </div>
            <div class="err">${esc(CustomerState.errors.rating || '')}</div>

            <label for="input-review-name">Your Name (Optional)
              <input id="input-review-name" value="${esc(CustomerState.feedbackForm.name)}" maxlength="40">
            </label>

            <label for="textarea-review-text">Your Comments
              <textarea id="textarea-review-text" rows="4" maxlength="300" placeholder="How was the lemonade and cake?" aria-invalid="${!!CustomerState.errors.reviewText}">${esc(CustomerState.feedbackForm.text)}</textarea>
              <span class="err">${esc(CustomerState.errors.reviewText || '')}</span>
            </label>

            <button class="btn full" id="btn-submit-review">Submit Verified Review</button>
          </div>

          <div>
            <div class="card stat" style="border-radius:18px;margin-bottom:16px;text-align:center">
              <b style="font-size:32px;color:#C98100">${StorageService.getAverageRating()} ★</b>
              <span style="display:block;margin-top:4px" class="mu sm">Average rating from ${count} review${count === 1 ? '' : 's'}</span>
            </div>

            ${count ? feedbackList.slice(0, 6).map(f => `
              <div class="card" style="margin-bottom:12px">
                <div class="row" style="border:0;padding:0">
                  <h3 style="font-size:16px;margin:0">${esc(f.who)}</h3>
                  <span style="color:#C99A00">${stars(f.r)}</span>
                </div>
                <p style="margin:6px 0 0;font-size:14px">${esc(f.t)}</p>
              </div>`).join('')
              : '<div class="card empty"><p>No reviews yet. Be the first to review!</p></div>'
            }
          </div>
        </div>
      </div>
    `;
  },

  empty_cart(gone = []) {
    return `
      <div class="wrap page">
        <h1 class="pt">Your cart is empty</h1>
        <p class="sub">Start adding fresh lemonades or cake slices to place an order.</p>
        ${gone.length ? `<div class="so-note" role="alert"><span>${gone.map(g => esc(g.n)).join(', ')} ${gone.length === 1 ? 'is' : 'are'} sold out and was removed from your cart.</span></div>` : ''}
        <div class="card empty">
          <span class="empty-ic" aria-hidden="true"><svg viewBox="0 0 24 24">${NAV_ICONS.cart}</svg></span>
          <p>You have no items in your shopping bag right now.</p>
          <a class="btn" href="#/menu">Explore menu</a>
        </div>
      </div>
    `;
  },

  not_found() {
    return `
      <div class="wrap page">
        <div class="card empty">
          <h1 class="pt">Page Not Found</h1>
          <p class="mu">The requested page or product could not be located in our store.</p>
          <div style="display:flex;gap:10px;justify-content:center;margin-top:16px">
            <a class="btn" href="#/">Return Home</a>
            <a class="btn o" href="#/menu">Browse Menu</a>
          </div>
        </div>
      </div>
    `;
  }
};

/* ==========================================================================
   HELPER COMPONENT RENDERERS
   ========================================================================== */

function renderCustomerOrderSummary(buttonHtml) {
  const items = StorageService.getCartItems();
  const total = StorageService.getCartTotal();
  const regularTotal = StorageService.getCartRegularTotal();
  const savings = regularTotal - total;

  return `
    <aside class="card cust-order-summary" style="position:sticky;top:96px">
      <h2 style="color:var(--green-d);margin-bottom:14px">Order Summary</h2>
      ${items.map(i => `
        <div class="row summary-item-row" style="padding:8px 0">
          <span class="summary-label">${i.qty}× ${esc(i.product.n)}</span>
          <span class="summary-val">${php(i.subtotal)}</span>
        </div>`).join('')}

      <div class="row summary-item-row" style="border-top:1px solid var(--cream2);margin-top:6px;padding-top:10px">
        <span class="summary-label">Regular Subtotal</span>
        <span class="summary-val">${php(regularTotal)}</span>
      </div>

      ${savings > 0 ? `
        <div class="row summary-item-row" style="color:var(--green)">
          <span class="summary-label">Promotion Savings</span>
          <span class="summary-val">−${php(savings)}</span>
        </div>` : ''
      }

      <div class="row tot summary-item-row">
        <span class="summary-label">Total Amount</span>
        <b class="summary-val">${php(total)}</b>
      </div>

      ${buttonHtml}
    </aside>
  `;
}

function renderOrderCard(o, isDetailView) {
  const normalized = StorageService.normalizeOrderItems(o.items);
  const total = StorageService.getOrderTotal(o);

  return `
    <div class="card">
      <div class="row" style="border:0;padding:0">
        <h2 style="margin:0;color:var(--green-d)">Order #${o.id} · ${esc(o.who || o.name || 'Customer')}</h2>
        <span class="chip ${o.st >= 2 ? 'ok' : o.st === 4 ? 'low' : ''}">${ORDER_STATUS_LABELS[o.st]}</span>
      </div>
      <p class="mu" style="margin:4px 0 10px">${ORDER_STATUS_MESSAGES[o.st] || ''}</p>

      ${normalized.map(i => `
        <div class="row" style="padding:6px 0">
          <span>${i.q}× ${esc(i.n)}</span>
          <span>${i.u ? php(i.u * i.q) : ''}</span>
        </div>`).join('')}

      <div class="row tot">
        <span>${o.st === 0 ? 'Amount Submitted (Pending Verification)' : o.st === 4 ? 'Order Amount (Cancelled)' : 'Total Paid (Verified)'}</span>
        <b>${php(total)}</b>
      </div>

      <p class="mu sm" style="margin:10px 0">
        Pickup Time: <b>${esc(o.time || 'Today')}</b> · Payment: <b>${o.st === 0 ? 'Pending Store Verification' : o.st === 4 ? 'Cancelled' : 'GCash Verified'}</b> (Ref #${esc(o.ref || 'Pending')})<br>
        Pickup Location: <b>${esc(STORE_CONFIG.shortAddress)}</b> · <a href="${esc(STORE_CONFIG.directionsUrl)}" target="_blank" rel="noopener" style="color:var(--green-d);font-weight:700;text-decoration:underline">Get OTW Directions ↗</a>
        ${o.note ? `<br>Note: <i>${esc(o.note)}</i>` : ''}
      </p>

      ${(o.proof || o.hasProof) ? `
        <div style="margin:8px 0 12px;display:flex;align-items:center;gap:10px;background:var(--surface-2);border:1px solid var(--line);border-radius:10px;padding:8px 12px">
          <div style="flex:1;min-width:0">
            <span style="font-size:12px;font-weight:700;color:${o.st === 0 ? '#B45309' : o.st === 4 ? '#991B1B' : 'var(--green-d)'}">${o.st === 0 ? 'Receipt Screenshot Attached · Pending Owner Verification' : o.st === 4 ? 'Receipt Screenshot Attached · Order Cancelled' : '✓ Payment Screenshot Verified by Store Owner'}</span>
            <div class="mu sm" style="font-size:11px">Ref #${esc(o.ref || 'Submitted')} · ${o.st === 0 ? 'Kitchen begins prep once payment is verified' : o.st === 4 ? 'Cancelled' : 'Verified by Store Owner'}</div>
          </div>
        </div>
      ` : ''}

      ${(o.st < 3 && parseTime(o.time) < StorageService.getStoreClock()) ? `
        <div style="margin:10px 0;padding:11px 14px;border-radius:10px;background:#FFFBEB;border:1px solid #FDE68A;color:#92400E;font-size:13px;line-height:1.45">
          <b>Missed Your Pickup Time (${esc(o.time)})?</b><br>
          <span style="font-size:12px">${o.st === 2
            ? `Your prepared order is packed and held in our counter chiller until closing time. Please claim it today or call/text ${esc(STORE_CONFIG.gcashNumber)}.`
            : `Your scheduled pickup slot has passed. Please contact our store at ${esc(STORE_CONFIG.gcashNumber)} so we can reschedule your fresh pickup time.`}</span>
        </div>
      ` : ''}

      ${o.st === 4 ? `
        <div style="margin:12px 0;padding:12px 14px;border-radius:10px;background:#FEF2F2;border:1px solid #FECACA;color:#991B1B;font-size:13px;line-height:1.5">
          <b>${/unclaimed|no-show/i.test(o.cancelReason || '') ? 'Order Unclaimed (No-Show)' : 'Order Cancelled'}</b>${o.cancelReason ? ` — Reason: <b>${esc(o.cancelReason)}</b>` : ''}<br>
          <span style="font-size:12px;font-weight:500">${/unclaimed|no-show/i.test(o.cancelReason || '')
            ? `This paid order was prepared and held at the pickup counter until closing time, but was not claimed. Contact ${esc(STORE_CONFIG.gcashNumber)} if you need assistance.`
            : `If a verified GCash payment was already sent, please present your 13-digit Reference # at the counter or contact ${esc(STORE_CONFIG.gcashNumber)} for a full GCash refund.`}</span>
        </div>
      ` : `
        <div class="steps">
          ${[0, 1, 2, 3].map(step => `<i class="${step <= o.st ? 'd' : ''}"></i>`).join('')}
        </div>
        <div class="sl">
          ${['Pending', 'Preparing', 'Ready for pickup', 'Picked up'].map((s, idx) => `
            <span class="${idx === o.st ? 'on' : ''}">${s}</span>`).join('')}
        </div>
      `}

      <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap;align-items:center">
        ${isDetailView ? '' : `<a class="btn o" href="#/order/${o.id}">View Details</a>`}
        <button type="button" class="btn o sm" data-action="copy-order-id" data-id="${o.id}" style="min-height:40px">Copy #${o.id}</button>
        ${o.st === 3
          ? `<button type="button" class="btn o sm" data-action="reorder-order" data-id="${o.id}" style="min-height:40px">Order Again</button>`
          : ''}
        ${o.st === 3
          ? (o.rated ? '<span class="chip ok">Reviewed</span>' : `<a class="btn" href="#/feedback/${o.id}">Rate This Order</a>`)
          : ''}
      </div>
    </div>
  `;
}

/* ==========================================================================
   CHECKOUT TIME SLOT REFRESHER & CONTROLLER
   ========================================================================== */
let checkoutSlotInterval = null;

function refreshCheckoutSlotsDom() {
  if (CustomerState.view !== 'checkout') return;
  const selectEl = $('#select-cust-slot');
  if (!selectEl) return;

  // Do not refresh if user is actively interacting with the select
  if (document.activeElement === selectEl) return;

  const freshSlots = getCustomerPickupSlots();

  const hasSlots = Array.isArray(freshSlots) && freshSlots.length > 0;
  const currentSlotVal = CustomerState.form.slot;
  const slotStillValid = hasSlots && freshSlots.some(s => String(s.value) === String(currentSlotVal));

  if (!hasSlots) {
    CustomerState.form.slot = '';
    selectEl.innerHTML = '<option value="" disabled selected>No slots available</option>';
    selectEl.setAttribute('aria-invalid', 'true');
    const errEl = $('#err-cust-slot');
    if (errEl) errEl.textContent = 'No pickup time slots are currently available.';
    const btn = $('#btn-proceed-pay');
    if (btn) btn.disabled = true;
    return;
  }

  // If previous slot is no longer in the list (expired), update to first available slot
  if (!slotStillValid) {
    CustomerState.form.slot = freshSlots[0].value;
  }

  // Update options without resetting other form inputs
  selectEl.innerHTML = freshSlots.map(s =>
    `<option value="${s.value}" ${String(s.value) === String(CustomerState.form.slot) ? 'selected' : ''}>${s.label}</option>`
  ).join('');
  selectEl.value = CustomerState.form.slot;

  // Update closed notice
  const noticeEl = $('#checkout-slot-notice');
  const earliestSlot = freshSlots[0];
  const isClosedToday = earliestSlot && earliestSlot.label && earliestSlot.label.startsWith('Tomorrow');
  const earliestLabel = earliestSlot ? earliestSlot.label : 'Tomorrow · 10:00 AM';

  if (noticeEl) {
    if (isClosedToday) {
      noticeEl.className = 'slot-closed-notice';
      noticeEl.style.display = 'flex';
      noticeEl.innerHTML = `<span>The store is closed for today. The earliest pickup is ${esc(earliestLabel)}.</span>`;
    } else {
      noticeEl.className = '';
      noticeEl.style.display = 'none';
      noticeEl.innerHTML = '';
    }
  }

  const btn = $('#btn-proceed-pay');
  if (btn && btn.disabled && !CustomerState.errors.slot) {
    btn.disabled = false;
  }
}

function startCheckoutSlotRefresher() {
  if (checkoutSlotInterval) clearInterval(checkoutSlotInterval);
  checkoutSlotInterval = setInterval(() => {
    if (CustomerState.view === 'checkout') {
      refreshCheckoutSlotsDom();
    } else {
      clearInterval(checkoutSlotInterval);
      checkoutSlotInterval = null;
    }
  }, 60000); // 1 minute
}

/* ==========================================================================
   PRIMARY DRAW CONTROLLER
   ========================================================================== */
let lastObservedStoreOpenState = null;

function renderCustomerApp(options = {}) {
  const main = $('#main');
  const view = CustomerState.view;
  const count = StorageService.getCartCount();
  const soft = Boolean(options && options.soft);
  const preserveHero = Boolean(soft && $('#hero') && document.documentElement.classList.contains('ready'));
  lastObservedStoreOpenState = StorageService.getStoreStatus().isOpen;

  document.body.dataset.view = view;

  // Manage checkout slot refresher interval
  if (view === 'checkout') {
    startCheckoutSlotRefresher();
  } else if (checkoutSlotInterval) {
    clearInterval(checkoutSlotInterval);
    checkoutSlotInterval = null;
  }

  // Desktop Header Navigation Links
  const isCartFlow = ['cart', 'checkout', 'pay'].includes(view);
  const isOrderFlow = ['orders', 'order'].includes(view);

  const navItems = [
    ['home', 'Home', '#/', view === 'home'],
    ['lemonades', 'Lemonades', '#/menu/Lemonade', view === 'menu' && CustomerState.cat === 'Lemonade'],
    ['cakes', 'Japanese Cakes', '#/menu/Cake', view === 'menu' && CustomerState.cat === 'Cake'],
    ['menu', 'Full Menu', '#/menu', (view === 'menu' && CustomerState.cat === 'All') || view === 'product'],
    ['orders', 'My Orders', '#/orders', isOrderFlow],
    ['feedback', 'Feedback', '#/feedback', view === 'feedback']
  ];

  const navElem = $('#nav');
  if (navElem) {
    navElem.innerHTML = navItems.map(([k, label, href, on]) => `
      <a class="tab ${on ? 'on' : ''}" href="${href}" ${on ? 'aria-current="page"' : ''}>${label}</a>`).join('') +
      `<a class="tab cartb ${isCartFlow ? 'on' : ''}" href="#/cart" aria-label="Cart, ${count} items">
        Cart${count ? `<span class="cnt">${count}</span>` : ''}
      </a>`;
  }

  // Category Pills (Sub-header)
  const pillsElem = $('#pills');
  if (pillsElem) {
    pillsElem.innerHTML = [
      ['All Items', '#/menu', view === 'menu' && CustomerState.cat === 'All'],
      ['Lemonades', '#/menu/Lemonade', view === 'menu' && CustomerState.cat === 'Lemonade'],
      ['Japanese Cakes', '#/menu/Cake', view === 'menu' && CustomerState.cat === 'Cake']
    ].map(([label, href, on]) => `<a class="pill ${on ? 'on' : ''}" href="${href}">${label}</a>`).join('');
  }

  // Mobile Bottom Tabbar
  const activeOrderCount = StorageService.getMyOrders().filter(o => o.st < 3).length;
  const tabbarElem = $('#tabbar');
  if (tabbarElem) {
    tabbarElem.innerHTML = [
      ['home', 'Home', '#/', view === 'home'],
      ['menu', 'Menu', '#/menu', view === 'menu' || view === 'product'],
      ['cart', 'Cart', '#/cart', isCartFlow],
      ['orders', 'Orders', '#/orders', isOrderFlow],
      ['feedback', 'Reviews', '#/feedback', view === 'feedback']
    ].map(([key, label, href, on]) => `
      <a href="${href}" class="${on ? 'on' : ''}" ${on ? 'aria-current="page"' : ''}>
        <span class="tb-ico">
          <svg viewBox="0 0 24 24" aria-hidden="true">${NAV_ICONS[key]}</svg>
          ${key === 'cart' && count ? `<span class="tb-badge" aria-label="${count} items in cart">${count > 99 ? '99+' : count}</span>` : ''}
          ${key === 'orders' && activeOrderCount ? `<span class="tb-badge" aria-label="${activeOrderCount} active orders">${activeOrderCount > 99 ? '99+' : activeOrderCount}</span>` : ''}
        </span>
        <span class="tb-lbl">${label}</span>
      </a>`).join('');
  }

  // Main Page Content
  if (main) {
    const renderer = Views[view] || Views.home;
    main.innerHTML = renderer();
    main.className = soft ? 'soft' : 'enter';

    if (preserveHero) {
      const heroRoot = $('#hero');
      if (heroRoot) heroRoot.classList.add('soft');
    }

    initHeroCarousel(preserveHero);
    initScrollReveal(soft);
  }
}

/* ==========================================================================
   HERO CAROUSEL CONTROLLER
   ========================================================================== */
const heroCarousel = {
  index: 0,
  elapsed: 0,
  timer: null,
  stop: () => {}
};

function initHeroCarousel(preserveProgress = false) {
  heroCarousel.stop();
  heroCarousel.stop = () => {};

  const root = $('#hero');
  if (!root) return;

  const track = $('#hero-track');
  const slides = [...root.querySelectorAll('.slide')];
  const dots = [...root.querySelectorAll('.dot')];
  const total = slides.length;
  const DURATION = 6500;
  const reducedMotion = isReducedMotion();

  let current = Math.min(heroCarousel.index, total - 1);
  let elapsed = preserveProgress ? Math.min(heroCarousel.elapsed || 0, DURATION - 50) : 0;
  heroCarousel.elapsed = elapsed;
  let lastTime = 0;
  let rafId = 0;

  if (reducedMotion || total < 2) dots.forEach(d => d.classList.add('np'));

  function setSlide(i, instant = false, resetElapsed = true) {
    current = (i + total) % total;
    heroCarousel.index = current;
    if (resetElapsed) {
      elapsed = 0;
      heroCarousel.elapsed = 0;
      root.classList.remove('soft');
    }

    if (track) {
      track.style.transition = instant ? 'none' : 'transform .6s cubic-bezier(.2,1,.3,1)';
      track.style.transform = `translateX(${-current * 100}%)`;
    }

    slides.forEach((s, j) => {
      const on = j === current;
      s.classList.toggle('on', on);
      if (on) {
        s.removeAttribute('inert');
        s.removeAttribute('aria-hidden');
      } else {
        s.setAttribute('inert', '');
        s.setAttribute('aria-hidden', 'true');
      }
    });

    dots.forEach((d, j) => {
      d.classList.toggle('on', j === current);
      if (j === current) d.setAttribute('aria-current', 'true');
      else d.removeAttribute('aria-current');
      const b = d.querySelector('b');
      if (b) b.style.setProperty('--p', (!resetElapsed && j === current) ? Math.min(1, elapsed / DURATION) : 0);
    });
  }
  setSlide(current, true, !preserveProgress);

  const isPaused = () => reducedMotion || total < 2 || document.hidden || root.matches(':hover') || root.querySelector(':focus-visible');

  function tick(timestamp) {
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(80, timestamp - (lastTime || timestamp));
    lastTime = timestamp;
    if (isPaused()) return;

    elapsed += dt;
    heroCarousel.elapsed = elapsed;
    const activeBar = dots[current] ? dots[current].querySelector('b') : null;
    if (activeBar) activeBar.style.setProperty('--p', Math.min(1, elapsed / DURATION));

    if (elapsed >= DURATION) {
      setSlide(current + 1);
    }
  }

  if (!reducedMotion && total > 1) {
    rafId = requestAnimationFrame(tick);
  }

  const nextBtn = $('#btn-hero-next');
  const prevBtn = $('#btn-hero-prev');
  if (nextBtn) nextBtn.onclick = () => setSlide(current + 1);
  if (prevBtn) prevBtn.onclick = () => setSlide(current - 1);
  dots.forEach((d, j) => d.onclick = () => setSlide(j));

  heroCarousel.stop = () => cancelAnimationFrame(rafId);
}

/* ==========================================================================
   SCROLL REVEAL OBSERVER
   ========================================================================== */
let scrollObserver;
function initScrollReveal(immediate = false) {
  const elements = [...document.querySelectorAll('.rv')];
  if (scrollObserver) scrollObserver.disconnect();

  if (immediate || !('IntersectionObserver' in window) || isReducedMotion()) {
    elements.forEach(el => el.classList.add('in'));
    return;
  }

  scrollObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        scrollObserver.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });

  elements.forEach(el => scrollObserver.observe(el));
}

/* ==========================================================================
   EVENT DELEGATION (Customer Actions)
   ========================================================================== */
document.addEventListener('click', e => {
  // Modal background dismissal
  if (e.target.id === 'modal') {
    return $('#modal').classList.remove('on');
  }

  const btn = e.target.closest('[data-action]');
  if (!btn) return;

  const action = btn.dataset.action;
  const id = btn.dataset.id;
  const product = id ? StorageService.getProductById(id) : null;

  // Cart operations
  if (action === 'cart-add') {
    const storeStatus = StorageService.getStoreStatus();
    if (!storeStatus.isOpen) {
      toast(storeStatus.bannerTitle ? `${storeStatus.bannerTitle}. Browsing only right now.` : 'Store is closed for online orders.');
      renderCustomerApp({ soft: true });
      return;
    }
    const res = StorageService.setCartQuantity(id, 1);
    if (res.success) {
      toast(`${product ? product.n : 'Item'} added to cart`);
      renderCustomerApp({ soft: true });
    } else {
      toast(res.message);
    }
  } else if (action === 'direct-order') {
    const storeStatus = StorageService.getStoreStatus();
    if (!storeStatus.isOpen) {
      toast(storeStatus.bannerTitle ? `${storeStatus.bannerTitle}. Browsing only right now.` : 'Store is closed for online orders.');
      renderCustomerApp({ soft: true });
      return;
    }
    const cart = StorageService.getCart();
    if (!cart[id] && product && StorageService.isProductAvailable(product)) {
      StorageService.setCartQuantity(id, 1);
    }
    navigateTo('#/cart');
  } else if (action === 'cart-inc') {
    const storeStatus = StorageService.getStoreStatus();
    if (!storeStatus.isOpen) {
      toast(storeStatus.bannerTitle ? `${storeStatus.bannerTitle}. Cannot add items while closed.` : 'Store is closed for online orders.');
      renderCustomerApp({ soft: true });
      return;
    }
    const currentQ = StorageService.getCart()[id] || 0;
    const res = StorageService.setCartQuantity(id, currentQ + 1);
    if (!res.success) toast(res.message);
    renderCustomerApp({ soft: true });
  } else if (action === 'cart-dec') {
    const currentQ = StorageService.getCart()[id] || 0;
    StorageService.setCartQuantity(id, currentQ - 1);
    renderCustomerApp({ soft: true });
  } else if (action === 'cart-remove') {
    StorageService.setCartQuantity(id, 0);
    toast(`${product ? product.n : 'Item'} removed from cart`);
    renderCustomerApp({ soft: true });
  }

  // Order workflow actions
  else if (action === 'copy-order-id') {
    const orderNum = String(id || '').trim();
    if (orderNum) {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(orderNum).then(() => {
          toast(`Copied Order #${orderNum}`);
        }).catch(() => toast(`Order #${orderNum}`));
      } else {
        toast(`Order #${orderNum}`);
      }
    }
  } else if (action === 'reorder-order') {
    if (!StorageService.getStoreStatus().isOpen) {
      toast('Store is currently closed for online orders.');
      return;
    }
    const pastOrder = StorageService.getOrderById(id);
    if (!pastOrder) return;
    const pastItems = StorageService.normalizeOrderItems(pastOrder.items);
    let addedCount = 0;
    let skippedNames = [];
    pastItems.forEach(it => {
      const prod = StorageService.getProductById(it.id);
      if (prod && StorageService.isProductAvailable(prod)) {
        const res = StorageService.addToCart(prod.id, it.q);
        if (res && res.success) addedCount += it.q;
        else skippedNames.push(it.n);
      } else {
        skippedNames.push(it.n);
      }
    });
    if (addedCount > 0) {
      toast(skippedNames.length
        ? `Added ${addedCount} item${addedCount === 1 ? '' : 's'} to cart (${skippedNames.join(', ')} sold out).`
        : `Added ${addedCount} item${addedCount === 1 ? '' : 's'} from Order #${pastOrder.id} to cart!`);
      navigateTo('#/cart');
    } else {
      toast('Items from this past order are currently sold out.');
    }
  } else if (action === 'proceed-checkout') {
    if (!StorageService.getStoreStatus().isOpen) {
      toast('Online ordering is closed right now.');
      renderCustomerApp({ soft: true });
      return;
    }
    navigateTo('#/checkout');
  }

  // Feedback star click
  else if (action === 'rate-star') {
    CustomerState.feedbackForm.rating = Number(btn.dataset.star) || 5;
    delete CustomerState.errors.rating;
    renderCustomerApp({ soft: true });
  }

  // Footer Share Store & Privacy/Pickup Policy modal
  else if (action === 'share-store') {
    const shareUrl = window.location.href.split('#')[0];
    if (navigator.share) {
      navigator.share({
        title: 'Country Lemons – Fresh Lemonades & Japanese Cakes',
        text: 'Order fresh lemonades & Japanese cake slices ahead via GCash and pick up on the way!',
        url: shareUrl
      }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).then(() => {
        toast('Store link copied! Share it with friends.');
      }).catch(() => toast(shareUrl));
    } else {
      toast(shareUrl);
    }
  } else if (action === 'open-policy-modal') {
    let modal = $('#modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      document.body.appendChild(modal);
    }
    modal.innerHTML = `
      <div class="card" style="max-width:520px;max-height:85vh;overflow-y:auto">
        <h2 style="color:var(--green-d);margin:0 0 10px">Privacy, Pickup &amp; Refund Policy</h2>
        <div class="mu sm" style="line-height:1.65;display:flex;flex-direction:column;gap:10px;text-align:left">
          <div>
            <b style="color:var(--ink)">1. Customer Data Privacy</b><br>
            Your full mobile number and uploaded GCash receipt screenshots are strictly restricted to the authenticated Store Owner for payment verification and pickup coordination. Order access is isolated per device using 256-bit cryptographic order tokens and is never visible to other customers.
          </div>
          <div>
            <b style="color:var(--ink)">2. GCash Verification &amp; Store Pickup</b><br>
            Kitchen preparation begins once the Store Owner verifies your 13-digit GCash reference number and receipt screenshot. Prepared orders are kept chilled at our pickup counter (${esc(STORE_CONFIG.shortAddress)}) until 5:00 PM PHT closing time.
          </div>
          <div>
            <b style="color:var(--ink)">3. Cancellations, Late Pickups &amp; Refunds</b><br>
            If you are running late, please contact <a href="tel:${esc(STORE_CONFIG.gcashNumber)}" style="color:var(--green-d);font-weight:700">${esc(STORE_CONFIG.gcashNumber)}</a> so we can reschedule your slot. Verified GCash orders cancelled before preparation are eligible for a full refund via GCash upon presenting your 13-digit Reference #. Perishable drinks and cakes already prepared (Ready for pickup) and left unclaimed at closing time are non-refundable.
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;margin-top:18px">
          <button type="button" class="btn" id="btn-close-policy">Got It</button>
        </div>
      </div>
    `;
    modal.classList.add('on');
    const closeBtn = $('#btn-close-policy');
    if (closeBtn) {
      closeBtn.focus();
      closeBtn.onclick = () => modal.classList.remove('on');
    }
    modal.onclick = ev => {
      if (ev.target === modal) modal.classList.remove('on');
    };
  }

  // Footer reset data
  else if (action === 'reset-data') {
    ask('Reset all store, cart, and order data back to factory defaults?', () => {
      StorageService.resetToDefaults();
      toast('Demo data reset successfully');
      navigateTo('#/');
    });
  }
});

// Input handling for customer forms & search
document.addEventListener('input', e => {
  const target = e.target;

  // Menu Search
  if (target.id === 'input-menu-search') {
    CustomerState.searchQuery = target.value;
    const pos = target.selectionStart;
    renderCustomerApp({ soft: true });
    const newSearch = $('#input-menu-search');
    if (newSearch) {
      newSearch.focus();
      try { newSearch.setSelectionRange(pos, pos); } catch (e) {}
    }
  }

  // Checkout inputs
  if (target.id === 'input-cust-name') {
    CustomerState.form.name = target.value;
    saveCustomerProfile(CustomerState.form.name, CustomerState.form.phone);
  } else if (target.id === 'input-cust-phone') {
    CustomerState.form.phone = target.value;
    saveCustomerProfile(CustomerState.form.name, CustomerState.form.phone);
  } else if (target.id === 'textarea-cust-note') {
    CustomerState.form.note = target.value;
  }

  // GCash Payment inputs
  if (target.id === 'input-gcash-ref') {
    CustomerState.pay.ref = target.value;
  }

  // Review inputs
  if (target.id === 'input-review-name') {
    CustomerState.feedbackForm.name = target.value;
  } else if (target.id === 'textarea-review-text') {
    CustomerState.feedbackForm.text = target.value;
  }
});

document.addEventListener('change', async e => {
  const target = e.target;

  // Menu Sorting & In-Stock toggle
  if (target.id === 'select-menu-sort') {
    CustomerState.sortBy = target.value;
    renderCustomerApp({ soft: true });
  } else if (target.id === 'check-instock') {
    CustomerState.inStockOnly = target.checked;
    renderCustomerApp({ soft: true });
  }

  // Checkout pickup slot
  if (target.id === 'select-cust-slot') {
    CustomerState.form.slot = target.value;
    if (CustomerState.errors.slot) {
      delete CustomerState.errors.slot;
      target.removeAttribute('aria-invalid');
      const errEl = $('#err-cust-slot');
      if (errEl) errEl.textContent = '';
    }
  }

  // Optional GCash receipt file upload with client compression
  if (target.id === 'file-gcash-proof' && target.files && target.files[0]) {
    const file = target.files[0];
    const validationErr = validateImageFile(file);
    if (validationErr) {
      toast(validationErr);
      return;
    }
    toast('Attaching receipt...');
    try {
      const dataUrl = await compressImage(file, 1200, 1800, 0.85);
      CustomerState.pay.proof = file.name;
      CustomerState.pay.proofName = file.name;
      CustomerState.pay.proofDataUrl = dataUrl;
      toast(`Receipt attached: ${file.name}`);
      renderCustomerApp({ soft: true });
    } catch (err) {
      console.warn('Receipt compression error:', err);
      toast('Could not process receipt image. Please try another file.');
    }
  }
});

// Specific Button Click Handlers
document.addEventListener('click', async e => {
  // Clear menu filters
  if (e.target.id === 'btn-clear-filters') {
    CustomerState.searchQuery = '';
    CustomerState.inStockOnly = false;
    CustomerState.sortBy = 'def';
    renderCustomerApp({ soft: true });
    return;
  }

  // Proceed from Checkout to GCash Payment
  if (e.target.id === 'btn-proceed-pay') {
    const storeStatus = StorageService.getStoreStatus();
    if (!storeStatus.isOpen) {
      toast(storeStatus.bannerTitle ? `${storeStatus.bannerTitle}. Payment is paused.` : 'Store is closed for online orders.');
      renderCustomerApp();
      return;
    }
    // Live synchronization with current input values
    const nameEl = $('#input-cust-name');
    const phoneEl = $('#input-cust-phone');
    const noteEl = $('#textarea-cust-note');
    const slotEl = $('#select-cust-slot');
    if (nameEl) CustomerState.form.name = nameEl.value;
    if (phoneEl) CustomerState.form.phone = phoneEl.value;
    if (noteEl) CustomerState.form.note = noteEl.value;
    if (slotEl && slotEl.value) CustomerState.form.slot = slotEl.value;

    CustomerState.errors = {};
    const nameErr = validateCustomerName(CustomerState.form.name);
    const phoneErr = validatePhoneNumber(CustomerState.form.phone);
    if (nameErr) CustomerState.errors.name = nameErr;
    if (phoneErr) CustomerState.errors.phone = phoneErr;

    // Revalidate pickup time slots on submit
    const freshSlots = getCustomerPickupSlots();

    if (!Array.isArray(freshSlots) || freshSlots.length === 0) {
      CustomerState.errors.slot = 'No pickup time slots are currently available. Please check back later.';
      renderCustomerApp();
      const btn = $('#btn-proceed-pay');
      if (btn) btn.disabled = true;
      toast('No pickup time slots are available right now.');
      return;
    }

    const chosenSlot = CustomerState.form.slot;
    const slotStillValid = freshSlots.some(s => String(s.value) === String(chosenSlot));

    if (!slotStillValid) {
      CustomerState.form.slot = freshSlots[0].value;
      CustomerState.errors.slot = 'That pickup time is no longer available. Please choose a new time.';
      renderCustomerApp();
      const updatedSelect = $('#select-cust-slot');
      if (updatedSelect) {
        updatedSelect.scrollIntoView({ behavior: 'smooth', block: 'center' });
        updatedSelect.focus();
      }
      toast('That pickup time is no longer available. Please choose a new time.');
      return;
    }

    if (Object.keys(CustomerState.errors).length) {
      renderCustomerApp();
      toast('Please complete the highlighted pickup fields.');
      return;
    }
    navigateTo('#/pay');
    return;
  }

  // Copy Store GCash Number on Payment Screen
  const copyGcashBtn = e.target.closest('[data-action="copy-store-gcash"]');
  if (copyGcashBtn) {
    const num = copyGcashBtn.dataset.number || STORE_CONFIG.gcashNumber;
    if (navigator.clipboard && num) {
      navigator.clipboard.writeText(num).then(() => {
        toast(`Copied GCash number: ${num}`);
      }).catch(() => {
        toast(`GCash number: ${num}`);
      });
    } else {
      toast(`GCash number: ${num}`);
    }
    return;
  }

  // Remove attached receipt screenshot
  if (e.target.closest('[data-action="remove-proof"]')) {
    CustomerState.pay.proof = '';
    CustomerState.pay.proofName = '';
    CustomerState.pay.proofDataUrl = '';
    toast('Receipt removed');
    renderCustomerApp();
    return;
  }

  // Submit Final Order
  if (e.target.id === 'btn-submit-order') {
    const storeStatus = StorageService.getStoreStatus();
    if (!storeStatus.isOpen) {
      toast(storeStatus.bannerTitle ? `${storeStatus.bannerTitle}. Ordering is paused.` : 'Store is closed for online orders.');
      renderCustomerApp();
      return;
    }
    CustomerState.errors = {};
    const cleanRef = String(CustomerState.pay.ref || '').replace(/\s+/g, '').trim();
    const refErr = validateGcashReference(cleanRef);
    if (refErr) {
      CustomerState.errors.ref = refErr;
    } else {
      const dupMine = StorageService.getMyOrders().find(o => String(o.ref || '').trim() === cleanRef);
      if (dupMine) {
        CustomerState.errors.ref = `This GCash reference number was already used on Order #${dupMine.id}. Please enter the reference number from your new payment receipt.`;
      }
    }
    if (!CustomerState.pay.proofDataUrl && !CustomerState.pay.proof) {
      CustomerState.errors.proof = 'Please upload a screenshot of your GCash payment receipt so the store can verify your payment.';
    }

    if (Object.keys(CustomerState.errors).length) {
      renderCustomerApp();
      toast(CustomerState.errors.ref || CustomerState.errors.proof || 'Please complete your GCash payment details.');
      return;
    }

    const slots = getCustomerPickupSlots();
    const selectedSlot = (Array.isArray(slots) && slots.length)
      ? (slots.find(s => String(s.value) === String(CustomerState.form.slot)) || slots[0])
      : null;
    const timeFormatted = selectedSlot ? selectedSlot.label : '10:00 AM';

    const submitBtn = e.target;
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting order...';

    try {
      const res = await StorageService.createOrder({
        name: CustomerState.form.name,
        phone: CustomerState.form.phone,
        time: timeFormatted,
        ref: CustomerState.pay.ref,
        proof: CustomerState.pay.proofDataUrl || CustomerState.pay.proof || '',
        note: CustomerState.form.note
      });

      if (res && res.success && res.order) {
        CustomerState.freshOrderId = res.order.id;
        CustomerState.pay = { ref: '', proof: '', proofName: '', proofDataUrl: '' };
        toast(`Order #${res.order.id} placed successfully!`);
        navigateTo('#/order/' + res.order.id);
      } else {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
        if (res && (res.code === 'DUPLICATE_GCASH_REF' || res.code === 'INVALID_GCASH_REF')) {
          CustomerState.errors.ref = res.error;
          renderCustomerApp();
        } else if (res && res.code === 'MISSING_GCASH_PROOF') {
          CustomerState.errors.proof = res.error;
          renderCustomerApp();
        } else if (res && res.code === 'STORE_CLOSED') {
          renderCustomerApp();
        }
        toast((res && res.error) || 'Failed to place order.');
      }
    } catch (err) {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
      toast('Unable to connect to Country Lemons server. Please check your connection.');
    }
    return;
  }

  // Track Order by Order # + Last 4 Digits of Mobile #
  if (e.target.id === 'btn-track-order') {
    const trackInput = $('#input-track-order-id');
    const last4Input = $('#input-track-phone-last4');
    const rawId = trackInput ? trackInput.value.replace(/[^0-9]/g, '').trim() : '';
    const rawLast4 = last4Input ? last4Input.value.replace(/[^0-9]/g, '').trim() : '';
    CustomerState.trackOrderId = rawId;
    CustomerState.trackPhoneLast4 = rawLast4;
    CustomerState.errors = {};
    if (!rawId) {
      CustomerState.errors.trackOrder = 'Please enter your 6-digit Order # (for example, 482915).';
      renderCustomerApp();
      return;
    }
    if (rawLast4.length !== 4) {
      CustomerState.errors.trackOrder = 'Please enter the last 4 digits of the mobile number used on the order.';
      renderCustomerApp();
      return;
    }
    const trackBtn = e.target;
    const origTrackText = trackBtn.textContent;
    trackBtn.disabled = true;
    trackBtn.textContent = 'Checking...';
    try {
      const lookupRes = await StorageService.lookupOrder(rawId, rawLast4);
      if (!lookupRes || !lookupRes.success || !lookupRes.order) {
        trackBtn.disabled = false;
        trackBtn.textContent = origTrackText;
        CustomerState.errors.trackOrder = (lookupRes && lookupRes.error) || 'Order # and the last 4 digits of your mobile number did not match.';
        renderCustomerApp();
        return;
      }
      CustomerState.trackOrderId = '';
      CustomerState.trackPhoneLast4 = '';
      toast(`Unlocked Order #${lookupRes.order.id}`);
      navigateTo('#/order/' + lookupRes.order.id);
    } catch (err) {
      trackBtn.disabled = false;
      trackBtn.textContent = origTrackText;
      CustomerState.errors.trackOrder = 'Unable to verify order right now. Please try again.';
      renderCustomerApp();
    }
    return;
  }

  // Submit Review
  if (e.target.id === 'btn-submit-review') {
    const orderIdEl = $('#input-review-order-id');
    const last4El = $('#input-review-phone-last4');
    const nameEl = $('#input-review-name');
    const textEl = $('#textarea-review-text');
    if (orderIdEl) {
      const cleanedId = orderIdEl.value.replace(/[^0-9]/g, '').trim();
      CustomerState.feedbackForm.orderId = cleanedId ? Number(cleanedId) : null;
    }
    if (last4El) {
      CustomerState.feedbackForm.phoneLast4 = last4El.value.replace(/[^0-9]/g, '').trim();
    }
    if (nameEl) CustomerState.feedbackForm.name = nameEl.value;
    if (textEl) CustomerState.feedbackForm.text = textEl.value;

    CustomerState.errors = {};
    const orderIdToRate = CustomerState.feedbackForm.orderId;
    const phoneLast4 = CustomerState.feedbackForm.phoneLast4 || (orderIdToRate ? StorageService.getMyOrderPhoneLast4(orderIdToRate) : '');

    if (!orderIdToRate) {
      CustomerState.errors.reviewOrderId = 'Please enter your completed 6-digit Order #.';
    } else if (!phoneLast4 || phoneLast4.length !== 4) {
      CustomerState.errors.reviewOrderId = 'Please enter the last 4 digits of your mobile number to verify your order.';
    }

    const text = (CustomerState.feedbackForm.text || '').trim();
    if (!CustomerState.feedbackForm.rating) {
      CustomerState.errors.rating = 'Please tap a star rating (1 to 5).';
    }
    if (text.length < 5) {
      CustomerState.errors.reviewText = 'Please write at least 5 characters.';
    }

    if (Object.keys(CustomerState.errors).length) {
      renderCustomerApp();
      toast(CustomerState.errors.reviewOrderId || 'Please complete all required review fields.');
      return;
    }

    const reviewBtn = e.target;
    const origRevText = reviewBtn.textContent;
    reviewBtn.disabled = true;
    reviewBtn.textContent = 'Submitting...';

    const res = await StorageService.addFeedback({
      name: CustomerState.feedbackForm.name,
      rating: CustomerState.feedbackForm.rating,
      text: text,
      phoneLast4: phoneLast4
    }, orderIdToRate);

    if (!res || !res.success) {
      reviewBtn.disabled = false;
      reviewBtn.textContent = origRevText;
      CustomerState.errors.reviewOrderId = (res && res.error) || 'Unable to submit review.';
      renderCustomerApp();
      toast(CustomerState.errors.reviewOrderId);
      return;
    }

    CustomerState.feedbackForm = { name: '', text: '', rating: 0, orderId: null, phoneLast4: '' };
    toast('Thank you for your verified review!');

    if (orderIdToRate && StorageService.isMyOrder(orderIdToRate)) {
      navigateTo('#/order/' + orderIdToRate);
    } else {
      renderCustomerApp();
    }
    return;
  }
});

// Live Customer Order Status Alert + Gentle Chime (SSE real-time updates)
window.addEventListener('lemonotw:customer-order-status', e => {
  const detail = e.detail;
  if (!detail || !detail.order) return;
  const ord = detail.order;
  const st = Number(detail.newStatus);

  if (st === 2) {
    if (typeof SoundService !== 'undefined' && SoundService.isEnabled()) {
      SoundService.playChime();
    }
    toast(`Order #${ord.id} is READY FOR PICKUP at Country Lemons counter! Tap to view`, {
      isOrderAlert: true,
      duration: 9000,
      onClick: () => navigateTo('#/order/' + ord.id)
    });
  } else if (st === 1) {
    toast(`Order #${ord.id} payment verified! Kitchen is now preparing your treats.`, {
      duration: 6000,
      onClick: () => navigateTo('#/order/' + ord.id)
    });
  } else if (st === 3) {
    toast(`Order #${ord.id} picked up! Enjoy your fresh treats — feel free to leave a review.`, {
      duration: 6000,
      onClick: () => navigateTo('#/order/' + ord.id)
    });
  } else if (st === 4) {
    toast(`Order #${ord.id} was cancelled. Tap to view details.`, {
      duration: 8000,
      onClick: () => navigateTo('#/order/' + ord.id)
    });
  }
});

/* ==========================================================================
   ROULETTE CANVAS INTRO ANIMATION LOADER
   Preserved full interactive time-scale canvas animation.
   ========================================================================== */
function runCustomerIntroLoader() {
  const loader = $('#ld');
  const root = document.documentElement;
  const app = $('#app');

  if (!loader) {
    root.classList.add('ready');
    root.classList.remove('lock');
    return;
  }

  let isDone = false;
  let rafId = 0;
  const timerIds = [];
  const addTimer = (fn, ms) => timerIds.push(setTimeout(fn, ms));

  const titleElem = $('#ldt');
  if (titleElem) {
    const word1 = 'Country';
    const word2 = 'Lemons';
    titleElem.innerHTML = `
      <span class="ld-word">${[...word1].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</span>
      <span class="ld-word">${[...word2].map((c, i) => `<span class="g" style="--i:${word1.length + i}">${c}</span>`).join('')}</span>
    `;
  }

  if (app) app.inert = true;

  function finishLoader(quick = false) {
    if (isDone) return;
    isDone = true;
    cancelAnimationFrame(rafId);
    timerIds.forEach(clearTimeout);
    root.classList.add('ready');
    loader.classList.add('t', 's', 'out');
    setTimeout(() => {
      loader.remove();
      if (app) app.inert = false;
      root.classList.remove('lock');
    }, isReducedMotion() ? 0 : (quick ? 600 : 1000));
  }

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') finishLoader(true);
  });
  const skipBtn = $('#ld-skip');
  if (skipBtn) skipBtn.addEventListener('click', () => finishLoader(true));
  let seenIntro = false;
  try {
    seenIntro = sessionStorage.getItem('lemonotw_intro_seen') === '1';
    sessionStorage.setItem('lemonotw_intro_seen', '1');
  } catch (e) {}
  if (seenIntro) { finishLoader(true); return; }
  addTimer(() => finishLoader(), 7000);

  const canvas = $('#ldc');
  let ctx;
  try { ctx = canvas ? canvas.getContext('2d') : null; } catch (e) {}
  if (!ctx) return finishLoader(true);

  const compStyle = getComputedStyle(root);
  const getCol = name => compStyle.getPropertyValue(name).trim() || '#000';
  const INK = getCol('--ink');
  const GRN = getCol('--green');
  const LEM = getCol('--lemon');
  const FONT = getComputedStyle(document.body).fontFamily;
  const TOTAL_SLOTS = 73;
  let canvasW = 0, canvasH = 0;

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasW = rect.width;
    canvasH = rect.height;
    canvas.width = Math.round(canvasW * dpr);
    canvas.height = Math.round(canvasH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  const drawRoundedRect = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  function getSlotLabel(k) {
    const m = 60 + (k - 1) * 10;
    const h = Math.floor(m / 60) % 12 || 12;
    const mi = m % 60;
    return { text: `${h}:${mi < 10 ? '0' : ''}${mi}`, major: mi === 0 || mi === 50 };
  }

  function paintRoulette(cycle, speed, settled) {
    const isHorizontal = canvasW <= 900;
    const spacing = isHorizontal ? 40 : 26;
    const cycleLength = TOTAL_SLOTS * spacing;
    const pos = cycle * cycleLength;
    const center = isHorizontal ? canvasW / 2 : canvasH / 2;
    const at = isHorizontal ? canvasH - 92 : 72;
    const span = isHorizontal ? canvasW : canvasH;
    const padding = 90;

    ctx.clearRect(0, 0, canvasW, canvasH);

    const grad = ctx.createLinearGradient(isHorizontal ? center - 30 : 0, isHorizontal ? 0 : center - 20, isHorizontal ? center + 30 : 0, isHorizontal ? 0 : center + 20);
    grad.addColorStop(0, 'rgba(255,212,59,0)');
    grad.addColorStop(0.5, 'rgba(255,212,59,.38)');
    grad.addColorStop(1, 'rgba(255,212,59,0)');
    ctx.fillStyle = grad;
    if (isHorizontal) ctx.fillRect(center - 30, canvasH - 210, 60, 230);
    else ctx.fillRect(0, center - 20, at + 200, 40);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (isHorizontal) { ctx.moveTo(0, at); ctx.lineTo(canvasW, at); }
    else { ctx.moveTo(at, 0); ctx.lineTo(at, canvasH); }
    ctx.stroke();

    const i0 = Math.floor((-padding - center - pos) / spacing);
    const i1 = Math.ceil((span + padding - center - pos) / spacing);
    const labelAlpha = 1 - Math.min(0.6, speed / 9000);
    let specialSlot = null;

    for (let i = i0; i <= i1; i++) {
      const k = ((i % TOTAL_SLOTS) + TOTAL_SLOTS) % TOTAL_SLOTS;
      const a = center + i * spacing + pos;
      const d = a - center;
      const mag = 1 + 0.45 * Math.exp(-(d * d) / (2 * 120 * 120));

      if (k === 0) { specialSlot = { a, mag }; continue; }

      const l = getSlotLabel(k);
      const len = (l.major ? 34 : 18) * mag;
      ctx.strokeStyle = INK;
      ctx.globalAlpha = l.major ? 0.9 : 0.45;
      ctx.lineWidth = l.major ? 2.4 : 1.6;
      ctx.beginPath();
      if (isHorizontal) { ctx.moveTo(a, at); ctx.lineTo(a, at - len); }
      else { ctx.moveTo(at, a); ctx.lineTo(at + len, a); }
      ctx.stroke();

      if (l.major) {
        ctx.globalAlpha = labelAlpha * (0.55 + 0.45 * (mag - 1) / 0.45);
        ctx.fillStyle = INK;
        ctx.font = `600 ${(13 * mag).toFixed(1)}px ${FONT}`;
        ctx.textBaseline = 'middle';
        if (isHorizontal) {
          ctx.textAlign = 'center';
          ctx.fillText(l.text, a, at - len - 12 * mag);
        } else {
          ctx.textAlign = 'left';
          ctx.fillText(l.text, at + len + 12, a);
        }
      }
    }

    ctx.globalAlpha = 1;
    if (specialSlot) {
      const { a, mag } = specialSlot;
      const len = 56 * Math.min(mag, 1.25);
      ctx.strokeStyle = GRN;
      ctx.lineWidth = 4;
      ctx.beginPath();
      if (isHorizontal) { ctx.moveTo(a, at); ctx.lineTo(a, at - len); }
      else { ctx.moveTo(at, a); ctx.lineTo(at + len, a); }
      ctx.stroke();

      const badgeText = 'Country Lemons';
      const fontSize = 16 * Math.min(mag, 1.2);
      ctx.font = `800 ${fontSize.toFixed(1)}px ${FONT}`;
      const textWidth = ctx.measureText(badgeText).width;
      const badgeW = textWidth + 28;
      const badgeH = fontSize + 16;
      const px = isHorizontal ? a - badgeW / 2 : at + len + 4;
      const py = isHorizontal ? at - len - badgeH - 2 : a - badgeH / 2;

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.3)';
      ctx.shadowBlur = settled ? 20 : 10;
      ctx.shadowOffsetY = 3;
      drawRoundedRect(px, py, badgeW, badgeH, badgeH / 2);
      ctx.fillStyle = INK;
      ctx.fill();
      ctx.restore();

      if (settled) {
        drawRoundedRect(px - 3, py - 3, badgeW + 6, badgeH + 6, (badgeH + 6) / 2);
        ctx.strokeStyle = LEM;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, px + badgeW / 2, py + badgeH / 2 + 1);
    }

    // Pointer indicator
    ctx.fillStyle = LEM;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (isHorizontal) {
      ctx.moveTo(center - 12, at + 30);
      ctx.lineTo(center + 12, at + 30);
      ctx.lineTo(center, at + 8);
    } else {
      ctx.moveTo(at - 30, center - 12);
      ctx.lineTo(at - 30, center + 12);
      ctx.lineTo(at - 8, center);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const T_DURATION = 1900, CYCLE_0 = 0.21, CYCLE_F = 2, POWER = 3.2;
  let startTime = null;
  let textShown = false;
  let subShown = false;

  function endRoulette() {
    paintRoulette(CYCLE_F, 0, true);
    loader.classList.add('t', 's');
    addTimer(() => finishLoader(), 750);
  }

  function frameStep(timestamp) {
    if (isDone) return;
    if (startTime === null) startTime = timestamp;
    const progress = Math.min(1, (timestamp - startTime) / T_DURATION);
    const ease = 1 - Math.pow(1 - progress, POWER);
    const cycle = CYCLE_0 + (CYCLE_F - CYCLE_0) * ease;
    const speed = (CYCLE_F - CYCLE_0) * POWER * Math.pow(1 - progress, POWER - 1) / T_DURATION * 1000 * (canvasW <= 900 ? 73 * 40 : 73 * 26);

    if (progress >= 1) return endRoulette();

    paintRoulette(cycle, speed, false);
    if (!textShown && progress > 0.5) { textShown = true; loader.classList.add('t'); }
    if (!subShown && progress > 0.9) { subShown = true; loader.classList.add('s'); }
    rafId = requestAnimationFrame(frameStep);
  }

  function startRoulette() {
    if (isDone) return;
    resizeCanvas();
    window.addEventListener('resize', () => {
      if (!isDone) {
        resizeCanvas();
        if (isReducedMotion()) paintRoulette(CYCLE_F, 0, true);
      }
    });

    if (isReducedMotion()) {
      paintRoulette(CYCLE_F, 0, true);
      loader.classList.add('t', 's');
      addTimer(() => finishLoader(), 1000);
      return;
    }

    paintRoulette(CYCLE_0, 0, false);
    rafId = requestAnimationFrame(frameStep);
  }

  const fontReady = document.fonts && document.fonts.load ? Promise.race([
    document.fonts.load('800 20px "Bricolage Grotesque"'),
    new Promise(r => setTimeout(r, 700))
  ]) : Promise.resolve();

  fontReady.catch(() => {}).then(startRoulette);
}

/* ==========================================================================
   INITIALIZATION & BOOTSTRAP
   ========================================================================== */
function initCustomerApp() {
  // Set Logo Image
  const logoElem = $('#logo-img');
  if (logoElem) logoElem.src = APP_LOGO_SVG;

  // Set Favicon
  const favicon = document.createElement('link');
  favicon.rel = 'icon';
  favicon.href = APP_LOGO_SVG;
  document.head.appendChild(favicon);

  // Set Year in footer
  const yr = $('#yr');
  if (yr) yr.textContent = new Date().getFullYear();

  // Scroll listener for sticky header styling
  window.addEventListener('scroll', () => {
    const hd = $('#hd');
    if (hd) hd.classList.toggle('sc', window.scrollY > 16);
  }, { passive: true });

  // Listen to hash changes for routing
  window.addEventListener('hashchange', () => {
    syncCustomerRoute();
    window.scrollTo(0, 0);
  });

  // Initial render & run intro loader
  syncCustomerRoute();
  runCustomerIntroLoader();

  // Lightweight check every 15s for Manila 10:00 AM / 5:00 PM schedule transitions
  setInterval(() => {
    const currentOpen = StorageService.getStoreStatus().isOpen;
    if (lastObservedStoreOpenState !== null && currentOpen !== lastObservedStoreOpenState) {
      lastObservedStoreOpenState = currentOpen;
      renderCustomerApp({ soft: true });
      toast(currentOpen
        ? 'Country Lemons is now open for online ordering!'
        : 'Store just closed for online ordering (10:00 AM – 5:00 PM PHT).');
    }
  }, 15000);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCustomerApp);
} else {
  initCustomerApp();
}


/* Hide demo-only controls when DEMO_MODE is off (production) */
(function hideDemoOnlyControls() {
  if (typeof DEMO_MODE !== 'undefined' && DEMO_MODE) return;
  document.querySelectorAll('[data-action="reset-data"]').forEach(el => el.remove());
})();
