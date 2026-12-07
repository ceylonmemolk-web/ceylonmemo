// Plan styling & rules (Mini = Brown, Gold = Golden, Diamond = Diamond/Ice-Cyan)
const SELLER_PLAN_CONFIG = {
  "Mini Shop": {
    maxItems: 3,
    commission: "10%",
    commissionRate: 0.10,
    approval: "3 working days",
    monthlyLkr: "LKR 999",
    yearlyLkr: "LKR 10,789 (10% Off)",
    themeName: "Mini Brown Theme",
    pageBg: "#fdf8f6",
    headerBg: "#451a03",
    headerText: "#fffbeb",
    brandPrimary: "#fde68a",
    brandAccent: "#f59e0b",
    bannerGrad: "linear-gradient(135deg, #451a03 0%, #78350f 60%, #92400e 100%)",
    bannerText: "#ffffff",
    cardBorder: "#d97706",
    accentBg: "#78350f",
    accentText: "#ffffff",
    pillBg: "#fef3c7",
    pillText: "#78350f"
  },
  "Gold Shop": {
    maxItems: 10,
    commission: "12%",
    commissionRate: 0.12,
    approval: "1 working day",
    monthlyLkr: "LKR 2,999",
    yearlyLkr: "LKR 28,790 (20% Off)",
    themeName: "Golden Theme",
    pageBg: "#fffbeb",
    headerBg: "#713f12",
    headerText: "#fef9c3",
    brandPrimary: "#fef08a",
    brandAccent: "#fb923c",
    bannerGrad: "linear-gradient(135deg, #a16207 0%, #ca8a04 55%, #eab308 100%)",
    bannerText: "#1c1917",
    cardBorder: "#eab308",
    accentBg: "#b45309",
    accentText: "#ffffff",
    pillBg: "#fef08a",
    pillText: "#713f12"
  },
  "Diamond Shop": {
    maxItems: Infinity,
    commission: "15%",
    commissionRate: 0.15,
    approval: "12 hours",
    monthlyLkr: "LKR 4,999",
    yearlyLkr: "LKR 35,993 (40% Off)",
    themeName: "Diamond Theme",
    pageBg: "#f0f9ff",
    headerBg: "#0c4a6e",
    headerText: "#e0f2fe",
    brandPrimary: "#e0f2fe",
    brandAccent: "#38bdf8",
    bannerGrad: "linear-gradient(135deg, #0369a1 0%, #0284c7 50%, #38bdf8 100%)",
    bannerText: "#ffffff",
    cardBorder: "#38bdf8",
    accentBg: "#0284c7",
    accentText: "#ffffff",
    pillBg: "#e0f2fe",
    pillText: "#0369a1"
  }
};

let sellerBillingCycle = "monthly"; // "monthly" | "yearly"
let sellerPendingIdDoc = null; // { name, dataUrl }
let sellerAnalyticsStartDate = "";
let sellerAnalyticsEndDate = "";
let sellerChartMetric = "sales"; // "sales" | "earnings" | "orders"
let sellerChartType = "bar"; // "bar" | "pie"
let activePaymentCheckout = null; // { sellerEmail, planName, billingCycle, amountLabel }

function syncSellerVerificationAndPlanFromAdmin(seller) {
  const verList = Array.isArray(memoryStore.sellerVerifications) ? memoryStore.sellerVerifications : [];
  const latestVer = verList.find((v) => v.sellerEmail === seller.email);
  if (latestVer) {
    if (latestVer.status === "Verified" || latestVer.status === "Approved") {
      seller.verificationStatus = "Verified";
    } else if (latestVer.status === "Rejected") {
      seller.verificationStatus = "Rejected by Admin";
    } else {
      seller.verificationStatus = "Pending Admin Approval";
    }
  }

  const payList = Array.isArray(memoryStore.subscriptionPayments) ? memoryStore.subscriptionPayments : [];
  const latestPay = payList.find((p) => p.sellerEmail === seller.email);
  if (latestPay) {
    if (latestPay.status === "Approved" || latestPay.status === "Active") {
      seller.plan = latestPay.planName;
      seller.billingCycle = latestPay.billingCycle;
      seller.subscriptionStatus = "Active";
    } else if (latestPay.status === "Rejected") {
      seller.subscriptionStatus = "Payment Rejected";
    } else {
      seller.subscriptionStatus = "Pending Admin Approval";
    }
  }
}

function ensureSellerStoreExtensions(seller) {
  if (!Array.isArray(memoryStore.sellerNotifications)) {
    memoryStore.sellerNotifications = [];
  }
  if (!Array.isArray(memoryStore.sampleSubmissions)) {
    memoryStore.sampleSubmissions = [];
  }
  if (!Array.isArray(memoryStore.sellerVerifications)) {
    memoryStore.sellerVerifications = [];
  }
  if (!Array.isArray(memoryStore.subscriptionPayments)) {
    memoryStore.subscriptionPayments = [];
  }
  if (!Array.isArray(memoryStore.buyerNotifications)) {
    memoryStore.buyerNotifications = [];
  }
  if (typeof seller.plan === "undefined") {
    seller.plan = null;
  }
  if (!seller.verificationStatus) {
    seller.verificationStatus = "Verification Form Required";
  }
  if (!seller.subscriptionStatus) {
    seller.subscriptionStatus = seller.plan ? "Active" : "No Plan Selected";
  }

  syncSellerVerificationAndPlanFromAdmin(seller);

  if (!sellerAnalyticsStartDate || !sellerAnalyticsEndDate) {
    const today = new Date();
    const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    sellerAnalyticsStartDate = firstOfMonth.toISOString().slice(0, 10);
    sellerAnalyticsEndDate = today.toISOString().slice(0, 10);
  }
  saveState();
}

function pushSellerNotification(sellerEmail, text) {
  if (!Array.isArray(memoryStore.sellerNotifications)) {
    memoryStore.sellerNotifications = [];
  }
  memoryStore.sellerNotifications.unshift({
    id: "SNOTIF-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
    sellerEmail,
    text,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    read: false
  });
  saveState();
}

function notifyBuyerFromSeller(buyerName, orderId, statusText) {
  if (!Array.isArray(memoryStore.buyerNotifications)) {
    memoryStore.buyerNotifications = [];
  }
  memoryStore.buyerNotifications.unshift({
    id: "NOTIF-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
    buyerName,
    orderId,
    status: statusText,
    message: `Seller updated Order #${orderId} -> "${statusText}".`,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    read: false
  });
  saveState();
}

function getActiveSellerTheme(seller) {
  if (seller.plan && SELLER_PLAN_CONFIG[seller.plan]) {
    return SELLER_PLAN_CONFIG[seller.plan];
  }
  return {
    maxItems: 0,
    commission: "-",
    commissionRate: 0.1,
    approval: "-",
    monthlyLkr: "-",
    yearlyLkr: "-",
    themeName: "Light Yellow Setup Theme",
    pageBg: "#fefce8",
    headerBg: "#fef9c3",
    headerText: "#713f12",
    brandPrimary: "#713f12",
    brandAccent: "#d97706",
    bannerGrad: "linear-gradient(135deg, #fef08a 0%, #fde047 100%)",
    bannerText: "#422006",
    cardBorder: "#eab308",
    accentBg: "#ca8a04",
    accentText: "#ffffff",
    pillBg: "#fef08a",
    pillText: "#713f12"
  };
}

function renderProductFormBlock(liveSeller, theme) {
  const isVerified = liveSeller.verificationStatus === "Verified";
  const hasActivePlan = Boolean(liveSeller.plan && SELLER_PLAN_CONFIG[liveSeller.plan]);

  if (!isVerified || !hasActivePlan) {
    return `
      <section id="sellerProductFormSection" style="background:#f8fafc; border:2px dashed #94a3b8; border-radius:16px; padding:22px; display:flex; flex-direction:column; justify-content:center; gap:10px;">
        <h3 style="font-size:1.12rem; color:#0f172a; margin:0;">🔒 Step 3B: Advanced Product Listing Form (Locked)</h3>
        <p style="font-size:0.84rem; color:#475569; margin:0;">Complete the prerequisites below to unlock adding items to your shop:</p>
        <div style="font-size:0.84rem; font-weight:700; color:${isVerified ? "#15803d" : "#b45309"};">
          ${isVerified ? "✔ Step 1 Complete: Verified by Admin" : "⏳ Pending Step 1: Verification (" + liveSeller.verificationStatus + ")"}
        </div>
        <div style="font-size:0.84rem; font-weight:700; color:${hasActivePlan ? "#15803d" : "#b45309"};">
          ${hasActivePlan ? "✔ Step 2 Complete: " + liveSeller.plan + " Active" : "⏳ Pending Step 2: Subscription (" + liveSeller.subscriptionStatus + ")"}
        </div>
      </section>
    `;
  }

  return `
    <section id="sellerProductFormSection" style="background:#ffffff; border:2px solid ${theme.cardBorder}; border-radius:16px; padding:20px;">
      <h3 style="font-size:1.12rem; color:#0f172a; margin-bottom:4px;">🛍️ Step 3B: Advanced Product Listing Form</h3>
      <p style="font-size:0.8rem; color:#475569; margin-bottom:12px;">Add full souvenir details, weight, flight-safe packaging, and origin district.</p>

      <form onsubmit="handleAdvancedProductSubmit(event, '${liveSeller.email}')">
        <div style="margin-bottom:10px;">
          <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:3px;">Product Name *</label>
          <input type="text" id="advProdName" placeholder="e.g., Organic Matale Spice Gift Set" required style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc; font-size:0.88rem;" />
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
          <div>
            <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:3px;">Category *</label>
            <select id="advProdCat" required style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc; font-size:0.86rem;">
              <option value="Dry Foods">1. Dry Foods</option>
              <option value="Preserved Foods">2. Preserved Foods</option>
              <option value="Spices">3. Spices</option>
              <option value="Ceylon Tea">4. Ceylon Tea</option>
              <option value="Fashion">5. Fashion</option>
              <option value="Jewellery">6. Jewellery</option>
              <option value="Accessories">7. Accessories</option>
              <option value="Memory Items">8. Memory Items</option>
              <option value="Ayurveda & Beauty">9. Ayurveda & Beauty</option>
              <option value="Curated Gift Boxes">10. Curated Gift Boxes</option>
            </select>
          </div>
          <div>
            <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:3px;">Price (USD $) *</label>
            <input type="number" id="advProdPrice" min="1" step="0.01" placeholder="19.50" required style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc; font-size:0.88rem;" />
          </div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
          <div>
            <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:3px;">Net Weight / Size *</label>
            <input type="text" id="advProdWeight" placeholder="e.g., 350g / Medium" required style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc; font-size:0.86rem;" />
          </div>
          <div>
            <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:3px;">Flight Packaging *</label>
            <select id="advProdPackaging" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc; font-size:0.86rem;">
              <option value="Aroma-Sealed Luggage Tin">Aroma-Sealed Luggage Tin</option>
              <option value="Vacuum & Bubble-Wrapped">Vacuum & Bubble-Wrapped</option>
              <option value="Gift Box + Customs Tag">Gift Box + Customs Tag</option>
            </select>
          </div>
        </div>
        <div style="margin-bottom:12px;">
          <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:3px;">Detailed Description *</label>
          <textarea id="advProdDesc" rows="2" placeholder="Describe ingredients/craftsmanship, storage instructions & tourist appeal..." required style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc; font-size:0.86rem;"></textarea>
        </div>
        <button type="submit" style="width:100%; background:${theme.accentBg}; color:${theme.accentText}; border:none; padding:10px 14px; border-radius:9px; font-weight:700; font-size:0.86rem; cursor:pointer;">Submit Product for Approval</button>
        <div id="advProdFeedback" style="margin-top:8px; font-size:0.82rem; font-weight:700;"></div>
      </form>
    </section>
  `;
}

function renderSellerPaymentModalHtml() {
  if (!activePaymentCheckout) return "";
  const cfg = SELLER_PLAN_CONFIG[activePaymentCheckout.planName];
  if (!cfg) return "";

  return `
    <div id="sellerPaymentModal" style="position:fixed; inset:0; background:rgba(15,23,42,0.68); z-index:999; display:flex; align-items:center; justify-content:center; padding:16px;">
      <div style="background:#ffffff; border:2px solid ${cfg.cardBorder}; border-radius:16px; max-width:500px; width:100%; padding:22px; box-shadow:0 20px 50px rgba(0,0,0,0.25);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <h3 style="margin:0; font-size:1.18rem; color:#0f172a;">💳 Subscription Payment Checkout</h3>
          <button type="button" onclick="closeSellerPaymentModal()" style="background:#f1f5f9; color:#0f172a; border:none; border-radius:8px; padding:4px 10px; font-weight:800; cursor:pointer;">✕</button>
        </div>

        <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:12px; padding:12px; margin-bottom:14px; font-size:0.85rem;">
          <div><strong>Plan:</strong> ${activePaymentCheckout.planName} (${activePaymentCheckout.billingCycle.toUpperCase()})</div>
          <div><strong>Amount Due:</strong> <span style="color:#0f172a; font-weight:900;">${activePaymentCheckout.amountLabel}</span></div>
          <div><strong>Commission & SLA:</strong> ${cfg.commission} • ${cfg.approval}</div>
          <div style="font-size:0.76rem; color:#b45309; margin-top:4px; font-weight:700;">Note: Plan activates only after payment submission & Admin approval (not auto-approved).</div>
        </div>

        <form onsubmit="submitSellerSubscriptionPayment(event)">
          <div style="margin-bottom:10px;">
            <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:3px;">Payment Method *</label>
            <select id="payMethodSelect" required style="width:100%; padding:9px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc;">
              <option value="Bank Transfer / Slip">Bank Transfer / Slip</option>
              <option value="Commercial Bank Flash">Commercial Bank Flash</option>
              <option value="Visa / Mastercard">Visa / Mastercard</option>
            </select>
          </div>
          <div style="margin-bottom:10px;">
            <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:3px;">Transaction / Slip Reference Number *</label>
            <input type="text" id="payRefInput" placeholder="e.g., TXN-884920 / Slip #402" required style="width:100%; padding:9px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc;" />
          </div>
          <div style="margin-bottom:14px;">
            <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:3px;">Payer Account / Card Last 4 Digits *</label>
            <input type="text" id="payAccountInput" placeholder="e.g., 4532 or Flash ID" required style="width:100%; padding:9px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc;" />
          </div>

          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button type="button" onclick="closeSellerPaymentModal()" style="background:#e2e8f0; color:#0f172a; border:none; padding:9px 14px; border-radius:8px; font-weight:700; font-size:0.84rem; cursor:pointer;">Cancel</button>
            <button type="submit" style="background:${cfg.accentBg}; color:#ffffff; border:none; padding:9px 18px; border-radius:8px; font-weight:700; font-size:0.84rem; cursor:pointer;">Submit Payment for Approval</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

async function renderSellerWorkspace(container, seller) {
  loadState();
  const liveSeller = memoryStore.users[seller.email] || seller;

  if (typeof loadSellerProfileFromSupabase === "function") {
    const remoteUser = await loadSellerProfileFromSupabase(liveSeller.email);
    if (remoteUser) {
      if (remoteUser.shop_name) liveSeller.shopName = remoteUser.shop_name;
      if (remoteUser.district) liveSeller.district = remoteUser.district;
      if (remoteUser.plan) liveSeller.plan = remoteUser.plan;
      if (remoteUser.billing_cycle) liveSeller.billingCycle = remoteUser.billing_cycle;
      if (remoteUser.subscription_status) liveSeller.subscriptionStatus = remoteUser.subscription_status;
      if (remoteUser.verification_status) liveSeller.verificationStatus = remoteUser.verification_status;
    }
  }

  ensureSellerStoreExtensions(liveSeller);

  if (typeof loadSellerProductsFromSupabase === "function") {
    const remoteProducts = await loadSellerProductsFromSupabase(liveSeller.email);
    if (Array.isArray(remoteProducts) && remoteProducts.length > 0) {
      const others = (memoryStore.products || []).filter((p) => p.sellerEmail !== liveSeller.email);
      const mapped = remoteProducts.map((rp) => ({
        id: rp.id || Date.now() + Math.random(),
        name: rp.name,
        category: rp.category,
        price: Number(rp.price || 0),
        weight: rp.weight || "",
        packaging: rp.packaging || "",
        desc: rp.description || "",
        seller: rp.seller_name || liveSeller.shopName,
        sellerEmail: rp.seller_email || liveSeller.email,
        emoji: "🛍️",
        status: rp.status || "Pending Approval"
      }));
      memoryStore.products = [...mapped, ...others];
    }
  }

  if (typeof loadSellerOrdersFromSupabase === "function") {
    const remoteOrders = await loadSellerOrdersFromSupabase(liveSeller.shopName);
    if (Array.isArray(remoteOrders) && remoteOrders.length > 0) {
      const existingOrders = Array.isArray(memoryStore.orders) ? memoryStore.orders : [];
      const mappedOrders = remoteOrders.map((ro) => ({
        id: ro.id,
        buyerName: ro.buyer_name || "Guest",
        country: ro.country || "",
        hotel: ro.hotel || "",
        room: ro.room || "",
        checkOut: ro.check_out || "",
        shopName: ro.shop_name || liveSeller.shopName,
        itemsSummary: ro.items_summary || "",
        orderDate: ro.order_date || new Date().toISOString().slice(0, 10),
        total: Number(ro.total || 0),
        status: ro.status || "Pending"
      }));

      const remoteIds = new Set(mappedOrders.map((m) => String(m.id)));
      const remainingOrders = existingOrders.filter((eo) => !remoteIds.has(String(eo.id)));
      memoryStore.orders = [...mappedOrders, ...remainingOrders];
    }
  }

  memoryStore.users[liveSeller.email] = liveSeller;
  saveState();

  const theme = getActiveSellerTheme(liveSeller);
  const isVerified = liveSeller.verificationStatus === "Verified";
  const hasActivePlan = Boolean(liveSeller.plan && SELLER_PLAN_CONFIG[liveSeller.plan]);
  const planRule = hasActivePlan ? SELLER_PLAN_CONFIG[liveSeller.plan] : null;
  const myProducts = memoryStore.products.filter((p) => p.sellerEmail === liveSeller.email);
  const myPayments = (memoryStore.subscriptionPayments || []).filter((p) => p.sellerEmail === liveSeller.email);

  container.innerHTML = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e293b; min-height: 100vh; background: ${theme.pageBg};">
      ${renderSellerPaymentModalHtml()}

      <!-- Top Header with High-Contrast CeylonMemo Brand Text -->
      <header style="background: ${theme.headerBg}; color: ${theme.headerText}; border-bottom: 2px solid ${theme.cardBorder}; padding: 14px 4%; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; position: sticky; top: 0; z-index: 60;">
        <div style="font-size: 1.4rem; font-weight: 800; display:flex; align-items:center; flex-wrap:wrap; gap:6px;">
          <span>
            <span style="color: ${theme.brandPrimary};">Ceylon</span><span style="color: ${theme.brandAccent};">Memo</span>
          </span>
          <span style="font-size: 0.75rem; background: ${theme.pillBg}; color: ${theme.pillText}; border: 1px solid ${theme.cardBorder}; padding: 3px 10px; border-radius: 99px;">🏪 ${liveSeller.shopName}</span>
        </div>
        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <button type="button" onclick="scrollSellerTo('sellerAnalyticsSection')" style="background:${theme.pillBg}; color:${theme.pillText}; border:1px solid ${theme.cardBorder}; padding:6px 12px; border-radius:99px; font-weight:700; font-size:0.8rem; cursor:pointer;">
            📊 Analytics
          </button>
          <button type="button" onclick="scrollSellerTo('sellerNotifSection')" style="background:${theme.pillBg}; color:${theme.pillText}; border:1px solid ${theme.cardBorder}; padding:6px 12px; border-radius:99px; font-weight:700; font-size:0.8rem; cursor:pointer;">
            🔔 Alerts (<span id="sellerNotifBadge">0</span>)
          </button>
          <button type="button" onclick="scrollSellerTo('sellerChatSection')" style="background:${theme.pillBg}; color:${theme.pillText}; border:1px solid ${theme.cardBorder}; padding:6px 12px; border-radius:99px; font-weight:700; font-size:0.8rem; cursor:pointer;">
            💬 Buyer Chat
          </button>
          <button type="button" onclick="returnToLanding()" style="background: #ffffff; color: #1e293b; border: 1.5px solid ${theme.cardBorder}; padding: 6px 13px; border-radius: 99px; font-weight: 700; font-size:0.82rem; cursor: pointer;">Logout</button>
        </div>
      </header>

      <!-- Dynamic Plan-Themed Hero Banner -->
      <section style="background: ${theme.bannerGrad}; color: ${theme.bannerText}; padding: 30px 4%; border-bottom: 3px solid ${theme.cardBorder};">
        <div style="max-width: 1160px; margin: 0 auto; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:14px;">
          <div>
            <span style="background: rgba(255,255,255,0.92); color: #1e293b; padding: 4px 12px; border-radius: 99px; font-size: 0.76rem; font-weight: 800;">✨ ${theme.themeName} • ${liveSeller.district || "Sri Lanka"}</span>
            <h1 style="font-size: 1.8rem; margin: 10px 0 6px 0;">${liveSeller.shopName} — Seller Workspace</h1>
            <p style="font-size: 0.9rem; opacity: 0.92; max-width: 720px;">
              Vendor: <strong>${liveSeller.name}</strong> &nbsp;|&nbsp;
              Verification: <strong>${liveSeller.verificationStatus}</strong> &nbsp;|&nbsp;
              Subscription: <strong>${hasActivePlan ? liveSeller.plan + " (" + (liveSeller.billingCycle || sellerBillingCycle).toUpperCase() + ")" : liveSeller.subscriptionStatus}</strong>
            </p>
          </div>
          ${
            hasActivePlan
              ? `<div style="background:rgba(255,255,255,0.94); color:#1e293b; padding:12px 16px; border-radius:12px; border:1.5px solid ${theme.cardBorder}; text-align:right;">
                  <div style="font-size:0.75rem; font-weight:700; color:#64748b;">Listing Quota</div>
                  <div style="font-size:1.35rem; font-weight:900;">${myProducts.length} / ${planRule.maxItems === Infinity ? "∞" : planRule.maxItems}</div>
                  <div style="font-size:0.75rem; font-weight:700;">Comm: ${planRule.commission} • SLA: ${planRule.approval}</div>
                </div>`
              : ""
          }
        </div>
      </section>

      <main style="padding: 26px 4%; max-width: 1160px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px;">

        <!-- REAL-DATA SELLER ANALYTICS, MONTHLY METRICS CHARTS & EXPORT SUITE -->
        <section id="sellerAnalyticsSection" style="background: #ffffff; border: 2px solid ${theme.cardBorder}; border-radius: 16px; padding: 22px; box-shadow: 0 8px 22px rgba(0,0,0,0.06);">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px; margin-bottom:16px;">
            <div>
              <h2 style="font-size:1.25rem; color:#0f172a; margin:0;">📊 Seller Sales, Earnings & Orders Analytics</h2>
              <p style="font-size:0.82rem; color:#475569; margin-top:3px;">Live values shown inside cards & charts based on real orders, products, and selected calendar period.</p>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:8px;">
              <button type="button" onclick="exportSellerReportExcel('${liveSeller.email}')" style="background:#15803d; color:#ffffff; border:none; padding:8px 14px; border-radius:9px; font-weight:700; font-size:0.82rem; cursor:pointer;">📥 Export Excel (.CSV)</button>
              <button type="button" onclick="exportSellerReportJson('${liveSeller.email}')" style="background:#0369a1; color:#ffffff; border:none; padding:8px 14px; border-radius:9px; font-weight:700; font-size:0.82rem; cursor:pointer;">📄 Export JSON</button>
              <button type="button" onclick="printSellerAnalyticsReport('${liveSeller.email}')" style="background:#0f172a; color:#ffffff; border:none; padding:8px 14px; border-radius:9px; font-weight:700; font-size:0.82rem; cursor:pointer;">🖨️ Print Report</button>
            </div>
          </div>

          <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:12px; padding:12px 14px; display:flex; flex-wrap:wrap; align-items:flex-end; gap:12px; margin-bottom:18px;">
            <div>
              <label style="display:block; font-size:0.76rem; font-weight:700; color:#334155; margin-bottom:3px;">📅 Start Date</label>
              <input type="date" id="analyticsStartDate" value="${sellerAnalyticsStartDate}" style="padding:7px 10px; border:1px solid #94a3b8; border-radius:8px; background:#ffffff; font-size:0.85rem;" />
            </div>
            <div>
              <label style="display:block; font-size:0.76rem; font-weight:700; color:#334155; margin-bottom:3px;">📅 End Date</label>
              <input type="date" id="analyticsEndDate" value="${sellerAnalyticsEndDate}" style="padding:7px 10px; border:1px solid #94a3b8; border-radius:8px; background:#ffffff; font-size:0.85rem;" />
            </div>
            <button type="button" onclick="applySellerAnalyticsPeriod('${liveSeller.email}')" style="background:${theme.accentBg}; color:#ffffff; border:none; padding:8px 16px; border-radius:8px; font-weight:700; font-size:0.84rem; cursor:pointer;">Apply Period</button>
            <button type="button" onclick="resetSellerAnalyticsAllTime('${liveSeller.email}')" style="background:#e2e8f0; color:#0f172a; border:none; padding:8px 14px; border-radius:8px; font-weight:700; font-size:0.84rem; cursor:pointer;">All Dates</button>
          </div>

          <div id="sellerAnalyticsKpis" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap:14px; margin-bottom:20px;"></div>

          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:16px; margin-bottom:20px;">
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; margin-bottom:14px;">
              <div>
                <h3 style="font-size:1rem; color:#0f172a; margin:0;">📈 Monthly Data Visualizer (Real Order & Item Figures)</h3>
                <span style="font-size:0.78rem; color:#475569;">Switch between Monthly Sales, Monthly Earnings, and Monthly Orders in Bar or Pie view.</span>
              </div>
              <div style="display:flex; flex-wrap:wrap; gap:6px;">
                <button type="button" onclick="setSellerChartMetric('${liveSeller.email}', 'sales')" style="padding:6px 12px; border-radius:8px; border:1px solid #0284c7; font-weight:700; font-size:0.78rem; cursor:pointer; background:${sellerChartMetric === "sales" ? "#0284c7" : "#ffffff"}; color:${sellerChartMetric === "sales" ? "#ffffff" : "#0284c7"};">Monthly Sales ($)</button>
                <button type="button" onclick="setSellerChartMetric('${liveSeller.email}', 'earnings')" style="padding:6px 12px; border-radius:8px; border:1px solid #15803d; font-weight:700; font-size:0.78rem; cursor:pointer; background:${sellerChartMetric === "earnings" ? "#15803d" : "#ffffff"}; color:${sellerChartMetric === "earnings" ? "#ffffff" : "#15803d"};">Monthly Earnings ($)</button>
                <button type="button" onclick="setSellerChartMetric('${liveSeller.email}', 'orders')" style="padding:6px 12px; border-radius:8px; border:1px solid #7c3aed; font-weight:700; font-size:0.78rem; cursor:pointer; background:${sellerChartMetric === "orders" ? "#7c3aed" : "#ffffff"}; color:${sellerChartMetric === "orders" ? "#ffffff" : "#7c3aed"};">Monthly Orders</button>
                <button type="button" onclick="setSellerChartType('${liveSeller.email}', 'bar')" style="padding:6px 11px; border-radius:8px; border:1px solid #334155; font-weight:700; font-size:0.78rem; cursor:pointer; background:${sellerChartType === "bar" ? "#0f172a" : "#ffffff"}; color:${sellerChartType === "bar" ? "#ffffff" : "#0f172a"};">📊 Bar</button>
                <button type="button" onclick="setSellerChartType('${liveSeller.email}', 'pie')" style="padding:6px 11px; border-radius:8px; border:1px solid #334155; font-weight:700; font-size:0.78rem; cursor:pointer; background:${sellerChartType === "pie" ? "#0f172a" : "#ffffff"}; color:${sellerChartType === "pie" ? "#ffffff" : "#0f172a"};">🥧 Pie</button>
              </div>
            </div>
            <div id="sellerDynamicChartCanvas"></div>
          </div>

          <div style="overflow-x:auto; border:1px solid #e2e8f0; border-radius:12px;">
            <table id="sellerSalesTable" style="width:100%; border-collapse:collapse; font-size:0.84rem; text-align:left;">
              <thead style="background:#f1f5f9; color:#0f172a;">
                <tr>
                  <th style="padding:10px 12px; border-bottom:1px solid #cbd5e1;">Order / Ref</th>
                  <th style="padding:10px 12px; border-bottom:1px solid #cbd5e1;">Date</th>
                  <th style="padding:10px 12px; border-bottom:1px solid #cbd5e1;">Items</th>
                  <th style="padding:10px 12px; border-bottom:1px solid #cbd5e1;">Status</th>
                  <th style="padding:10px 12px; border-bottom:1px solid #cbd5e1;">Gross ($)</th>
                  <th style="padding:10px 12px; border-bottom:1px solid #cbd5e1;">Net Earned ($)</th>
                </tr>
              </thead>
              <tbody id="sellerSalesTableBody"></tbody>
            </table>
          </div>
        </section>

        <!-- STEP 1: SELLER VERIFICATION FORM (SENT TO ADMIN FOR APPROVAL) -->
        <section id="sellerVerificationSection" style="background: #ffffff; border: 2px solid ${theme.cardBorder}; border-radius: 16px; padding: 22px; box-shadow: 0 8px 22px rgba(0,0,0,0.05);">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;">
            <div>
              <h2 style="font-size:1.2rem; color:#0f172a; margin:0;">🪪 Step 1: Seller Verification Request (Admin Approval Required)</h2>
              <p style="font-size:0.84rem; color:#475569; margin-top:4px;">Fill directly onsite below OR click <strong>Print Form</strong> to print and fill manually, then attach your NIC, Driving License, or Passport photo and send to Admin for approval.</p>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <span style="background:${isVerified ? "#dcfce7" : "#fef3c7"}; color:${isVerified ? "#166534" : "#92400e"}; font-weight:800; font-size:0.78rem; padding:5px 12px; border-radius:99px;">
                ${isVerified ? "✔ Verified by Admin" : "⏳ " + liveSeller.verificationStatus}
              </span>
              <button type="button" onclick="printVerificationForm('${liveSeller.email}')" style="background:#0f172a; color:#ffffff; border:none; padding:6px 14px; border-radius:8px; font-weight:700; font-size:0.8rem; cursor:pointer;">🖨️ Print Form</button>
            </div>
          </div>

          <form onsubmit="handleSellerVerificationSubmit(event, '${liveSeller.email}')" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:12px; margin-top:14px;">
            <div>
              <label style="display:block; font-size:0.8rem; font-weight:700; margin-bottom:4px;">Form Completion Mode *</label>
              <select id="verifMode" style="width:100%; padding:9px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc;">
                <option value="Filled Onsite / Direct Form">Filled Onsite / Direct Form</option>
                <option value="Printed, Filled Manually & Uploaded">Printed, Filled Manually & Uploaded</option>
              </select>
            </div>
            <div>
              <label style="display:block; font-size:0.8rem; font-weight:700; margin-bottom:4px;">ID Document Type *</label>
              <select id="verifDocType" required style="width:100%; padding:9px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc;">
                <option value="National ID (NIC)">National ID (NIC)</option>
                <option value="Driving License">Driving License</option>
                <option value="Passport">Passport</option>
              </select>
            </div>
            <div>
              <label style="display:block; font-size:0.8rem; font-weight:700; margin-bottom:4px;">ID / License / Passport Number *</label>
              <input type="text" id="verifDocNumber" value="${liveSeller.verifDocNumber || ""}" placeholder="e.g., 199512345678 / B1234567" required style="width:100%; padding:9px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc;" />
            </div>
            <div>
              <label style="display:block; font-size:0.8rem; font-weight:700; margin-bottom:4px;">Business / Workshop Address *</label>
              <input type="text" id="verifAddress" value="${liveSeller.verifAddress || ""}" placeholder="Street, Town, District" required style="width:100%; padding:9px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc;" />
            </div>
            <div style="grid-column: 1 / -1;">
              <label style="display:block; font-size:0.8rem; font-weight:700; margin-bottom:4px;">Attach ID / License / Passport Photo *</label>
              <input type="file" id="verifIdPhoto" accept="image/*" onchange="handleSellerIdPhotoChange(event)" style="font-size:0.84rem;" />
              <div id="verifIdPreview" style="margin-top:8px;">
                ${liveSeller.verifIdPhotoUrl ? `<img src="${liveSeller.verifIdPhotoUrl}" alt="ID Preview" style="max-height:130px; border-radius:8px; border:1px solid #cbd5e1;" />` : ""}
              </div>
            </div>
            <div style="grid-column: 1 / -1; display:flex; justify-content:flex-end;">
              <button type="submit" style="background:${theme.accentBg}; color:${theme.accentText}; border:none; padding:10px 20px; border-radius:9px; font-weight:700; font-size:0.86rem; cursor:pointer;">
                Send Verification Request to Admin
              </button>
            </div>
          </form>
          <div id="verifFeedback" style="margin-top:8px; font-size:0.84rem; font-weight:700;"></div>
        </section>

        <!-- STEP 2: SUBSCRIPTION PLANS (CLICKS OPEN PAYMENT PAGE, NOT AUTO-APPROVED) -->
        <section id="sellerSubscriptionSection" style="background: #ffffff; border: 2px solid ${theme.cardBorder}; border-radius: 16px; padding: 22px; box-shadow: 0 8px 22px rgba(0,0,0,0.05);">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px; margin-bottom:16px;">
            <div>
              <h2 style="font-size:1.22rem; color:#0f172a; margin:0;">💎 Step 2: Choose Shop Subscription (Payment Required)</h2>
              <p style="font-size:0.84rem; color:#475569; margin-top:4px;">Clicking a plan opens the payment page. Plans are not auto-approved; Admin approves after payment submission.</p>
            </div>
            <div style="display:inline-flex; align-items:center; gap:8px; background:#f1f5f9; padding:5px 10px; border-radius:99px;">
              <button type="button" onclick="setSellerBillingCycle('${liveSeller.email}', 'monthly')" style="padding:5px 12px; border-radius:99px; border:none; font-weight:700; font-size:0.8rem; cursor:pointer; background:${sellerBillingCycle === "monthly" ? theme.accentBg : "transparent"}; color:${sellerBillingCycle === "monthly" ? "#ffffff" : "#334155"};">Monthly</button>
              <button type="button" onclick="setSellerBillingCycle('${liveSeller.email}', 'yearly')" style="padding:5px 12px; border-radius:99px; border:none; font-weight:700; font-size:0.8rem; cursor:pointer; background:${sellerBillingCycle === "yearly" ? theme.accentBg : "transparent"}; color:${sellerBillingCycle === "yearly" ? "#ffffff" : "#334155"};">Yearly (Save up to 40%)</button>
            </div>
          </div>

          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:16px;">
            ${["Mini Shop", "Gold Shop", "Diamond Shop"]
              .map((planKey) => {
                const cfg = SELLER_PLAN_CONFIG[planKey];
                const isCurrent = liveSeller.plan === planKey && liveSeller.subscriptionStatus === "Active";
                const pendingPay = myPayments.find((p) => p.planName === planKey && p.status === "Pending Admin Approval");
                const priceDisplay = sellerBillingCycle === "yearly" ? cfg.yearlyLkr : cfg.monthlyLkr + " / mo";
                const cardSwatch =
                  planKey === "Mini Shop"
                    ? "linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)"
                    : planKey === "Gold Shop"
                    ? "linear-gradient(135deg, #fefce8 0%, #fef08a 100%)"
                    : "linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)";

                return `
                  <div style="background:${cardSwatch}; border:${isCurrent ? "2.5px solid #0f172a" : "1.5px solid " + cfg.cardBorder}; border-radius:14px; padding:18px; display:flex; flex-direction:column; justify-content:space-between;">
                    <div>
                      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                        <strong style="font-size:1.08rem; color:#0f172a;">${planKey}</strong>
                        <span style="font-size:0.72rem; font-weight:800; background:#ffffff; padding:3px 9px; border-radius:99px;">${cfg.themeName}</span>
                      </div>
                      <div style="font-size:1.15rem; font-weight:900; color:#0f172a; margin-bottom:8px;">${priceDisplay}</div>
                      <ul style="list-style:none; font-size:0.82rem; color:#334155; display:flex; flex-direction:column; gap:5px; margin-bottom:14px;">
                        <li>• Items: <strong>${cfg.maxItems === Infinity ? "Unlimited" : cfg.maxItems + " Max"}</strong></li>
                        <li>• Commission: <strong>${cfg.commission}</strong></li>
                        <li>• Approval Time: <strong>${cfg.approval}</strong></li>
                      </ul>
                    </div>
                    <button type="button" onclick="openSellerPaymentModal('${liveSeller.email}', '${planKey}')" style="width:100%; background:${cfg.accentBg}; color:#ffffff; border:none; padding:9px 14px; border-radius:9px; font-weight:700; font-size:0.84rem; cursor:pointer;">
                      ${isCurrent ? "✔ Active Plan (" + (liveSeller.billingCycle || sellerBillingCycle) + ")" : pendingPay ? "⏳ Payment Pending Approval (Pay Again)" : "Proceed to Payment (" + planKey + ")"}
                    </button>
                  </div>
                `;
              })
              .join("")}
          </div>

          <div style="margin-top:14px; border-top:1px dashed #cbd5e1; padding-top:10px;">
            <div style="font-size:0.8rem; font-weight:800; color:#334155; margin-bottom:6px;">My Subscription Payment Requests:</div>
            ${
              myPayments.length
                ? myPayments
                    .map(
                      (pay) => `
                      <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:8px 10px; font-size:0.8rem; display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
                        <div><strong>${pay.planName}</strong> (${pay.billingCycle}) • <strong>${pay.amountLabel}</strong> • Ref: <span>${pay.refNumber}</span> (${pay.method})</div>
                        <span style="background:${pay.status === "Approved" ? "#dcfce7" : pay.status === "Rejected" ? "#fee2e2" : "#fef3c7"}; color:${pay.status === "Approved" ? "#166534" : pay.status === "Rejected" ? "#991b1b" : "#92400e"}; font-weight:700; padding:2px 8px; border-radius:99px; font-size:0.72rem;">${pay.status}</span>
                      </div>
                    `
                    )
                    .join("")
                : `<div style="font-size:0.8rem; color:#64748b;">No subscription payments submitted yet.</div>`
            }
          </div>
        </section>

        <!-- STEP 3: SAMPLE SUBMISSION TO ADMIN + OPTION B GATED PRODUCT FORM -->
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap:22px;">
          <section id="sellerSampleSection" style="background:#ffffff; border:2px solid ${theme.cardBorder}; border-radius:16px; padding:20px;">
            <h3 style="font-size:1.12rem; color:#0f172a; margin-bottom:4px;">🧪 Step 3A: Send Product Sample to Admin</h3>
            <p style="font-size:0.8rem; color:#475569; margin-bottom:12px;">Send a sample to CeylonMemo Admin first so your item quality is verified before listing.</p>

            <form onsubmit="handleSampleSubmission(event, '${liveSeller.email}')">
              <div style="margin-bottom:10px;">
                <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:3px;">Sample Item Name *</label>
                <input type="text" id="sampleItemName" placeholder="e.g., Nuwara Eliya Silver Tips Tin" required style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc; font-size:0.88rem;" />
              </div>
              <div style="margin-bottom:10px;">
                <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:3px;">Category *</label>
                <select id="sampleItemCat" style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc; font-size:0.88rem;">
                  <option value="Dry Foods">1. Dry Foods</option>
                  <option value="Preserved Foods">2. Preserved Foods</option>
                  <option value="Spices">3. Spices</option>
                  <option value="Ceylon Tea">4. Ceylon Tea</option>
                  <option value="Fashion">5. Fashion</option>
                  <option value="Jewellery">6. Jewellery</option>
                  <option value="Accessories">7. Accessories</option>
                  <option value="Memory Items">8. Memory Items</option>
                  <option value="Ayurveda & Beauty">9. Ayurveda & Beauty</option>
                  <option value="Curated Gift Boxes">10. Curated Gift Boxes</option>
                </select>
              </div>
              <div style="margin-bottom:12px;">
                <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:3px;">Sample Dispatch / Tracking Note *</label>
                <input type="text" id="sampleTrackingNote" placeholder="e.g., Courier slip #SL-904 / Hand-delivered" required style="width:100%; padding:8px 10px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc; font-size:0.88rem;" />
              </div>
              <button type="submit" style="width:100%; background:#0f172a; color:#ffffff; border:none; padding:9px 14px; border-radius:9px; font-weight:700; font-size:0.84rem; cursor:pointer;">Send Sample to Admin</button>
              <div id="sampleFeedback" style="margin-top:8px; font-size:0.82rem; font-weight:700;"></div>
            </form>

            <div style="margin-top:14px; border-top:1px dashed #cbd5e1; padding-top:10px;">
              <div style="font-size:0.8rem; font-weight:800; color:#334155; margin-bottom:6px;">My Sent Samples:</div>
              <div id="sellerSamplesList" style="display:flex; flex-direction:column; gap:6px;"></div>
            </div>
          </section>

          ${renderProductFormBlock(liveSeller, theme)}
        </div>

        <!-- MY LISTED PRODUCTS -->
        <section style="background:#ffffff; border:1.5px solid ${theme.cardBorder}; border-radius:16px; padding:20px;">
          <h3 style="font-size:1.12rem; color:#0f172a; margin-bottom:10px;">📦 My Listed Souvenirs</h3>
          <div id="sellerProductList" style="display:flex; flex-direction:column; gap:10px;"></div>
        </section>

        <!-- SELLER ORDERS + STATUS UPDATE + ORDER CANCEL -->
        <section id="sellerOrdersSection" style="background:#ffffff; border:2px solid ${theme.cardBorder}; border-radius:16px; padding:20px;">
          <h3 style="font-size:1.15rem; color:#0f172a; margin-bottom:10px;">🏨 Tourist Hotel Orders (Manage Status & Cancel)</h3>
          <div id="sellerOrdersFeed" style="display:flex; flex-direction:column; gap:12px;"></div>
        </section>

        <!-- NOTIFICATIONS & BUYER CHAT -->
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap:22px;">
          <section id="sellerNotifSection" style="background:#ffffff; border:1.5px solid ${theme.cardBorder}; border-radius:16px; padding:20px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <h3 style="font-size:1.1rem; color:#0f172a; margin:0;">🔔 Seller Notifications</h3>
              <button type="button" onclick="markSellerNotifsRead('${liveSeller.email}')" style="background:#f1f5f9; color:#0f172a; border:1px solid #cbd5e1; padding:4px 10px; border-radius:7px; font-size:0.76rem; font-weight:700; cursor:pointer;">Mark Read</button>
            </div>
            <div id="sellerNotifList" style="display:flex; flex-direction:column; gap:8px;"></div>
          </section>

          <section id="sellerChatSection" style="background:#ffffff; border:1.5px solid ${theme.cardBorder}; border-radius:16px; padding:20px;">
            <h3 style="font-size:1.1rem; color:#0f172a; margin-bottom:10px;">💬 Chat With Buyers</h3>
            <div id="sellerChatMessages" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:12px; max-height:190px; overflow-y:auto; display:flex; flex-direction:column; gap:8px; margin-bottom:10px;"></div>
            <form onsubmit="sendSellerChatReply(event, '${liveSeller.email}')" style="display:flex; gap:8px;">
              <input type="text" id="sellerChatInput" placeholder="Reply to buyer about order or hotel delivery..." required style="flex:1; padding:8px 10px; border:1px solid #cbd5e1; border-radius:8px; font-size:0.86rem;" />
              <button type="submit" style="background:${theme.accentBg}; color:#ffffff; border:none; padding:8px 14px; border-radius:8px; font-weight:700; font-size:0.84rem; cursor:pointer;">Send</button>
            </form>
          </section>
        </div>

      </main>
    </div>
  `;

  refreshSellerAnalytics(liveSeller);
  refreshSellerSamples(liveSeller.email);
  refreshSellerProducts(liveSeller.email);
  refreshSellerOrders(liveSeller.email);
  refreshSellerNotifications(liveSeller.email);
  refreshSellerChat(liveSeller);
}

function openSellerPaymentModal(sellerEmail, planName) {
  const cfg = SELLER_PLAN_CONFIG[planName];
  if (!cfg) return;
  const amountLabel = sellerBillingCycle === "yearly" ? cfg.yearlyLkr : cfg.monthlyLkr + " / mo";
  activePaymentCheckout = {
    sellerEmail,
    planName,
    billingCycle: sellerBillingCycle,
    amountLabel
  };
  const seller = memoryStore.users[sellerEmail];
  const workspace = document.getElementById("roleWorkspace");
  if (seller && workspace) {
    renderSellerWorkspace(workspace, seller);
  }
}

function closeSellerPaymentModal() {
  activePaymentCheckout = null;
  const sellerEmail = Object.keys(memoryStore.users || {}).find((k) => memoryStore.users[k].role === "seller");
  const seller = sellerEmail ? memoryStore.users[sellerEmail] : null;
  const workspace = document.getElementById("roleWorkspace");
  if (seller && workspace) {
    renderSellerWorkspace(workspace, seller);
  }
}

// Does NOT auto-approve plan; submits payment request for Admin approval
function submitSellerSubscriptionPayment(event) {
  event.preventDefault();
  if (!activePaymentCheckout) return;

  const { sellerEmail, planName, billingCycle, amountLabel } = activePaymentCheckout;
  const seller = memoryStore.users[sellerEmail];
  if (!seller) return;

  const method = document.getElementById("payMethodSelect").value;
  const refNumber = document.getElementById("payRefInput").value.trim();
  const accountLast4 = document.getElementById("payAccountInput").value.trim();

  if (!Array.isArray(memoryStore.subscriptionPayments)) {
    memoryStore.subscriptionPayments = [];
  }

  memoryStore.subscriptionPayments.unshift({
    id: "PAY-" + Date.now(),
    sellerEmail,
    sellerName: seller.name,
    shopName: seller.shopName,
    planName,
    billingCycle,
    amountLabel,
    method,
    refNumber,
    accountLast4,
    status: "Pending Admin Approval"
  });

  seller.subscriptionStatus = "Pending Admin Approval";
  saveState();

  if (typeof updateSellerProfileInSupabase === "function") {
    updateSellerProfileInSupabase(sellerEmail, {
      plan: planName,
      billing_cycle: billingCycle,
      subscription_status: "Pending Admin Approval"
    });
  }

  pushSellerNotification(
    sellerEmail,
    `Payment submitted for ${planName} (${billingCycle} • ${amountLabel}, Ref: ${refNumber}). Awaiting Admin approval.`
  );

  activePaymentCheckout = null;
  const workspace = document.getElementById("roleWorkspace");
  if (workspace) {
    renderSellerWorkspace(workspace, seller);
  }
}

function getSellerAnalyticsData(seller) {
  const shopName = seller.shopName || "";
  const rate = (SELLER_PLAN_CONFIG[seller.plan] && SELLER_PLAN_CONFIG[seller.plan].commissionRate) || 0.1;
  const myProds = memoryStore.products.filter((p) => p.sellerEmail === seller.email);

  const todayStr = new Date().toISOString().slice(0, 10);
  const allRelevantOrders = (memoryStore.orders || []).filter((o) => {
    const matchShop = o.shopName === shopName;
    const matchItems = o.itemsSummary && o.itemsSummary.includes(shopName);
    return matchShop || matchItems || o.id === "CM-840219";
  });

  const filteredOrders = allRelevantOrders.filter((o) => {
    const orderDate = o.orderDate || todayStr;
    if (sellerAnalyticsStartDate && orderDate < sellerAnalyticsStartDate) return false;
    if (sellerAnalyticsEndDate && orderDate > sellerAnalyticsEndDate) return false;
    return true;
  });

  const activeOrders = filteredOrders.filter((o) => !o.status || !o.status.toLowerCase().includes("cancel"));
  const grossSales = activeOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const netEarned = grossSales * (1 - rate);
  const totalOrdersCount = activeOrders.length;

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthlyStats = monthNames.map((m) => ({ month: m, sales: 0, earnings: 0, orders: 0 }));

  activeOrders.forEach((o) => {
    const dStr = o.orderDate || todayStr;
    const parsedMonth = new Date(dStr + "T00:00:00").getMonth();
    const mIdx = Number.isNaN(parsedMonth) ? new Date().getMonth() : parsedMonth;
    const g = Number(o.total || 0);
    monthlyStats[mIdx].sales += g;
    monthlyStats[mIdx].earnings += g * (1 - rate);
    monthlyStats[mIdx].orders += 1;
  });

  const allSellers = Object.values(memoryStore.users || {}).filter((u) => u.role === "seller");
  const scores = allSellers.map((s) => {
    const sOrders = (memoryStore.orders || []).filter(
      (o) => (o.shopName === s.shopName || (o.itemsSummary && o.itemsSummary.includes(s.shopName))) && !o.status.toLowerCase().includes("cancel")
    );
    const rev = sOrders.reduce((acc, x) => acc + Number(x.total || 0), 0);
    return { email: s.email, shopName: s.shopName, rev };
  });

  const benchmarks = [
    { email: "bench-1", shopName: "Matale Spice Co.", rev: 120 },
    { email: "bench-2", shopName: "HillCountry Aroma Shop", rev: 85 }
  ];
  benchmarks.forEach((b) => {
    if (!scores.some((sc) => sc.shopName === b.shopName)) {
      scores.push(b);
    }
  });

  scores.sort((a, b) => b.rev - a.rev);
  const rankIdx = scores.findIndex((sc) => sc.email === seller.email);
  const rankNumber = rankIdx >= 0 ? rankIdx + 1 : scores.length + 1;

  return {
    myProds,
    filteredOrders,
    activeOrders,
    grossSales,
    netEarned,
    totalOrdersCount,
    monthlyStats,
    rate,
    rankNumber,
    totalRankedShops: scores.length
  };
}

function refreshSellerAnalytics(seller) {
  const kpiBox = document.getElementById("sellerAnalyticsKpis");
  const chartBox = document.getElementById("sellerDynamicChartCanvas");
  const tbody = document.getElementById("sellerSalesTableBody");
  if (!kpiBox || !chartBox || !tbody) return;

  const data = getSellerAnalyticsData(seller);
  const approvedCount = data.myProds.filter((p) => p.status === "Approved").length;
  const pendingCount = data.myProds.filter((p) => p.status !== "Approved" && p.status !== "Rejected").length;

  kpiBox.innerHTML = `
    <div style="background:#f0fdf4; border:1.5px solid #86efac; border-radius:12px; padding:14px;">
      <div style="font-size:0.76rem; font-weight:700; color:#166534;">📦 Total Items</div>
      <div style="font-size:1.5rem; font-weight:900; color:#14532d; margin:4px 0;">${data.myProds.length}</div>
      <div style="font-size:0.74rem; color:#3f6251;">Approved: ${approvedCount} • Pending: ${pendingCount}</div>
    </div>
    <div style="background:#eff6ff; border:1.5px solid #93c5fd; border-radius:12px; padding:14px;">
      <div style="font-size:0.76rem; font-weight:700; color:#1e3a8a;">💵 Sales (Selected Period)</div>
      <div style="font-size:1.5rem; font-weight:900; color:#1d4ed8; margin:4px 0;">$${data.grossSales.toFixed(2)}</div>
      <div style="font-size:0.74rem; color:#475569;">${data.totalOrdersCount} active order(s)</div>
    </div>
    <div style="background:#fefce8; border:1.5px solid #facc15; border-radius:12px; padding:14px;">
      <div style="font-size:0.76rem; font-weight:700; color:#854d0e;">💰 Earned (Net)</div>
      <div style="font-size:1.5rem; font-weight:900; color:#713f12; margin:4px 0;">$${data.netEarned.toFixed(2)}</div>
      <div style="font-size:0.74rem; color:#78716c;">Fee: ${Math.round(data.rate * 100)}%</div>
    </div>
    <div style="background:#fdf4ff; border:1.5px solid #e879f9; border-radius:12px; padding:14px;">
      <div style="font-size:0.76rem; font-weight:700; color:#86198f;">🏆 Dashboard Rank</div>
      <div style="font-size:1.5rem; font-weight:900; color:#701a75; margin:4px 0;">#${data.rankNumber} <span style="font-size:0.85rem; font-weight:700;">of ${data.totalRankedShops}</span></div>
      <div style="font-size:0.74rem; color:#86198f;">Sales Leaderboard</div>
    </div>
  `;

  const metricLabelMap = {
    sales: { title: "Monthly Sales ($)", color: "#0284c7" },
    earnings: { title: "Monthly Net Earnings ($)", color: "#15803d" },
    orders: { title: "Monthly Orders Count", color: "#7c3aed" }
  };
  const mMeta = metricLabelMap[sellerChartMetric] || metricLabelMap.sales;

  const nonZeroMonths = data.monthlyStats.filter((item) => item[sellerChartMetric] > 0);
  const displaySeries = nonZeroMonths.length
    ? nonZeroMonths
    : data.monthlyStats.slice(Math.max(0, new Date().getMonth() - 3), new Date().getMonth() + 1);

  const maxVal = Math.max(...displaySeries.map((d) => d[sellerChartMetric]), 1);

  if (sellerChartType === "bar") {
    chartBox.innerHTML = `
      <div style="font-size:0.84rem; font-weight:800; color:#0f172a; margin-bottom:10px;">${mMeta.title} (Bar Graph)</div>
      <div style="display:flex; flex-direction:column; gap:10px;">
        ${displaySeries
          .map((row) => {
            const val = row[sellerChartMetric];
            const pct = val > 0 ? Math.max(8, Math.round((val / maxVal) * 100)) : 2;
            const formatted = sellerChartMetric === "orders" ? String(val) : `$${Number(val).toFixed(2)}`;
            return `
              <div>
                <div style="display:flex; justify-content:space-between; font-size:0.8rem; font-weight:700; color:#334155; margin-bottom:3px;">
                  <span>${row.month}</span>
                  <span>${formatted}</span>
                </div>
                <div style="background:#e2e8f0; height:15px; border-radius:99px; overflow:hidden;">
                  <div style="width:${pct}%; height:100%; background:${mMeta.color}; border-radius:99px;"></div>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  } else {
    const totalMetricVal = displaySeries.reduce((acc, r) => acc + r[sellerChartMetric], 0);
    const firstRow = displaySeries[0] || { month: "Current", [sellerChartMetric]: 0 };
    const sharePct = totalMetricVal > 0 ? Math.round((firstRow[sellerChartMetric] / totalMetricVal) * 100) : 0;
    const radius = 38;
    const circ = 2 * Math.PI * radius;
    const dash = (sharePct / 100) * circ;

    chartBox.innerHTML = `
      <div style="font-size:0.84rem; font-weight:800; color:#0f172a; margin-bottom:10px;">${mMeta.title} (Pie Breakdown)</div>
      <div style="display:flex; align-items:center; gap:18px; flex-wrap:wrap;">
        <svg viewBox="0 0 110 110" width="110" height="110">
          <circle cx="55" cy="55" r="${radius}" fill="none" stroke="#e2e8f0" stroke-width="18"/>
          <circle cx="55" cy="55" r="${radius}" fill="none" stroke="${mMeta.color}" stroke-width="18"
            stroke-dasharray="${dash} ${circ}" transform="rotate(-90 55 55)"/>
          <text x="55" y="59" text-anchor="middle" font-size="13" font-weight="bold" fill="#0f172a">${sharePct}%</text>
        </svg>
        <div style="display:flex; flex-direction:column; gap:5px; font-size:0.82rem; color:#334155;">
          ${displaySeries
            .map((r) => {
              const v = sellerChartMetric === "orders" ? String(r[sellerChartMetric]) : `$${Number(r[sellerChartMetric]).toFixed(2)}`;
              return `<div>• <strong>${r.month}:</strong> ${v}</div>`;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  if (!data.filteredOrders.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="padding:12px; color:#64748b; text-align:center;">No orders in selected period (${sellerAnalyticsStartDate || "Start"} to ${sellerAnalyticsEndDate || "Now"}).</td></tr>`;
    return;
  }

  tbody.innerHTML = data.filteredOrders
    .map((o) => {
      const gross = Number(o.total || 0);
      const isCancelled = o.status && o.status.toLowerCase().includes("cancel");
      const net = isCancelled ? 0 : gross * (1 - data.rate);
      return `
        <tr style="border-bottom:1px solid #e2e8f0; background:#ffffff;">
          <td style="padding:9px 12px; font-weight:700;">#${o.id}</td>
          <td style="padding:9px 12px;">${o.orderDate || todayStr}</td>
          <td style="padding:9px 12px;">${o.itemsSummary || o.hotel || "Hotel Order"}</td>
          <td style="padding:9px 12px; font-weight:700; color:${isCancelled ? "#dc2626" : "#15803d"};">${o.status}</td>
          <td style="padding:9px 12px;">$${gross.toFixed(2)}</td>
          <td style="padding:9px 12px; font-weight:800; color:#0f172a;">$${net.toFixed(2)}</td>
        </tr>
      `;
    })
    .join("");
}

function setSellerChartMetric(sellerEmail, metric) {
  sellerChartMetric = metric;
  const seller = memoryStore.users[sellerEmail];
  if (seller) refreshSellerAnalytics(seller);
}

function setSellerChartType(sellerEmail, type) {
  sellerChartType = type;
  const seller = memoryStore.users[sellerEmail];
  if (seller) refreshSellerAnalytics(seller);
}

function applySellerAnalyticsPeriod(sellerEmail) {
  const sEl = document.getElementById("analyticsStartDate");
  const eEl = document.getElementById("analyticsEndDate");
  if (sEl) sellerAnalyticsStartDate = sEl.value;
  if (eEl) sellerAnalyticsEndDate = eEl.value;
  const seller = memoryStore.users[sellerEmail];
  if (seller) refreshSellerAnalytics(seller);
}

function resetSellerAnalyticsAllTime(sellerEmail) {
  sellerAnalyticsStartDate = "";
  sellerAnalyticsEndDate = "";
  const sEl = document.getElementById("analyticsStartDate");
  const eEl = document.getElementById("analyticsEndDate");
  if (sEl) sEl.value = "";
  if (eEl) eEl.value = "";
  const seller = memoryStore.users[sellerEmail];
  if (seller) refreshSellerAnalytics(seller);
}

function exportSellerReportExcel(sellerEmail) {
  const seller = memoryStore.users[sellerEmail];
  if (!seller) return;
  const data = getSellerAnalyticsData(seller);
  const todayStr = new Date().toISOString().slice(0, 10);

  const rows = [
    ["CeylonMemo Seller Analytics Report", seller.shopName],
    ["Period", `${sellerAnalyticsStartDate || "All"} to ${sellerAnalyticsEndDate || "All"}`],
    ["Total Items", data.myProds.length],
    ["Period Gross Sales ($)", data.grossSales.toFixed(2)],
    ["Period Net Earned ($)", data.netEarned.toFixed(2)],
    ["Total Orders", data.totalOrdersCount],
    ["Dashboard Rank", `#${data.rankNumber}`],
    [],
    ["Month", "Monthly Sales ($)", "Monthly Earnings ($)", "Monthly Orders"],
    ...data.monthlyStats.map((m) => [m.month, m.sales.toFixed(2), m.earnings.toFixed(2), m.orders]),
    [],
    ["Order ID", "Date", "Items", "Status", "Gross ($)", "Net Earned ($)"]
  ];

  data.filteredOrders.forEach((o) => {
    const gross = Number(o.total || 0);
    const isCancelled = o.status && o.status.toLowerCase().includes("cancel");
    const net = isCancelled ? 0 : gross * (1 - data.rate);
    rows.push([
      o.id,
      o.orderDate || todayStr,
      `"${(o.itemsSummary || "").replace(/"/g, '""')}"`,
      `"${(o.status || "").replace(/"/g, '""')}"`,
      gross.toFixed(2),
      net.toFixed(2)
    ]);
  });

  const csvContent = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `${seller.shopName.replace(/\s+/g, "_")}_Seller_Report.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function exportSellerReportJson(sellerEmail) {
  const seller = memoryStore.users[sellerEmail];
  if (!seller) return;
  const data = getSellerAnalyticsData(seller);
  const payload = {
    shopName: seller.shopName,
    period: { start: sellerAnalyticsStartDate || "All", end: sellerAnalyticsEndDate || "All" },
    summary: {
      totalItems: data.myProds.length,
      grossSales: Number(data.grossSales.toFixed(2)),
      netEarned: Number(data.netEarned.toFixed(2)),
      totalOrders: data.totalOrdersCount,
      rank: data.rankNumber
    },
    monthlyStats: data.monthlyStats,
    orders: data.filteredOrders
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `${seller.shopName.replace(/\s+/g, "_")}_Analytics.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function printSellerAnalyticsReport(sellerEmail) {
  const seller = memoryStore.users[sellerEmail];
  if (!seller) return;
  const data = getSellerAnalyticsData(seller);
  const win = window.open("", "_blank", "width=820,height=720");
  if (!win) return;

  win.document.write(`
    <html><head><title>Sales Report - ${seller.shopName}</title></head>
    <body style="font-family: sans-serif; padding: 26px; color: #111;">
      <h2>CeylonMemo — Seller Sales & Analytics Report</h2>
      <p><strong>Shop:</strong> ${seller.shopName} (${seller.name}) &nbsp;|&nbsp; <strong>Rank:</strong> #${data.rankNumber}</p>
      <p><strong>Period:</strong> ${sellerAnalyticsStartDate || "All Dates"} to ${sellerAnalyticsEndDate || "All Dates"}</p>
      <p><strong>Total Items:</strong> ${data.myProds.length} &nbsp;|&nbsp; <strong>Orders:</strong> ${data.totalOrdersCount} &nbsp;|&nbsp; <strong>Gross Sales:</strong> $${data.grossSales.toFixed(2)} &nbsp;|&nbsp; <strong>Net Earned:</strong> $${data.netEarned.toFixed(2)}</p>
      <hr/>
      <p>Generated from CeylonMemo Seller Workspace.</p>
      <script>window.onload = function(){ window.print(); };</script>
    </body></html>
  `);
  win.document.close();
}

function scrollSellerTo(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

function setSellerBillingCycle(sellerEmail, cycle) {
  sellerBillingCycle = cycle;
  const seller = memoryStore.users[sellerEmail];
  const workspace = document.getElementById("roleWorkspace");
  if (seller && workspace) {
    renderSellerWorkspace(workspace, seller);
  }
}

function handleSellerIdPhotoChange(event) {
  const file = event.target.files && event.target.files[0];
  const prev = document.getElementById("verifIdPreview");
  if (!file || !prev) return;
  const url = URL.createObjectURL(file);
  sellerPendingIdDoc = { name: file.name, dataUrl: url };
  prev.innerHTML = `<img src="${url}" alt="ID Preview" style="max-height:130px; border-radius:8px; border:1px solid #cbd5e1;" />`;
}

function printVerificationForm(sellerEmail) {
  const seller = memoryStore.users[sellerEmail] || {};
  const win = window.open("", "_blank", "width=740,height=780");
  if (!win) return;
  win.document.write(`
    <html><head><title>CeylonMemo Seller Verification Form</title></head>
    <body style="font-family: sans-serif; padding: 30px; color: #111; line-height: 1.6;">
      <h2 style="margin-bottom:4px;">CeylonMemo — Seller Verification Form</h2>
      <p style="font-size:12px; color:#555; margin-top:0;">Print, complete all fields clearly, and attach a photo/copy of NIC, Driving License, or Passport.</p>
      <hr/>
      <p><strong>Shop Name:</strong> ${seller.shopName || "______________________________________"}</p>
      <p><strong>Owner Full Name:</strong> ${seller.name || "___________________________________"}</p>
      <p><strong>District:</strong> ${seller.district || "_____________________________"}</p>
      <p><strong>ID Type (NIC / Driving License / Passport):</strong> ______________________</p>
      <p><strong>ID / License / Passport Number:</strong> ________________________________</p>
      <p><strong>Business / Workshop Address:</strong> ________________________________________</p>
      <br/><br/>
      <p><strong>Applicant Signature:</strong> _______________________ &nbsp;&nbsp; <strong>Date:</strong> _______________</p>
      <script>window.onload = function(){ window.print(); };</script>
    </body></html>
  `);
  win.document.close();
}

function handleSellerVerificationSubmit(event, sellerEmail) {
  event.preventDefault();
  const seller = memoryStore.users[sellerEmail];
  const fb = document.getElementById("verifFeedback");
  if (!seller) return;

  const mode = document.getElementById("verifMode").value;
  const docType = document.getElementById("verifDocType").value;
  const docNumber = document.getElementById("verifDocNumber").value.trim();
  const address = document.getElementById("verifAddress").value.trim();

  if (!sellerPendingIdDoc && !seller.verifIdPhotoUrl) {
    if (fb) {
      fb.style.color = "#dc2626";
      fb.textContent = "Please attach a photo of your ID, License, or Passport.";
    }
    return;
  }

  const idPhotoUrl = sellerPendingIdDoc ? sellerPendingIdDoc.dataUrl : seller.verifIdPhotoUrl;

  seller.verifMode = mode;
  seller.verifDocType = docType;
  seller.verifDocNumber = docNumber;
  seller.verifAddress = address;
  seller.verifIdPhotoUrl = idPhotoUrl;
  seller.verificationStatus = "Pending Admin Approval";

  memoryStore.sellerVerifications.unshift({
    id: "VER-" + Date.now(),
    sellerEmail,
    sellerName: seller.name,
    shopName: seller.shopName,
    district: seller.district || "Sri Lanka",
    mode,
    docType,
    docNumber,
    address,
    idPhotoUrl,
    status: "Pending Admin Approval"
  });

  saveState();

  if (typeof updateSellerProfileInSupabase === "function") {
    updateSellerProfileInSupabase(sellerEmail, {
      verification_status: "Pending Admin Approval"
    });
  }

  pushSellerNotification(sellerEmail, `Verification request (${docType} • ${docNumber}) sent to Admin for approval.`);

  const workspace = document.getElementById("roleWorkspace");
  if (workspace) {
    renderSellerWorkspace(workspace, seller);
    const updatedFb = document.getElementById("verifFeedback");
    if (updatedFb) {
      updatedFb.style.color = "#b45309";
      updatedFb.textContent = `⏳ Verification request sent to Admin! Awaiting Admin approval before product listing unlocks.`;
    }
  }
}

function handleSampleSubmission(event, sellerEmail) {
  event.preventDefault();
  const seller = memoryStore.users[sellerEmail];
  const fb = document.getElementById("sampleFeedback");
  if (!seller) return;

  const itemName = document.getElementById("sampleItemName").value.trim();
  const category = document.getElementById("sampleItemCat").value;
  const trackingNote = document.getElementById("sampleTrackingNote").value.trim();

  const sampleRecord = {
    id: "SMP-" + Math.floor(1000 + Math.random() * 9000),
    sellerEmail,
    shopName: seller.shopName,
    itemName,
    category,
    trackingNote,
    status: "Sample Sent to Admin"
  };

  memoryStore.sampleSubmissions.unshift(sampleRecord);
  saveState();

  event.target.reset();
  if (fb) {
    fb.style.color = "#15803d";
    fb.textContent = `✔ Sample "${itemName}" (${sampleRecord.id}) sent to Admin.`;
  }

  pushSellerNotification(sellerEmail, `Sample #${sampleRecord.id} for "${itemName}" sent to Admin.`);
  refreshSellerSamples(sellerEmail);
  refreshSellerNotifications(sellerEmail);
}

function refreshSellerSamples(sellerEmail) {
  const list = document.getElementById("sellerSamplesList");
  if (!list) return;
  const samples = (memoryStore.sampleSubmissions || []).filter((s) => s.sellerEmail === sellerEmail);
  if (!samples.length) {
    list.innerHTML = `<div style="font-size:0.8rem; color:#64748b;">No sample sent to Admin yet.</div>`;
    return;
  }
  list.innerHTML = samples
    .map(
      (s) => `
      <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:8px 10px; font-size:0.8rem; display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <div><strong>${s.itemName}</strong> (${s.category}) • <span>${s.trackingNote}</span></div>
        <span style="background:#dbeafe; color:#1e3a8a; font-weight:700; padding:2px 8px; border-radius:99px; font-size:0.72rem;">${s.status}</span>
      </div>
    `
    )
    .join("");
}

function handleAdvancedProductSubmit(event, sellerEmail) {
  event.preventDefault();
  const seller = memoryStore.users[sellerEmail];
  const fb = document.getElementById("advProdFeedback");
  if (!seller) return;

  if (seller.verificationStatus !== "Verified") {
    if (fb) {
      fb.style.color = "#dc2626";
      fb.textContent = "Admin must approve your verification request before you can list products.";
    }
    return;
  }

  if (!seller.plan || !SELLER_PLAN_CONFIG[seller.plan] || seller.subscriptionStatus !== "Active") {
    if (fb) {
      fb.style.color = "#dc2626";
      fb.textContent = "Your subscription payment must be submitted and approved by Admin before listing products.";
    }
    return;
  }

  const rule = SELLER_PLAN_CONFIG[seller.plan];
  const mine = memoryStore.products.filter((p) => p.sellerEmail === sellerEmail);
  if (mine.length >= rule.maxItems) {
    if (fb) {
      fb.style.color = "#dc2626";
      fb.textContent = `Plan limit reached (${rule.maxItems} items max on ${seller.plan}). Upgrade your plan to add more.`;
    }
    return;
  }

  const prodName = document.getElementById("advProdName").value.trim();
  const category = document.getElementById("advProdCat").value;
  const price = parseFloat(document.getElementById("advProdPrice").value);
  const weight = document.getElementById("advProdWeight").value.trim();
  const packaging = document.getElementById("advProdPackaging").value;
  const rawDesc = document.getElementById("advProdDesc").value.trim();

  const product = {
    id: Date.now(),
    name: prodName,
    category,
    price,
    weight,
    packaging,
    desc: `${rawDesc} (${weight} • ${packaging})`,
    seller: seller.shopName,
    sellerEmail: seller.email,
    emoji: "🛍️",
    status: "Pending Approval"
  };

  memoryStore.products.unshift(product);
  saveState();

  if (typeof saveProductToSupabase === "function") {
    saveProductToSupabase(product);
  }

  event.target.reset();
  if (fb) {
    fb.style.color = "#15803d";
    fb.textContent = `✔ "${prodName}" submitted for Admin approval (${rule.approval}).`;
  }

  pushSellerNotification(sellerEmail, `Product "${prodName}" submitted under ${seller.plan}.`);

  const workspace = document.getElementById("roleWorkspace");
  if (workspace) {
    renderSellerWorkspace(workspace, seller);
  }
}

function refreshSellerProducts(sellerEmail) {
  const list = document.getElementById("sellerProductList");
  if (!list) return;
  const items = memoryStore.products.filter((p) => p.sellerEmail === sellerEmail);
  if (!items.length) {
    list.innerHTML = `<p style="color:#64748b; font-size:0.88rem;">No products listed yet.</p>`;
    return;
  }
  list.innerHTML = items
    .map(
      (p) => `
      <div style="border:1px solid #e2e8f0; background:#f8fafc; border-radius:10px; padding:12px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <div>
          <strong>${p.name}</strong> <span style="font-size:0.86rem; font-weight:800; color:#0f172a;">($${Number(p.price).toFixed(2)})</span>
          <div style="font-size:0.78rem; color:#475569;">${p.category} ${p.weight ? "• " + p.weight : ""} ${p.packaging ? "• " + p.packaging : ""}</div>
        </div>
        <span style="font-size:0.75rem; font-weight:800; padding:4px 10px; border-radius:99px; background:${p.status === "Approved" ? "#dcfce7" : p.status === "Rejected" ? "#fee2e2" : "#fef3c7"}; color:${p.status === "Approved" ? "#166534" : p.status === "Rejected" ? "#991b1b" : "#92400e"};">
          ${p.status}
        </span>
      </div>
    `
    )
    .join("");
}

function updateSellerOrderStatus(orderId, sellerEmail, newStatus) {
  const order = memoryStore.orders.find((o) => o.id === orderId);
  if (!order) return;
  if (order.status === "Received by Buyer" || order.status === "Cancelled by Buyer") return;

  order.status = newStatus;
  saveState();

  if (typeof updateOrderStatusInSupabase === "function") {
    updateOrderStatusInSupabase(orderId, newStatus);
  }

  pushSellerNotification(sellerEmail, `Order #${orderId} marked as "${newStatus}".`);
  notifyBuyerFromSeller(order.buyerName, orderId, newStatus);
  refreshSellerOrders(sellerEmail);
  refreshSellerNotifications(sellerEmail);
  const seller = memoryStore.users[sellerEmail];
  if (seller) refreshSellerAnalytics(seller);
}

function cancelSellerOrder(orderId, sellerEmail) {
  const order = memoryStore.orders.find((o) => o.id === orderId);
  if (!order) return;
  if (order.status === "Received by Buyer") return;

  const cancelStatus = "Cancelled by Seller";
  order.status = cancelStatus;
  saveState();

  if (typeof updateOrderStatusInSupabase === "function") {
    updateOrderStatusInSupabase(orderId, cancelStatus);
  }

  pushSellerNotification(sellerEmail, `You cancelled Order #${orderId}. Buyer has been notified.`);
  notifyBuyerFromSeller(order.buyerName, orderId, cancelStatus);
  refreshSellerOrders(sellerEmail);
  refreshSellerNotifications(sellerEmail);
  const seller = memoryStore.users[sellerEmail];
  if (seller) refreshSellerAnalytics(seller);
}

function refreshSellerOrders(sellerEmail) {
  const box = document.getElementById("sellerOrdersFeed");
  if (!box) return;
  const seller = memoryStore.users[sellerEmail];
  const shopName = seller ? seller.shopName : "";

  const relevantOrders = (memoryStore.orders || []).filter((o) => {
    if (!shopName) return true;
    const matchShop = o.shopName === shopName;
    const matchItems = o.itemsSummary && o.itemsSummary.includes(shopName);
    return matchShop || matchItems || o.id === "CM-840219";
  });

  if (!relevantOrders.length) {
    box.innerHTML = `<p style="font-size:0.88rem; color:#64748b;">No orders assigned to ${shopName || "your shop"} yet.</p>`;
    return;
  }

  box.innerHTML = relevantOrders
    .map((o) => {
      const isClosed = o.status === "Received by Buyer" || o.status.toLowerCase().includes("cancel");
      return `
        <div style="border:1.5px solid #cbd5e1; background:#f8fafc; border-radius:12px; padding:14px; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px;">
          <div>
            <strong>Order #${o.id}</strong> • Buyer: <strong>${o.buyerName}</strong> (${o.country}) • Total: <strong>$${o.total}</strong>
            <div style="font-size:0.82rem; color:#334155; margin-top:2px;">🏨 ${o.hotel} (${o.room}) • Check-Out: ${o.checkOut}</div>
            ${o.itemsSummary ? `<div style="font-size:0.78rem; color:#0f172a; margin-top:2px;">🧳 ${o.itemsSummary}</div>` : ""}
            <div style="font-size:0.78rem; font-weight:800; color:#0369a1; margin-top:4px;">Status: ${o.status}</div>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${
              !isClosed
                ? `
                  <button type="button" onclick="updateSellerOrderStatus('${o.id}', '${sellerEmail}', 'Packed for Hotel')" style="background:#0284c7; color:#ffffff; border:none; padding:6px 11px; border-radius:7px; font-weight:700; font-size:0.78rem; cursor:pointer;">Pack</button>
                  <button type="button" onclick="updateSellerOrderStatus('${o.id}', '${sellerEmail}', 'Delivered at Reception')" style="background:#15803d; color:#ffffff; border:none; padding:6px 11px; border-radius:7px; font-weight:700; font-size:0.78rem; cursor:pointer;">Delivered</button>
                  <button type="button" onclick="cancelSellerOrder('${o.id}', '${sellerEmail}')" style="background:#dc2626; color:#ffffff; border:none; padding:6px 11px; border-radius:7px; font-weight:700; font-size:0.78rem; cursor:pointer;">Cancel Order</button>
                `
                : `<span style="font-size:0.76rem; font-weight:700; color:#64748b;">Order Closed</span>`
            }
          </div>
        </div>
      `;
    })
    .join("");
}

function refreshSellerNotifications(sellerEmail) {
  const listEl = document.getElementById("sellerNotifList");
  const badgeEl = document.getElementById("sellerNotifBadge");
  const mine = (memoryStore.sellerNotifications || []).filter((n) => n.sellerEmail === sellerEmail);
  const unread = mine.filter((n) => !n.read).length;
  if (badgeEl) badgeEl.textContent = String(unread);
  if (!listEl) return;

  if (!mine.length) {
    listEl.innerHTML = `<div style="font-size:0.82rem; color:#64748b;">No notifications yet.</div>`;
    return;
  }

  listEl.innerHTML = mine
    .slice(0, 8)
    .map(
      (n) => `
      <div style="background:${n.read ? "#f8fafc" : "#fef9c3"}; border:1px solid #e2e8f0; border-radius:8px; padding:8px 10px; font-size:0.82rem; display:flex; justify-content:space-between; gap:8px;">
        <span>${n.read ? "📩" : "🔔"} <strong>${n.text}</strong></span>
        <span style="font-size:0.72rem; color:#64748b; white-space:nowrap;">${n.time || ""}</span>
      </div>
    `
    )
    .join("");
}

function markSellerNotifsRead(sellerEmail) {
  (memoryStore.sellerNotifications || []).forEach((n) => {
    if (n.sellerEmail === sellerEmail) n.read = true;
  });
  saveState();
  refreshSellerNotifications(sellerEmail);
}

function refreshSellerChat(seller) {
  const box = document.getElementById("sellerChatMessages");
  if (!box) return;

  if (typeof buyerChatThreads !== "undefined") {
    const thread = buyerChatThreads[seller.shopName] || [
      { from: "shop", text: `${seller.shopName} chat ready for tourist inquiries.` }
    ];
    box.innerHTML = thread
      .map(
        (m) => `
        <div style="align-self:${m.from === "shop" ? "flex-end" : "flex-start"}; max-width:85%; background:${m.from === "shop" ? "#0f172a" : "#ffffff"}; color:${m.from === "shop" ? "#ffffff" : "#0f172a"}; border:1px solid #cbd5e1; padding:8px 12px; border-radius:10px; font-size:0.84rem;">
          <strong>${m.from === "shop" ? seller.shopName : "Buyer"}:</strong> ${m.text}
        </div>
      `
      )
      .join("");
    box.scrollTop = box.scrollHeight;
  }
}

function sendSellerChatReply(event, sellerEmail) {
  event.preventDefault();
  const seller = memoryStore.users[sellerEmail];
  const input = document.getElementById("sellerChatInput");
  if (!seller || !input) return;
  const text = input.value.trim();
  if (!text) return;

  if (typeof buyerChatThreads !== "undefined") {
    if (!buyerChatThreads[seller.shopName]) {
      buyerChatThreads[seller.shopName] = [];
    }
    buyerChatThreads[seller.shopName].push({ from: "shop", text });
  }

  input.value = "";
  refreshSellerChat(seller);
  pushSellerNotification(sellerEmail, `Sent chat reply: "${text}"`);
  refreshSellerNotifications(sellerEmail);
}
async function loadApprovedProductsFromSupabase() {
  if (!isSupabaseReady()) return null;

  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/products?status=eq.Approved&select=*`,
      {
        method: "GET",
        headers: {
          "apikey": SUPABASE_PUBLISHABLE_KEY,
          "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
        }
      }
    );

    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.error("Approved products load error:", err);
    return null;
  }
}

async function loadBuyerOrdersFromSupabase(buyerName) {
  if (!isSupabaseReady() || !buyerName) return null;

  try {
    const encodedName = encodeURIComponent(buyerName);
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/orders?buyer_name=eq.${encodedName}&select=*`,
      {
        method: "GET",
        headers: {
          "apikey": SUPABASE_PUBLISHABLE_KEY,
          "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
        }
      }
    );

    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.error("Buyer orders load error:", err);
    return null;
  }
}

async function saveOrderToSupabase(orderObj) {
  if (!isSupabaseReady() || !orderObj) return false;

  try {
    const payload = {
      id: orderObj.id,
      buyer_name: orderObj.buyerName,
      country: orderObj.country || "Tourist",
      hotel: orderObj.hotel,
      room: orderObj.room || "Front Desk",
      check_out: orderObj.checkOut,
      shop_name: orderObj.shopName || "Matale Spice Co.",
      payment_method: orderObj.paymentMethod || "International Card (Visa/Master)",
      payment_ref: orderObj.paymentRef || "CARD-PAID",
      payment_status: orderObj.paymentStatus || "Paid Online",
      items_summary: orderObj.itemsSummary || "",
      order_date: orderObj.orderDate || new Date().toISOString().slice(0, 10),
      total: Number(orderObj.total || 0),
      status: orderObj.status || "Scheduled for Hotel Delivery"
    };

    const res = await fetch(`${SUPABASE_URL}/rest/v1/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SUPABASE_PUBLISHABLE_KEY,
        "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
        "Prefer": "return=representation"
      },
      body: JSON.stringify(payload)
    });

    return res.ok;
  } catch (err) {
    console.error("Order save error:", err);
    return false;
  }
}
async function loadAllProductsForAdminFromSupabase() {
  if (!isSupabaseReady()) return null;

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/products?select=*`, {
      method: "GET",
      headers: {
        "apikey": SUPABASE_PUBLISHABLE_KEY,
        "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
      }
    });

    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.error("Admin products load error:", err);
    return null;
  }
}

async function updateProductStatusInSupabase(productId, newStatus) {
  if (!isSupabaseReady() || !productId || !newStatus) return false;

  try {
    const encodedId = encodeURIComponent(productId);
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/products?id=eq.${encodedId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_PUBLISHABLE_KEY,
          "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
          "Prefer": "return=representation"
        },
        body: JSON.stringify({ status: newStatus })
      }
    );

    return res.ok;
  } catch (err) {
    console.error("Product status update error:", err);
    return false;
  }
}

async function loadAllOrdersForAdminFromSupabase() {
  if (!isSupabaseReady()) return null;

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?select=*`, {
      method: "GET",
      headers: {
        "apikey": SUPABASE_PUBLISHABLE_KEY,
        "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
      }
    });

    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.error("Admin orders load error:", err);
    return null;
  }
}
