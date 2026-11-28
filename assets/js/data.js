/**
 * LemonOTW — Initial Seed Data & Constants (data.js)
 * Temporary demo data structures, initial product catalog, promotions, order statuses,
 * sales records, and store configurations.
 */

// Pure Frontend Demo Mode Toggle (enables Simulate Order, Simulate Review & Reset Demo Data)
const DEMO_MODE = true;

// Official Brand Logo (Country Lemons Logo)
const APP_LOGO_SVG = 'assets/img/logo.jpg';

// Store Operating Hours & Pickup Slot Constants
const STORE_OPEN_HOUR = 10;          // 10:00 AM
const STORE_CLOSE_HOUR = 17;         // 5:00 PM (17:00)
const PICKUP_LEAD_MINUTES = 15;      // 15 mins preparation buffer
const SLOT_INTERVAL_MINUTES = 15;    // 15 mins slot interval
const MAX_PICKUP_SLOTS = 28;         // Maximum pickup slots generated

// Store Configurations
// NOTE: gcashNumber and gcashAccountName are temporary demo credentials for school presentation
const STORE_CONFIG = {
  name: 'Country Lemons',
  tagline: 'Freshly Squeezed Lemonade · Order Ahead',
  hours: 'Mon–Sat · 10:00 AM – 5:00 PM (Closed Sundays)',
  pickupLocation: 'Esperanza St., Hilltop Mansion Heights, Brgy. Greater Lagro, Quezon City',
  shortAddress: 'Esperanza St., Greater Lagro, Quezon City',
  mapUrl: 'https://maps.app.goo.gl/WMbdB8qgruioJdkZ7',
  directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=14.735006,121.069852',
  gcashNumber: '09937781038',
  gcashAccountName: 'Jose Maria Bilazon'
};

// Category Mappings
const CATEGORY_LABELS = {
  All: 'All Products',
  Lemonade: 'Lemonades',
  Cake: 'Japanese Cakes'
};

const CATEGORY_SINGULAR = {
  Lemonade: 'Lemonade',
  Cake: 'Japanese Cake'
};

// Order Status Mappings
const ORDER_STATUS_LABELS = [
  'Pending',
  'Preparing',
  'Ready for pickup',
  'Picked up',
  'Cancelled'
];

const ORDER_NEXT_ACTIONS = [
  'Start preparing',
  'Mark ready',
  'Mark picked up'
];

const ORDER_STATUS_MESSAGES = [
  'Order received. Waiting for the store kitchen to confirm.',
  'We are currently preparing your items fresh.',
  'Your order is ready! Pick it up at the LemonOTW counter.',
  'Order picked up. Thank you for visiting LemonOTW!',
  'This order was cancelled.'
];

// Product Descriptions Map
const PRODUCT_DESCRIPTIONS = {
  1: 'Freshly squeezed lemons, pure cane sugar, lightly sweet and crisp.',
  2: 'Sun-ripened lemon juice balanced with golden wild honey.',
  3: 'Classic lemonade infused with real strawberry puree and fruit chunks.',
  4: 'Fluffy Japanese chiffon sponge with vibrant lemon zest glaze.',
  5: 'Silky baked cheesecake layer topped with simmered wild blueberries.',
  6: 'Rich dark chocolate cake with moist Japanese crumb and ganache.'
};

// Initial Products Factory (Promotions are decoupled and stored in INITIAL_PROMOTIONS)
function createInitialProduct(id, n, cat, price, stock, min, sold, image = null) {
  return {
    id,
    n,
    cat,
    price,
    stock,
    min: min || 10,
    sold: sold || 0,
    avail: true,
    desc: PRODUCT_DESCRIPTIONS[id] || '',
    image: image || null
  };
}

// Initial Seed Products Catalog (No stored per-product promo property)
const INITIAL_PRODUCTS = [
  createInitialProduct(1, 'Classic Lemonade', 'Lemonade', 49, 40, 15, 312, 'assets/img/products/classic-lemonade.jpg'),
  createInitialProduct(2, 'Honey Lemonade', 'Lemonade', 59, 22, 15, 208, 'assets/img/products/honey-lemonade.jpg'),
  createInitialProduct(3, 'Strawberry Lemonade', 'Lemonade', 65, 12, 15, 176, 'assets/img/products/strawberry-lemonade.jpg'),
  createInitialProduct(4, 'Lemon Cake Slice', 'Cake', 89, 9, 10, 141, 'assets/img/products/lemon-cake.jpg'),
  createInitialProduct(5, 'Blueberry Cheesecake', 'Cake', 110, 18, 8, 97, 'assets/img/products/blueberry-cheesecake.jpg'),
  createInitialProduct(6, 'Chocolate Cake Slice', 'Cake', 95, 0, 8, 64, 'assets/img/products/chocolate-cake.jpg')
];

// Initial Seed Promotions (Promotions-first architecture matching the design mockups)
const INITIAL_PROMOTIONS = [
  {
    id: 1,
    title: 'Summer Lemon Sale',
    desc: 'Cool down with 20% off all lemonades.',
    image: null,
    imageProductId: null,
    type: 'pct',
    value: 20,
    productIds: [1, 2, 3],
    start: '2026-10-15',
    end: '2026-10-31',
    active: true,
    published: true,
    createdAt: 1760486400000
  },
  {
    id: 2,
    title: 'Cake Combo Deal',
    desc: '₱15 off select Japanese cake slices.',
    image: null,
    imageProductId: null,
    type: 'off',
    value: 15,
    productIds: [4, 5],
    start: '2026-11-01',
    end: '',
    active: true,
    published: true,
    createdAt: 1760486400000
  },
  {
    id: 3,
    title: 'Strawberry Special',
    desc: 'Fixed price ₱55 for our famous strawberry lemonade.',
    image: null,
    imageProductId: null,
    type: 'fix',
    value: 55,
    productIds: [3],
    start: '',
    end: '',
    active: false,
    published: false,
    createdAt: 1760486400000
  }
];

function buildSampleGcashReceiptDataUrl(amt, ref, timeLabel) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="520" viewBox="0 0 420 520" fill="none">
    <rect width="420" height="520" rx="20" fill="#0057E7"/>
    <rect x="20" y="62" width="380" height="436" rx="16" fill="#FFFFFF"/>
    <circle cx="210" cy="62" r="26" fill="#0057E7" stroke="#FFFFFF" stroke-width="4"/>
    <path d="M199 62l7 7 15-15" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="210" y="34" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="15" font-weight="bold">GCash Express Send</text>
    <text x="210" y="114" text-anchor="middle" fill="#0F172A" font-family="Arial, sans-serif" font-size="18" font-weight="bold">Successfully Sent</text>
    <text x="210" y="138" text-anchor="middle" fill="#475569" font-family="Arial, sans-serif" font-size="13">COUNTRY LEMONS · 0993 778 1038</text>
    <rect x="44" y="158" width="332" height="74" rx="12" fill="#F1F5F9"/>
    <text x="210" y="184" text-anchor="middle" fill="#64748B" font-family="Arial, sans-serif" font-size="11" font-weight="bold">TOTAL AMOUNT SENT</text>
    <text x="210" y="216" text-anchor="middle" fill="#0057E7" font-family="Arial, sans-serif" font-size="26" font-weight="bold">PHP ${Number(amt || 0).toFixed(2)}</text>
    <line x1="44" y1="258" x2="376" y2="258" stroke="#E2E8F0" stroke-width="1.5" stroke-dasharray="5 5"/>
    <text x="48" y="294" fill="#64748B" font-family="Arial, sans-serif" font-size="13">Amount</text>
    <text x="372" y="294" text-anchor="end" fill="#0F172A" font-family="Arial, sans-serif" font-size="13" font-weight="bold">PHP ${Number(amt || 0).toFixed(2)}</text>
    <text x="48" y="330" fill="#64748B" font-family="Arial, sans-serif" font-size="13">Payment Method</text>
    <text x="372" y="330" text-anchor="end" fill="#0F172A" font-family="Arial, sans-serif" font-size="13" font-weight="bold">GCash Wallet</text>
    <text x="48" y="366" fill="#64748B" font-family="Arial, sans-serif" font-size="13">Ref. No.</text>
    <text x="372" y="366" text-anchor="end" fill="#0F172A" font-family="Courier New, monospace" font-size="14" font-weight="bold">${ref}</text>
    <text x="48" y="402" fill="#64748B" font-family="Arial, sans-serif" font-size="13">Pickup Slot</text>
    <text x="372" y="402" text-anchor="end" fill="#0F172A" font-family="Arial, sans-serif" font-size="13" font-weight="bold">Today · ${timeLabel}</text>
    <rect x="44" y="430" width="332" height="44" rx="10" fill="#EFF6FF"/>
    <text x="210" y="457" text-anchor="middle" fill="#1D4ED8" font-family="Arial, sans-serif" font-size="12" font-weight="bold">GCash Digital Payment Receipt</text>
  </svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

// Initial Seed Orders (Items freeze the historical unit price [productId, qty, unitPricePaid] snapshot)
const INITIAL_ORDERS = [
  {
    id: 104294,
    who: 'Ana R.',
    name: 'Ana R.',
    phone: '09171234501',
    items: [[1, 2, 49], [4, 1, 89]],
    time: '3:30 PM',
    pay: 'GCash',
    st: 0,
    amt: 187,
    ref: '9012837465011',
    proof: buildSampleGcashReceiptDataUrl(187, '9012837465011', '3:30 PM'),
    note: 'Less ice on lemonade please'
  },
  {
    id: 104338,
    who: 'Marco D.',
    name: 'Marco D.',
    phone: '09181234502',
    items: [[3, 1, 55]],
    time: '3:45 PM',
    pay: 'GCash',
    st: 1,
    amt: 55,
    ref: '9012837465022',
    proof: buildSampleGcashReceiptDataUrl(55, '9012837465022', '3:45 PM'),
    note: ''
  },
  {
    id: 104391,
    who: 'Liza P.',
    name: 'Liza P.',
    phone: '09191234503',
    items: [[2, 3, 59], [5, 1, 94]],
    time: '4:00 PM',
    pay: 'GCash',
    st: 0,
    amt: 271,
    ref: '9012837465033',
    proof: buildSampleGcashReceiptDataUrl(271, '9012837465033', '4:00 PM'),
    note: 'Extra napkin please'
  },
  {
    id: 104219,
    who: 'Jun C.',
    name: 'Jun C.',
    phone: '09201234504',
    items: [[1, 1, 49]],
    time: '3:00 PM',
    pay: 'GCash',
    st: 2,
    amt: 49,
    ref: '9012837465044',
    proof: buildSampleGcashReceiptDataUrl(49, '9012837465044', '3:00 PM'),
    note: ''
  },
  {
    id: 104157,
    who: 'Bea S.',
    name: 'Bea S.',
    phone: '09211234505',
    items: [[4, 2, 89]],
    time: '2:30 PM',
    pay: 'GCash',
    st: 3,
    amt: 178,
    ref: '9012837465055',
    proof: buildSampleGcashReceiptDataUrl(178, '9012837465055', '2:30 PM'),
    note: 'Packed separately'
  }
];

// Initial Seed Feedback / Reviews
const INITIAL_FEEDBACK = [
  { who: 'Ana R.', r: 5, t: 'Pick up on the way was so convenient. Lemonade was delightfully fresh!' },
  { who: 'Jun C.', r: 4, t: 'Order was ready on time. Cake crumb was soft and zesty.' },
  { who: 'Bea S.', r: 5, t: 'GCash payment worked smoothly. Staff were polite and prompt.' },
  { who: 'Kath L.', r: 3, t: 'Strawberry lemonade was sold out when I arrived, but Honey was great.' }
];

// Initial Seed Sales Statistics
const INITIAL_SALES = {
  Daily: [
    ['Tue', 1850],
    ['Wed', 2400],
    ['Thu', 2250],
    ['Fri', 3100],
    ['Sat', 3800],
    ['Sun', 3300],
    ['Today', 2250]
  ],
  Weekly: [
    ['Wk 1', 16200],
    ['Wk 2', 17850],
    ['Wk 3', 15900],
    ['This wk', 19400]
  ],
  Monthly: [
    ['May', 61000],
    ['Jun', 68500],
    ['Jul', 72300],
    ['Aug', 70100],
    ['Sep', 76800],
    ['Oct', 34000]
  ],
  Yearly: [
    ['2023', 512000],
    ['2024', 688000],
    ['2025', 801000],
    ['2026', 611000]
  ]
};

// Initial Activity Logs
const INITIAL_LOG = [
  { t: '3:00 PM', m: 'Order #104219 marked Ready' },
  { t: '2:30 PM', m: 'Order #104157 marked Picked up' },
  { t: '1:15 PM', m: 'Classic Lemonade restocked +40' }
];
