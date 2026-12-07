const ADMIN_CREDENTIALS = {
  username: "admin",
  email: "admin@ceylonmemo.lk",
  password: "Admin@2026"
};

let isAdminAuthenticated = false;
let activeAdminSessionUser = null;

let adminAnalyticsStartDate = "";
let adminAnalyticsEndDate = "";
let adminChartMetric = "sales"; // "sales" | "commission" | "orders"
let adminChartType = "bar"; // "bar" | "pie"
let adminSellerRequestFilter = "all"; // "all" | "pending" | "approved"
let adminLogCategoryFilter = "all"; // "all" | "verification" | "payment" | "sample" | "product" | "order"
let adminLogSearchQuery = "";

function ensureAdminLogsStore() {
  if (!Array.isArray(memoryStore.adminLogs)) {
    memoryStore.adminLogs = [];
  }
}

function recordAdminLog(category, action, target, details = "", actorEmail = ADMIN_CREDENTIALS.email) {
  ensureAdminLogsStore();
  const now = new Date();
  memoryStore.adminLogs.unshift({
    id: "LOG-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
    timestamp: now.toLocaleString(),
    dateIso: now.toISOString().slice(0, 10),
    actor: actorEmail,
    category,
    action,
    target,
    details
  });
  if (typeof saveState === "function") {
    saveState();
  }
}

function ensureAdminStoreExtensions() {
  if (!Array.isArray(memoryStore.sellerVerifications)) {
    memoryStore.sellerVerifications = [];
  }
  if (!Array.isArray(memoryStore.subscriptionPayments)) {
    memoryStore.subscriptionPayments = [];
  }
  if (!Array.isArray(memoryStore.sampleSubmissions)) {
    memoryStore.sampleSubmissions = [];
  }
  if (!Array.isArray(memoryStore.sellerNotifications)) {
    memoryStore.sellerNotifications = [];
  }
  if (!Array.isArray(memoryStore.buyerNotifications)) {
    memoryStore.buyerNotifications = [];
  }
  if (!Array.isArray(memoryStore.products)) {
    memoryStore.products = [];
  }
  if (!Array.isArray(memoryStore.orders)) {
    memoryStore.orders = [];
  }
  if (!memoryStore.users || typeof memoryStore.users !== "object") {
    memoryStore.users = {};
  }
  ensureAdminLogsStore();

  if (!adminAnalyticsStartDate || !adminAnalyticsEndDate) {
    const today = new Date();
    const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    adminAnalyticsStartDate = firstOfMonth.toISOString().slice(0, 10);
    adminAnalyticsEndDate = today.toISOString().slice(0, 10);
  }
}

function renderAdminLoginScreen(container, errorMessage = "") {
  container.innerHTML = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; min-height: 100vh; background: #0f172a; display: flex; align-items: center; justify-content: center; padding: 20px; color: #0f172a;">
      <div style="background: #ffffff; border: 2px solid #eab308; border-radius: 16px; max-width: 420px; width: 100%; padding: 26px; box-shadow: 0 20px 50px rgba(0,0,0,0.35);">
        <div style="font-size: 1.45rem; font-weight: 800; margin-bottom: 6px;">
          <span style="color: #713f12;">Ceylon</span><span style="color: #f59e0b;">Memo</span>
          <span style="font-size: 0.75rem; background: #fef3c7; color: #92400e; padding: 3px 9px; border-radius: 99px; margin-left: 6px;">Admin Login</span>
        </div>
        <p style="font-size: 0.84rem; color: #475569; margin: 0 0 16px 0;">
          Enter your Admin username/email and password to continue.
        </p>

        ${
          errorMessage
            ? `<div style="background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; border-radius: 8px; padding: 9px 12px; font-size: 0.82rem; font-weight: 700; margin-bottom: 12px;">${errorMessage}</div>`
            : ""
        }

        <form onsubmit="handleAdminLoginSubmit(event)">
          <div style="margin-bottom: 12px;">
            <label style="display: block; font-size: 0.78rem; font-weight: 700; margin-bottom: 4px;">Admin Username or Email *</label>
            <input type="text" id="adminLoginUser" placeholder="admin" required style="width: 100%; padding: 9px 11px; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; font-size: 0.88rem; box-sizing: border-box;" />
          </div>
          <div style="margin-bottom: 16px;">
            <label style="display: block; font-size: 0.78rem; font-weight: 700; margin-bottom: 4px;">Password *</label>
            <input type="password" id="adminLoginPass" placeholder="••••••••" required style="width: 100%; padding: 9px 11px; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; font-size: 0.88rem; box-sizing: border-box;" />
          </div>
          <button type="submit" style="width: 100%; background: #0f172a; color: #ffffff; border: none; padding: 10px 14px; border-radius: 9px; font-weight: 700; font-size: 0.88rem; cursor: pointer;">
            Login to Admin Workspace
          </button>
        </form>

        <div style="margin-top: 14px; padding-top: 12px; border-top: 1px dashed #cbd5e1; font-size: 0.76rem; color: #64748b;">
          <div><strong>Username:</strong> <code>${ADMIN_CREDENTIALS.username}</code> (or <code>${ADMIN_CREDENTIALS.email}</code>)</div>
          <div><strong>Password:</strong> <code>${ADMIN_CREDENTIALS.password}</code></div>
        </div>
      </div>
    </div>
  `;
}

async function handleAdminLoginSubmit(event) {
  event.preventDefault();
  if (typeof loadState === "function") {
    loadState();
  }
  ensureAdminStoreExtensions();

  const inputUser = (document.getElementById("adminLoginUser")?.value || "").trim().toLowerCase();
  const inputPass = document.getElementById("adminLoginPass")?.value || "";

  const validUser =
    inputUser === ADMIN_CREDENTIALS.username.toLowerCase() ||
    inputUser === ADMIN_CREDENTIALS.email.toLowerCase();
  const validPass = inputPass === ADMIN_CREDENTIALS.password;

  const container = document.getElementById("roleWorkspace");

  if (!validUser || !validPass) {
    recordAdminLog(
      "verification",
      "Failed Admin Login Attempt",
      inputUser || "unknown",
      "Invalid username or password",
      inputUser || "unknown"
    );
    if (container) {
      renderAdminLoginScreen(container, "Invalid admin username/email or password.");
    }
    return;
  }

  isAdminAuthenticated = true;
  activeAdminSessionUser = {
    name: "Platform Admin",
    email: ADMIN_CREDENTIALS.email,
    role: "admin"
  };

  recordAdminLog(
    "verification",
    "Admin Logged In",
    ADMIN_CREDENTIALS.email,
    "Authenticated into Admin Workspace",
    ADMIN_CREDENTIALS.email
  );

  if (container) {
    await renderAdminWorkspace(container, activeAdminSessionUser);
  }
}

function logoutAdminSession() {
  if (isAdminAuthenticated) {
    recordAdminLog(
      "verification",
      "Admin Logged Out",
      activeAdminSessionUser?.email || ADMIN_CREDENTIALS.email,
      "Admin session closed",
      activeAdminSessionUser?.email || ADMIN_CREDENTIALS.email
    );
  }
  isAdminAuthenticated = false;
  activeAdminSessionUser = null;
  if (typeof returnToLanding === "function") {
    returnToLanding();
  }
}

function pushAdminSellerNotification(sellerEmail, text) {
  if (!sellerEmail) return;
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
}

function pushAdminBuyerNotification(buyerName, orderId, statusText) {
  if (!buyerName) return;
  if (!Array.isArray(memoryStore.buyerNotifications)) {
    memoryStore.buyerNotifications = [];
  }
  memoryStore.buyerNotifications.unshift({
    id: "NOTIF-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
    buyerName,
    orderId,
    status: statusText,
    message: `CeylonMemo Admin updated Order #${orderId} -> "${statusText}".`,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    read: false
  });
}

function getSellerCommissionRateForOrder(order) {
  const users = Object.values(memoryStore.users || {});
  const matchedSeller = users.find(
    (u) =>
      u.role === "seller" &&
      ((order.shopName && u.shopName === order.shopName) ||
        (order.itemsSummary && u.shopName && order.itemsSummary.includes(u.shopName)))
  );
  if (matchedSeller && matchedSeller.plan === "Diamond Shop") return 0.15;
  if (matchedSeller && matchedSeller.plan === "Gold Shop") return 0.12;
  if (matchedSeller && matchedSeller.plan === "Mini Shop") return 0.10;
  return 0.10;
}

function getAdminAnalyticsData() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const orders = Array.isArray(memoryStore.orders) ? memoryStore.orders : [];

  const filteredOrders = orders.filter((o) => {
    const d = o.orderDate || todayStr;
    if (adminAnalyticsStartDate && d < adminAnalyticsStartDate) return false;
    if (adminAnalyticsEndDate && d > adminAnalyticsEndDate) return false;
    return true;
  });

  const validOrders = filteredOrders.filter(
    (o) => !o.status || !o.status.toLowerCase().includes("cancel")
  );

  const grossSales = validOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const commissionEarned = validOrders.reduce(
    (sum, o) => sum + Number(o.total || 0) * getSellerCommissionRateForOrder(o),
    0
  );

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthlyStats = monthNames.map((m) => ({
    month: m,
    sales: 0,
    commission: 0,
    orders: 0
  }));

  validOrders.forEach((o) => {
    const dStr = o.orderDate || todayStr;
    const parsedMonth = new Date(dStr + "T00:00:00").getMonth();
    const mIdx = Number.isNaN(parsedMonth) ? new Date().getMonth() : parsedMonth;
    const g = Number(o.total || 0);
    monthlyStats[mIdx].sales += g;
    monthlyStats[mIdx].commission += g * getSellerCommissionRateForOrder(o);
    monthlyStats[mIdx].orders += 1;
  });

  const pendingVerifications = (memoryStore.sellerVerifications || []).filter(
    (v) => v.status === "Pending Admin Approval"
  ).length;
  const pendingPayments = (memoryStore.subscriptionPayments || []).filter(
    (p) => p.status === "Pending Admin Approval"
  ).length;
  const pendingProducts = (memoryStore.products || []).filter(
    (p) => p.status !== "Approved" && p.status !== "Rejected"
  ).length;
  const sellersCount = Object.values(memoryStore.users || {}).filter((u) => u.role === "seller").length;

  return {
    filteredOrders,
    validOrders,
    grossSales,
    commissionEarned,
    monthlyStats,
    pendingVerifications,
    pendingPayments,
    pendingProducts,
    sellersCount
  };
}

function renderAdminLogsSectionHtml() {
  return `
    <section id="adminLogsSection" style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 16px; padding: 22px; box-shadow: 0 6px 18px rgba(15,23,42,0.05);">
      <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px;">
        <div>
          <h2 style="font-size: 1.22rem; margin: 0;">📜 Admin Audit & Activity Logs</h2>
          <p style="font-size: 0.82rem; color: #475569; margin: 4px 0 0 0;">Chronological record of admin logins, approvals, rejections, sample checks, and order updates.</p>
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
          <button type="button" onclick="exportAdminLogsCsv()" style="background: #15803d; color: #ffffff; border: none; padding: 7px 13px; border-radius: 8px; font-weight: 700; font-size: 0.8rem; cursor: pointer;">📥 Export Logs CSV</button>
          <button type="button" onclick="exportAdminLogsJson()" style="background: #0369a1; color: #ffffff; border: none; padding: 7px 13px; border-radius: 8px; font-weight: 700; font-size: 0.8rem; cursor: pointer;">📄 Export Logs JSON</button>
        </div>
      </div>

      <div style="display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 10px 12px;">
        <select id="adminLogCategorySelect" onchange="setAdminLogCategoryFilter(this.value)" style="padding: 7px 10px; border: 1px solid #94a3b8; border-radius: 8px; background: #ffffff; font-size: 0.82rem; font-weight: 700;">
          <option value="all" ${adminLogCategoryFilter === "all" ? "selected" : ""}>All Categories</option>
          <option value="verification" ${adminLogCategoryFilter === "verification" ? "selected" : ""}>Seller Verifications & Auth</option>
          <option value="payment" ${adminLogCategoryFilter === "payment" ? "selected" : ""}>Subscription Payments</option>
          <option value="sample" ${adminLogCategoryFilter === "sample" ? "selected" : ""}>Sample Submissions</option>
          <option value="product" ${adminLogCategoryFilter === "product" ? "selected" : ""}>Product Listings</option>
          <option value="order" ${adminLogCategoryFilter === "order" ? "selected" : ""}>Hotel Orders</option>
        </select>
        <input type="text" id="adminLogSearchInput" value="${adminLogSearchQuery}" oninput="setAdminLogSearchQuery(this.value)" placeholder="Search shop, order ID, reference, action..." style="flex: 1; min-width: 210px; padding: 7px 10px; border: 1px solid #94a3b8; border-radius: 8px; background: #ffffff; font-size: 0.84rem;" />
      </div>

      <div style="overflow-x: auto; border: 1px solid #e2e8f0; border-radius: 12px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 0.82rem; text-align: left;">
          <thead style="background: #f1f5f9; color: #0f172a;">
            <tr>
              <th style="padding: 10px 12px; border-bottom: 1px solid #cbd5e1;">Timestamp</th>
              <th style="padding: 10px 12px; border-bottom: 1px solid #cbd5e1;">Category</th>
              <th style="padding: 10px 12px; border-bottom: 1px solid #cbd5e1;">Action</th>
              <th style="padding: 10px 12px; border-bottom: 1px solid #cbd5e1;">Target</th>
              <th style="padding: 10px 12px; border-bottom: 1px solid #cbd5e1;">Details</th>
              <th style="padding: 10px 12px; border-bottom: 1px solid #cbd5e1;">Admin</th>
            </tr>
          </thead>
          <tbody id="adminLogsTableBody"></tbody>
        </table>
      </div>
    </section>
  `;
}

async function renderAdminWorkspace(container, adminUser) {
  if (typeof loadState === "function") {
    loadState();
  }
  ensureAdminStoreExtensions();

  if (!isAdminAuthenticated && (!adminUser || adminUser.role !== "admin")) {
    renderAdminLoginScreen(container);
    return;
  }

  isAdminAuthenticated = true;
  const currentAdmin = adminUser || activeAdminSessionUser || {
    name: "Platform Admin",
    email: ADMIN_CREDENTIALS.email,
    role: "admin"
  };

  // Render Admin UI immediately so screen is never blank
  container.innerHTML = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; min-height: 100vh; background: #f8fafc;">
      <header style="background: #0f172a; color: #f8fafc; border-bottom: 2px solid #eab308; padding: 14px 4%; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; position: sticky; top: 0; z-index: 60;">
        <div style="font-size: 1.38rem; font-weight: 800; display: flex; align-items: center; flex-wrap: wrap; gap: 8px;">
          <span>
            <span style="color: #fef08a;">Ceylon</span><span style="color: #f59e0b;">Memo</span>
          </span>
          <span style="font-size: 0.74rem; background: #1e293b; color: #fef08a; border: 1px solid #eab308; padding: 3px 10px; border-radius: 99px;">🛡️ Admin Control Center</span>
        </div>
        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <button type="button" onclick="scrollAdminTo('adminAnalyticsSection')" style="background:#1e293b; color:#f8fafc; border:1px solid #475569; padding:6px 12px; border-radius:99px; font-weight:700; font-size:0.8rem; cursor:pointer;">📊 Analytics</button>
          <button type="button" onclick="scrollAdminTo('adminVerificationsSection')" style="background:#1e293b; color:#fef08a; border:1px solid #eab308; padding:6px 12px; border-radius:99px; font-weight:700; font-size:0.8rem; cursor:pointer;">🪪 Seller Requests (<span id="adminVerifBadge">0</span>)</button>
          <button type="button" onclick="scrollAdminTo('adminPaymentsSection')" style="background:#1e293b; color:#93c5fd; border:1px solid #3b82f6; padding:6px 12px; border-radius:99px; font-weight:700; font-size:0.8rem; cursor:pointer;">💳 Payments (<span id="adminPayBadge">0</span>)</button>
          <button type="button" onclick="scrollAdminTo('adminLogsSection')" style="background:#1e293b; color:#e2e8f0; border:1px solid #64748b; padding:6px 12px; border-radius:99px; font-weight:700; font-size:0.8rem; cursor:pointer;">📜 Logs</button>
          <button type="button" onclick="logoutAdminSession()" style="background: #ffffff; color: #0f172a; border: none; padding: 6px 14px; border-radius: 99px; font-weight: 700; font-size: 0.82rem; cursor: pointer;">Logout</button>
        </div>
      </header>

      <section style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 65%, #334155 100%); color: #ffffff; padding: 26px 4%; border-bottom: 3px solid #eab308;">
        <div style="max-width: 1200px; margin: 0 auto; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 14px;">
          <div>
            <span style="background: #fef08a; color: #422006; padding: 4px 12px; border-radius: 99px; font-size: 0.75rem; font-weight: 800;">OPERATIONS & GOVERNANCE</span>
            <h1 style="font-size: 1.72rem; margin: 10px 0 6px 0;">CeylonMemo Administrator Workspace</h1>
            <p style="font-size: 0.88rem; color: #cbd5e1; margin: 0;">Signed in as <strong>${currentAdmin.name}</strong> (${currentAdmin.email}) • Review seller verification documents, approve subscription payments, inspect samples, and track marketplace performance.</p>
          </div>
        </div>
      </section>

      <main style="padding: 26px 4%; max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px;">

        <!-- ANALYTICS & EXPORT SUITE -->
        <section id="adminAnalyticsSection" style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 16px; padding: 22px; box-shadow: 0 6px 18px rgba(15,23,42,0.05);">
          <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px;">
            <div>
              <h2 style="font-size: 1.25rem; margin: 0;">📊 Platform Analytics & Revenue Insights</h2>
              <p style="font-size: 0.82rem; color: #475569; margin: 4px 0 0 0;">Live figures from orders, commission tiers, seller verification queues, and product listings.</p>
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 8px;">
              <button type="button" onclick="exportAdminReportCsv()" style="background: #15803d; color: #ffffff; border: none; padding: 8px 14px; border-radius: 9px; font-weight: 700; font-size: 0.82rem; cursor: pointer;">📥 Export CSV</button>
              <button type="button" onclick="exportAdminReportJson()" style="background: #0369a1; color: #ffffff; border: none; padding: 8px 14px; border-radius: 9px; font-weight: 700; font-size: 0.82rem; cursor: pointer;">📄 Export JSON</button>
              <button type="button" onclick="printAdminAnalyticsReport()" style="background: #0f172a; color: #ffffff; border: none; padding: 8px 14px; border-radius: 9px; font-weight: 700; font-size: 0.82rem; cursor: pointer;">🖨️ Print Report</button>
            </div>
          </div>

          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px 14px; display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; margin-bottom: 18px;">
            <div>
              <label style="display: block; font-size: 0.75rem; font-weight: 700; color: #334155; margin-bottom: 3px;">📅 Start Date</label>
              <input type="date" id="adminStartDate" value="${adminAnalyticsStartDate}" style="padding: 7px 10px; border: 1px solid #94a3b8; border-radius: 8px; background: #ffffff; font-size: 0.84rem;" />
            </div>
            <div>
              <label style="display: block; font-size: 0.75rem; font-weight: 700; color: #334155; margin-bottom: 3px;">📅 End Date</label>
              <input type="date" id="adminEndDate" value="${adminAnalyticsEndDate}" style="padding: 7px 10px; border: 1px solid #94a3b8; border-radius: 8px; background: #ffffff; font-size: 0.84rem;" />
            </div>
            <button type="button" onclick="applyAdminAnalyticsPeriod()" style="background: #0f172a; color: #ffffff; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 700; font-size: 0.84rem; cursor: pointer;">Apply Filter</button>
            <button type="button" onclick="resetAdminAnalyticsAllTime()" style="background: #e2e8f0; color: #0f172a; border: none; padding: 8px 14px; border-radius: 8px; font-weight: 700; font-size: 0.84rem; cursor: pointer;">All Dates</button>
          </div>

          <div id="adminAnalyticsKpis" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; margin-bottom: 20px;"></div>

          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 16px;">
            <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 14px;">
              <div>
                <h3 style="font-size: 1rem; margin: 0;">📈 Monthly Performance Visualizer</h3>
                <span style="font-size: 0.78rem; color: #475569;">Toggle metric and chart type across months.</span>
              </div>
              <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                <button type="button" onclick="setAdminChartMetric('sales')" style="padding: 6px 12px; border-radius: 8px; border: 1px solid #0284c7; font-weight: 700; font-size: 0.78rem; cursor: pointer; background: ${adminChartMetric === "sales" ? "#0284c7" : "#ffffff"}; color: ${adminChartMetric === "sales" ? "#ffffff" : "#0284c7"};">Gross Sales ($)</button>
                <button type="button" onclick="setAdminChartMetric('commission')" style="padding: 6px 12px; border-radius: 8px; border: 1px solid #15803d; font-weight: 700; font-size: 0.78rem; cursor: pointer; background: ${adminChartMetric === "commission" ? "#15803d" : "#ffffff"}; color: ${adminChartMetric === "commission" ? "#ffffff" : "#15803d"};">Commission ($)</button>
                <button type="button" onclick="setAdminChartMetric('orders')" style="padding: 6px 12px; border-radius: 8px; border: 1px solid #7c3aed; font-weight: 700; font-size: 0.78rem; cursor: pointer; background: ${adminChartMetric === "orders" ? "#7c3aed" : "#ffffff"}; color: ${adminChartMetric === "orders" ? "#ffffff" : "#7c3aed"};">Orders</button>
                <button type="button" onclick="setAdminChartType('bar')" style="padding: 6px 11px; border-radius: 8px; border: 1px solid #334155; font-weight: 700; font-size: 0.78rem; cursor: pointer; background: ${adminChartType === "bar" ? "#0f172a" : "#ffffff"}; color: ${adminChartType === "bar" ? "#ffffff" : "#0f172a"};">📊 Bar</button>
                <button type="button" onclick="setAdminChartType('pie')" style="padding: 6px 11px; border-radius: 8px; border: 1px solid #334155; font-weight: 700; font-size: 0.78rem; cursor: pointer; background: ${adminChartType === "pie" ? "#0f172a" : "#ffffff"}; color: ${adminChartType === "pie" ? "#ffffff" : "#0f172a"};">🥧 Pie</button>
              </div>
            </div>
            <div id="adminDynamicChartCanvas"></div>
          </div>
        </section>

        <!-- SELLER VERIFICATION REQUESTS -->
        <section id="adminVerificationsSection" style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 16px; padding: 22px; box-shadow: 0 6px 18px rgba(15,23,42,0.05);">
          <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 14px;">
            <div>
              <h2 style="font-size: 1.22rem; margin: 0;">🪪 Seller Verification Requests</h2>
              <p style="font-size: 0.82rem; color: #475569; margin: 4px 0 0 0;">Inspect submitted ID/License/Passport details, workshop addresses, and documents before approving sellers.</p>
            </div>
            <div style="display: flex; gap: 6px; flex-wrap: wrap;">
              <button type="button" onclick="setAdminSellerRequestFilter('all')" style="padding: 6px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-weight: 700; font-size: 0.78rem; cursor: pointer; background: ${adminSellerRequestFilter === "all" ? "#0f172a" : "#ffffff"}; color: ${adminSellerRequestFilter === "all" ? "#ffffff" : "#0f172a"};">All</button>
              <button type="button" onclick="setAdminSellerRequestFilter('pending')" style="padding: 6px 12px; border-radius: 8px; border: 1px solid #f59e0b; font-weight: 700; font-size: 0.78rem; cursor: pointer; background: ${adminSellerRequestFilter === "pending" ? "#b45309" : "#ffffff"}; color: ${adminSellerRequestFilter === "pending" ? "#ffffff" : "#b45309"};">Pending</button>
              <button type="button" onclick="setAdminSellerRequestFilter('approved')" style="padding: 6px 12px; border-radius: 8px; border: 1px solid #16a34a; font-weight: 700; font-size: 0.78rem; cursor: pointer; background: ${adminSellerRequestFilter === "approved" ? "#15803d" : "#ffffff"}; color: ${adminSellerRequestFilter === "approved" ? "#ffffff" : "#15803d"};">Verified</button>
            </div>
          </div>
          <div id="adminVerificationList" style="display: flex; flex-direction: column; gap: 12px;"></div>
        </section>

        <!-- SUBSCRIPTION PAYMENT APPROVALS -->
        <section id="adminPaymentsSection" style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 16px; padding: 22px; box-shadow: 0 6px 18px rgba(15,23,42,0.05);">
          <h2 style="font-size: 1.22rem; margin: 0 0 4px 0;">💳 Subscription Payment Approvals</h2>
          <p style="font-size: 0.82rem; color: #475569; margin: 0 0 14px 0;">Approve or reject seller subscription payments to activate Mini, Gold, or Diamond shop tiers.</p>
          <div id="adminSubscriptionPaymentsList" style="display: flex; flex-direction: column; gap: 10px;"></div>
        </section>

        <!-- SAMPLES & PRODUCT LISTING APPROVALS -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 22px;">
          <section id="adminSamplesSection" style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 16px; padding: 20px;">
            <h3 style="font-size: 1.12rem; margin: 0 0 4px 0;">🧪 Seller Sample Submissions</h3>
            <p style="font-size: 0.8rem; color: #475569; margin: 0 0 12px 0;">Review physical/courier samples dispatched by sellers.</p>
            <div id="adminSamplesList" style="display: flex; flex-direction: column; gap: 10px;"></div>
          </section>

          <section id="adminProductsSection" style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 16px; padding: 20px;">
            <h3 style="font-size: 1.12rem; margin: 0 0 4px 0;">🛍️ Product Listing Approvals</h3>
            <p style="font-size: 0.8rem; color: #475569; margin: 0 0 12px 0;">Approve or reject souvenir listings submitted by verified sellers.</p>
            <div id="adminProductsList" style="display: flex; flex-direction: column; gap: 10px;"></div>
          </section>
        </div>

        <!-- TOURIST HOTEL ORDERS -->
        <section id="adminOrdersSection" style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 16px; padding: 22px;">
          <h3 style="font-size: 1.15rem; margin: 0 0 4px 0;">🏨 Tourist Hotel Orders Overview</h3>
          <p style="font-size: 0.8rem; color: #475569; margin: 0 0 12px 0;">Track hotel deliveries and advance order status without cancelling orders.</p>
          <div id="adminOrdersList" style="display: flex; flex-direction: column; gap: 10px;"></div>
        </section>

        <!-- ADMIN ACTIVITY LOGS -->
        ${renderAdminLogsSectionHtml()}

      </main>
    </div>
  `;

  refreshAdminAll();

  // Sync latest products & orders from Supabase safely in background
  try {
    if (typeof loadAllProductsForAdminFromSupabase === "function") {
      const remoteProducts = await loadAllProductsForAdminFromSupabase();
      if (Array.isArray(remoteProducts) && remoteProducts.length > 0) {
        const mappedProducts = remoteProducts.map((rp) => ({
          id: rp.id || Date.now() + Math.random(),
          name: rp.name,
          category: rp.category,
          price: Number(rp.price || 0),
          weight: rp.weight || "",
          packaging: rp.packaging || "",
          desc: rp.description || "",
          seller: rp.seller_name || "CeylonMemo Shop",
          sellerEmail: rp.seller_email || "",
          emoji: "🛍️",
          status: rp.status || "Pending Approval"
        }));
        const remoteIds = new Set(mappedProducts.map((m) => String(m.id)));
        const remainingProducts = (memoryStore.products || []).filter((ep) => !remoteIds.has(String(ep.id)));
        memoryStore.products = [...mappedProducts, ...remainingProducts];
      }
    }

    if (typeof loadAllOrdersForAdminFromSupabase === "function") {
      const remoteOrders = await loadAllOrdersForAdminFromSupabase();
      if (Array.isArray(remoteOrders) && remoteOrders.length > 0) {
        const mappedOrders = remoteOrders.map((ro) => ({
          id: ro.id,
          buyerName: ro.buyer_name || "Tourist",
          country: ro.country || "Tourist",
          hotel: ro.hotel || "",
          room: ro.room || "Front Desk",
          checkOut: ro.check_out || "",
          shopName: ro.shop_name || "Matale Spice Co.",
          paymentMethod: ro.payment_method || "International Card (Visa/Master)",
          paymentRef: ro.payment_ref || "CARD-PAID",
          paymentStatus: ro.payment_status || "Paid Online",
          itemsSummary: ro.items_summary || "",
          orderDate: ro.order_date || new Date().toISOString().slice(0, 10),
          total: Number(ro.total || 0).toFixed(2),
          status: ro.status || "Scheduled for Hotel Delivery",
          receivedByBuyer: ro.status === "Received by Buyer"
        }));
        const remoteOrderIds = new Set(mappedOrders.map((m) => String(m.id)));
        const remainingOrders = (memoryStore.orders || []).filter((eo) => !remoteOrderIds.has(String(eo.id)));
        memoryStore.orders = [...mappedOrders, ...remainingOrders];
      }
    }

    if (typeof saveState === "function") {
      saveState();
    }
    refreshAdminAll();
  } catch (err) {
    console.error("Admin Supabase sync error:", err);
  }
}

function refreshAdminAll() {
  refreshAdminAnalytics();
  refreshAdminVerifications();
  refreshAdminSubscriptionPayments();
  refreshAdminSamples();
  refreshAdminProducts();
  refreshAdminOrders();
  refreshAdminLogs();

  const verBadge = document.getElementById("adminVerifBadge");
  const payBadge = document.getElementById("adminPayBadge");
  const data = getAdminAnalyticsData();
  if (verBadge) verBadge.textContent = String(data.pendingVerifications);
  if (payBadge) payBadge.textContent = String(data.pendingPayments);
}

function refreshAdminAnalytics() {
  const kpiBox = document.getElementById("adminAnalyticsKpis");
  const chartBox = document.getElementById("adminDynamicChartCanvas");
  if (!kpiBox || !chartBox) return;

  const data = getAdminAnalyticsData();

  kpiBox.innerHTML = `
    <div style="background:#eff6ff; border:1.5px solid #93c5fd; border-radius:12px; padding:14px;">
      <div style="font-size:0.75rem; font-weight:700; color:#1e3a8a;">💵 Period Gross Sales</div>
      <div style="font-size:1.45rem; font-weight:900; color:#1d4ed8; margin:4px 0;">$${data.grossSales.toFixed(2)}</div>
      <div style="font-size:0.74rem; color:#475569;">${data.validOrders.length} active order(s)</div>
    </div>
    <div style="background:#f0fdf4; border:1.5px solid #86efac; border-radius:12px; padding:14px;">
      <div style="font-size:0.75rem; font-weight:700; color:#166534;">🏦 Commission Revenue</div>
      <div style="font-size:1.45rem; font-weight:900; color:#15803d; margin:4px 0;">$${data.commissionEarned.toFixed(2)}</div>
      <div style="font-size:0.74rem; color:#3f6251;">From ${data.sellersCount} seller account(s)</div>
    </div>
    <div style="background:#fefce8; border:1.5px solid #facc15; border-radius:12px; padding:14px;">
      <div style="font-size:0.75rem; font-weight:700; color:#854d0e;">🪪 Pending Verifications</div>
      <div style="font-size:1.45rem; font-weight:900; color:#713f12; margin:4px 0;">${data.pendingVerifications}</div>
      <div style="font-size:0.74rem; color:#78716c;">${data.pendingPayments} payment(s) awaiting review</div>
    </div>
    <div style="background:#fdf4ff; border:1.5px solid #e879f9; border-radius:12px; padding:14px;">
      <div style="font-size:0.75rem; font-weight:700; color:#86198f;">🛍️ Pending Products</div>
      <div style="font-size:1.45rem; font-weight:900; color:#701a75; margin:4px 0;">${data.pendingProducts}</div>
      <div style="font-size:0.74rem; color:#86198f;">Total items: ${(memoryStore.products || []).length}</div>
    </div>
  `;

  const metricMeta = {
    sales: { title: "Monthly Gross Sales ($)", color: "#0284c7" },
    commission: { title: "Monthly Platform Commission ($)", color: "#15803d" },
    orders: { title: "Monthly Active Orders", color: "#7c3aed" }
  };
  const mInfo = metricMeta[adminChartMetric] || metricMeta.sales;

  const nonZero = data.monthlyStats.filter((m) => m[adminChartMetric] > 0);
  const series = nonZero.length
    ? nonZero
    : data.monthlyStats.slice(Math.max(0, new Date().getMonth() - 3), new Date().getMonth() + 1);
  const maxVal = Math.max(...series.map((s) => s[adminChartMetric]), 1);

  if (adminChartType === "bar") {
    chartBox.innerHTML = `
      <div style="font-size:0.84rem; font-weight:800; color:#0f172a; margin-bottom:10px;">${mInfo.title} (Bar Graph)</div>
      <div style="display:flex; flex-direction:column; gap:10px;">
        ${series
          .map((row) => {
            const val = row[adminChartMetric];
            const pct = val > 0 ? Math.max(8, Math.round((val / maxVal) * 100)) : 2;
            const labelVal = adminChartMetric === "orders" ? String(val) : `$${Number(val).toFixed(2)}`;
            return `
              <div>
                <div style="display:flex; justify-content:space-between; font-size:0.8rem; font-weight:700; color:#334155; margin-bottom:3px;">
                  <span>${row.month}</span>
                  <span>${labelVal}</span>
                </div>
                <div style="background:#e2e8f0; height:15px; border-radius:99px; overflow:hidden;">
                  <div style="width:${pct}%; height:100%; background:${mInfo.color}; border-radius:99px;"></div>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  } else {
    const totalVal = series.reduce((acc, r) => acc + r[adminChartMetric], 0);
    const first = series[0] || { month: "Current", [adminChartMetric]: 0 };
    const pct = totalVal > 0 ? Math.round((first[adminChartMetric] / totalVal) * 100) : 0;
    const radius = 38;
    const circ = 2 * Math.PI * radius;
    const dash = (pct / 100) * circ;

    chartBox.innerHTML = `
      <div style="font-size:0.84rem; font-weight:800; color:#0f172a; margin-bottom:10px;">${mInfo.title} (Pie Breakdown)</div>
      <div style="display:flex; align-items:center; gap:18px; flex-wrap:wrap;">
        <svg viewBox="0 0 110 110" width="110" height="110">
          <circle cx="55" cy="55" r="${radius}" fill="none" stroke="#e2e8f0" stroke-width="18"/>
          <circle cx="55" cy="55" r="${radius}" fill="none" stroke="${mInfo.color}" stroke-width="18"
            stroke-dasharray="${dash} ${circ}" transform="rotate(-90 55 55)"/>
          <text x="55" y="59" text-anchor="middle" font-size="13" font-weight="bold" fill="#0f172a">${pct}%</text>
        </svg>
        <div style="display:flex; flex-direction:column; gap:5px; font-size:0.82rem; color:#334155;">
          ${series
            .map((r) => {
              const v = adminChartMetric === "orders" ? String(r[adminChartMetric]) : `$${Number(r[adminChartMetric]).toFixed(2)}`;
              return `<div>• <strong>${r.month}:</strong> ${v}</div>`;
            })
            .join("")}
        </div>
      </div>
    `;
  }
}

function setAdminChartMetric(metric) {
  adminChartMetric = metric;
  refreshAdminAnalytics();
}

function setAdminChartType(type) {
  adminChartType = type;
  refreshAdminAnalytics();
}

function applyAdminAnalyticsPeriod() {
  const sEl = document.getElementById("adminStartDate");
  const eEl = document.getElementById("adminEndDate");
  if (sEl) adminAnalyticsStartDate = sEl.value;
  if (eEl) adminAnalyticsEndDate = eEl.value;
  refreshAdminAnalytics();
}

function resetAdminAnalyticsAllTime() {
  adminAnalyticsStartDate = "";
  adminAnalyticsEndDate = "";
  const sEl = document.getElementById("adminStartDate");
  const eEl = document.getElementById("adminEndDate");
  if (sEl) sEl.value = "";
  if (eEl) eEl.value = "";
  refreshAdminAnalytics();
}

async function setAdminSellerRequestFilter(filterVal) {
  adminSellerRequestFilter = filterVal;
  const workspace = document.getElementById("roleWorkspace");
  if (workspace) {
    await renderAdminWorkspace(workspace, activeAdminSessionUser);
  }
}

function refreshAdminVerifications() {
  const box = document.getElementById("adminVerificationList");
  if (!box) return;

  let list = Array.isArray(memoryStore.sellerVerifications) ? memoryStore.sellerVerifications : [];
  if (adminSellerRequestFilter === "pending") {
    list = list.filter((v) => v.status === "Pending Admin Approval");
  } else if (adminSellerRequestFilter === "approved") {
    list = list.filter((v) => v.status === "Verified" || v.status === "Approved");
  }

  if (!list.length) {
    box.innerHTML = `<p style="font-size:0.86rem; color:#64748b; margin:0;">No seller verification requests found for this filter.</p>`;
    return;
  }

  box.innerHTML = list
    .map((req) => {
      const isApproved = req.status === "Verified" || req.status === "Approved";
      const isRejected = req.status === "Rejected";
      const badgeBg = isApproved ? "#dcfce7" : isRejected ? "#fee2e2" : "#fef3c7";
      const badgeColor = isApproved ? "#166534" : isRejected ? "#991b1b" : "#92400e";

      return `
        <div style="border:1.5px solid #cbd5e1; background:#f8fafc; border-radius:12px; padding:16px; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-start; gap:14px;">
          <div style="display:flex; gap:14px; flex-wrap:wrap; align-items:flex-start; flex:1; min-width:260px;">
            ${
              req.idPhotoUrl
                ? `<img src="${req.idPhotoUrl}" alt="ID Document" style="width:110px; height:76px; object-fit:cover; border-radius:8px; border:1px solid #94a3b8; background:#ffffff;" />`
                : `<div style="width:110px; height:76px; border-radius:8px; border:1px dashed #94a3b8; display:flex; align-items:center; justify-content:center; font-size:0.72rem; color:#64748b; background:#ffffff;">No Image</div>`
            }
            <div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <strong style="font-size:1rem; color:#0f172a;">${req.shopName || "Unnamed Shop"}</strong>
                <span style="font-size:0.75rem; font-weight:800; padding:3px 10px; border-radius:99px; background:${badgeBg}; color:${badgeColor};">${req.status}</span>
              </div>
              <div style="font-size:0.82rem; color:#334155; margin-top:4px;">
                <strong>Vendor:</strong> ${req.sellerName || "-"} (${req.sellerEmail}) • <strong>District:</strong> ${req.district || "Sri Lanka"}
              </div>
              <div style="font-size:0.82rem; color:#334155; margin-top:2px;">
                <strong>Document:</strong> ${req.docType || "-"} — <strong>${req.docNumber || "-"}</strong> • <strong>Mode:</strong> ${req.mode || "-"}
              </div>
              <div style="font-size:0.82rem; color:#475569; margin-top:2px;">
                <strong>Address:</strong> ${req.address || "-"}
              </div>
            </div>
          </div>

          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <button type="button" onclick="approveSellerVerification('${req.id}')" style="background:#15803d; color:#ffffff; border:none; padding:8px 14px; border-radius:8px; font-weight:700; font-size:0.82rem; cursor:pointer;">✔ Approve</button>
            <button type="button" onclick="rejectSellerVerification('${req.id}')" style="background:#dc2626; color:#ffffff; border:none; padding:8px 14px; border-radius:8px; font-weight:700; font-size:0.82rem; cursor:pointer;">✕ Reject</button>
          </div>
        </div>
      `;
    })
    .join("");
}

async function approveSellerVerification(requestId) {
  const req = (memoryStore.sellerVerifications || []).find((v) => v.id === requestId);
  if (!req) return;

  req.status = "Verified";
  const seller = memoryStore.users[req.sellerEmail];
  if (seller) {
    seller.verificationStatus = "Verified";
  }

  if (typeof updateSellerInSupabase === "function") {
    await updateSellerInSupabase(req.sellerEmail, {
      verification_status: "Verified"
    });
  }

  recordAdminLog(
    "verification",
    "Approved Seller Verification",
    req.shopName || req.sellerEmail,
    `${req.docType || "ID"} • ${req.docNumber || "-"}`
  );
  if (typeof saveState === "function") {
    saveState();
  }
  pushAdminSellerNotification(
    req.sellerEmail,
    `Admin approved your shop verification (${req.docType} • ${req.docNumber}).`
  );
  refreshAdminAll();
}

async function rejectSellerVerification(requestId) {
  const req = (memoryStore.sellerVerifications || []).find((v) => v.id === requestId);
  if (!req) return;

  req.status = "Rejected";
  const seller = memoryStore.users[req.sellerEmail];
  if (seller) {
    seller.verificationStatus = "Rejected by Admin";
  }

  if (typeof updateSellerInSupabase === "function") {
    await updateSellerInSupabase(req.sellerEmail, {
      verification_status: "Rejected by Admin"
    });
  }

  recordAdminLog(
    "verification",
    "Rejected Seller Verification",
    req.shopName || req.sellerEmail,
    `${req.docType || "ID"} • ${req.docNumber || "-"}`
  );
  if (typeof saveState === "function") {
    saveState();
  }
  pushAdminSellerNotification(
    req.sellerEmail,
    `Admin rejected your verification request (${req.docType} • ${req.docNumber}). Please resubmit valid details.`
  );
  refreshAdminAll();
}

function refreshAdminSubscriptionPayments() {
  const box = document.getElementById("adminSubscriptionPaymentsList");
  if (!box) return;

  const list = Array.isArray(memoryStore.subscriptionPayments) ? memoryStore.subscriptionPayments : [];
  if (!list.length) {
    box.innerHTML = `<p style="font-size:0.86rem; color:#64748b; margin:0;">No subscription payment requests submitted yet.</p>`;
    return;
  }

  box.innerHTML = list
    .map((pay) => {
      const isApproved = pay.status === "Approved" || pay.status === "Active";
      const isRejected = pay.status === "Rejected";
      const badgeBg = isApproved ? "#dcfce7" : isRejected ? "#fee2e2" : "#fef3c7";
      const badgeColor = isApproved ? "#166534" : isRejected ? "#991b1b" : "#92400e";

      return `
        <div style="border:1.5px solid #cbd5e1; background:#f8fafc; border-radius:12px; padding:14px; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px;">
          <div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <strong style="font-size:0.98rem; color:#0f172a;">${pay.shopName || pay.sellerEmail}</strong>
              <span style="font-size:0.75rem; font-weight:800; padding:3px 10px; border-radius:99px; background:${badgeBg}; color:${badgeColor};">${pay.status}</span>
            </div>
            <div style="font-size:0.82rem; color:#334155; margin-top:4px;">
              <strong>Plan:</strong> ${pay.planName} (${pay.billingCycle}) • <strong>Amount:</strong> ${pay.amountLabel}
            </div>
            <div style="font-size:0.82rem; color:#475569; margin-top:2px;">
              <strong>Method:</strong> ${pay.method} • <strong>Ref:</strong> ${pay.refNumber} • <strong>Acct/Card:</strong> ${pay.accountLast4}
            </div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" onclick="approveSubscriptionPayment('${pay.id}')" style="background:#15803d; color:#ffffff; border:none; padding:7px 13px; border-radius:8px; font-weight:700; font-size:0.8rem; cursor:pointer;">✔ Approve Payment</button>
            <button type="button" onclick="rejectSubscriptionPayment('${pay.id}')" style="background:#dc2626; color:#ffffff; border:none; padding:7px 13px; border-radius:8px; font-weight:700; font-size:0.8rem; cursor:pointer;">✕ Reject</button>
          </div>
        </div>
      `;
    })
    .join("");
}

async function approveSubscriptionPayment(paymentId) {
  const pay = (memoryStore.subscriptionPayments || []).find((p) => p.id === paymentId);
  if (!pay) return;

  pay.status = "Approved";
  const seller = memoryStore.users[pay.sellerEmail];
  if (seller) {
    seller.plan = pay.planName;
    seller.billingCycle = pay.billingCycle;
    seller.subscriptionStatus = "Active";
  }

  if (typeof updateSellerInSupabase === "function") {
    await updateSellerInSupabase(pay.sellerEmail, {
      plan: pay.planName,
      billing_cycle: pay.billingCycle,
      subscription_status: "Active"
    });
  }

  recordAdminLog(
    "payment",
    "Approved Subscription Payment",
    pay.shopName || pay.sellerEmail,
    `${pay.planName} (${pay.billingCycle}) • ${pay.amountLabel} • Ref: ${pay.refNumber}`
  );
  if (typeof saveState === "function") {
    saveState();
  }
  pushAdminSellerNotification(
    pay.sellerEmail,
    `Subscription payment approved! Your ${pay.planName} (${pay.billingCycle}) is now Active.`
  );
  refreshAdminAll();
}

async function rejectSubscriptionPayment(paymentId) {
  const pay = (memoryStore.subscriptionPayments || []).find((p) => p.id === paymentId);
  if (!pay) return;

  pay.status = "Rejected";
  const seller = memoryStore.users[pay.sellerEmail];
  if (seller && seller.plan !== pay.planName) {
    seller.subscriptionStatus = "Payment Rejected";
  }

  if (typeof updateSellerInSupabase === "function") {
    await updateSellerInSupabase(pay.sellerEmail, {
      subscription_status: "Payment Rejected"
    });
  }

  recordAdminLog(
    "payment",
    "Rejected Subscription Payment",
    pay.shopName || pay.sellerEmail,
    `${pay.planName} • Ref: ${pay.refNumber}`
  );
  if (typeof saveState === "function") {
    saveState();
  }
  pushAdminSellerNotification(
    pay.sellerEmail,
    `Subscription payment (Ref: ${pay.refNumber}) for ${pay.planName} was rejected by Admin.`
  );
  refreshAdminAll();
}

function refreshAdminSamples() {
  const box = document.getElementById("adminSamplesList");
  if (!box) return;

  const samples = Array.isArray(memoryStore.sampleSubmissions) ? memoryStore.sampleSubmissions : [];
  if (!samples.length) {
    box.innerHTML = `<p style="font-size:0.84rem; color:#64748b; margin:0;">No samples sent by sellers yet.</p>`;
    return;
  }

  box.innerHTML = samples
    .map((s) => {
      const approved = s.status === "Sample Approved";
      return `
        <div style="border:1px solid #cbd5e1; background:#f8fafc; border-radius:10px; padding:12px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
          <div>
            <strong>${s.itemName}</strong> <span style="font-size:0.78rem; color:#475569;">(${s.category})</span>
            <div style="font-size:0.78rem; color:#334155;">Shop: <strong>${s.shopName || s.sellerEmail}</strong> • Note: ${s.trackingNote}</div>
            <div style="font-size:0.75rem; font-weight:700; color:${approved ? "#15803d" : "#0369a1"}; margin-top:2px;">Status: ${s.status}</div>
          </div>
          <div style="display:flex; gap:6px;">
            <button type="button" onclick="updateAdminSampleStatus('${s.id}', 'Sample Approved')" style="background:#15803d; color:#ffffff; border:none; padding:6px 11px; border-radius:7px; font-weight:700; font-size:0.76rem; cursor:pointer;">Approve</button>
            <button type="button" onclick="updateAdminSampleStatus('${s.id}', 'Sample Rejected')" style="background:#dc2626; color:#ffffff; border:none; padding:6px 11px; border-radius:7px; font-weight:700; font-size:0.76rem; cursor:pointer;">Reject</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function updateAdminSampleStatus(sampleId, nextStatus) {
  const sample = (memoryStore.sampleSubmissions || []).find((s) => s.id === sampleId);
  if (!sample) return;
  sample.status = nextStatus;

  recordAdminLog(
    "sample",
    nextStatus,
    sample.itemName,
    `Shop: ${sample.shopName || sample.sellerEmail} • Sample ID: ${sample.id}`
  );
  if (typeof saveState === "function") {
    saveState();
  }
  pushAdminSellerNotification(sample.sellerEmail, `Sample "${sample.itemName}" (${sample.id}) -> ${nextStatus}.`);
  refreshAdminAll();
}

function refreshAdminProducts() {
  const box = document.getElementById("adminProductsList");
  if (!box) return;

  const products = Array.isArray(memoryStore.products) ? memoryStore.products : [];
  if (!products.length) {
    box.innerHTML = `<p style="font-size:0.84rem; color:#64748b; margin:0;">No products submitted yet.</p>`;
    return;
  }

  box.innerHTML = products
    .map((p) => {
      const isApp = p.status === "Approved";
      const isRej = p.status === "Rejected";
      return `
        <div style="border:1px solid #cbd5e1; background:#f8fafc; border-radius:10px; padding:12px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
          <div>
            <strong>${p.name}</strong> <span style="font-weight:800;">($${Number(p.price || 0).toFixed(2)})</span>
            <div style="font-size:0.78rem; color:#475569;">${p.category} • Shop: <strong>${p.seller || p.sellerEmail}</strong></div>
            <div style="font-size:0.75rem; font-weight:800; color:${isApp ? "#15803d" : isRej ? "#dc2626" : "#b45309"}; margin-top:2px;">Status: ${p.status}</div>
          </div>
          <div style="display:flex; gap:6px;">
            <button type="button" onclick="updateAdminProductStatus('${p.id}', 'Approved')" style="background:#15803d; color:#ffffff; border:none; padding:6px 11px; border-radius:7px; font-weight:700; font-size:0.76rem; cursor:pointer;">Approve</button>
            <button type="button" onclick="updateAdminProductStatus('${p.id}', 'Rejected')" style="background:#dc2626; color:#ffffff; border:none; padding:6px 11px; border-radius:7px; font-weight:700; font-size:0.76rem; cursor:pointer;">Reject</button>
          </div>
        </div>
      `;
    })
    .join("");
}

async function updateAdminProductStatus(productId, statusText) {
  const prod = (memoryStore.products || []).find((p) => String(p.id) === String(productId));
  if (!prod) return;
  prod.status = statusText;

  if (typeof updateProductStatusInSupabase === "function") {
    await updateProductStatusInSupabase(prod.id, statusText);
  }

  recordAdminLog(
    "product",
    `${statusText} Product Listing`,
    prod.name,
    `Shop: ${prod.seller || prod.sellerEmail} • $${Number(prod.price || 0).toFixed(2)}`
  );
  if (typeof saveState === "function") {
    saveState();
  }
  if (prod.sellerEmail) {
    pushAdminSellerNotification(prod.sellerEmail, `Product "${prod.name}" was marked as ${statusText} by Admin.`);
  }
  refreshAdminAll();
}

function refreshAdminOrders() {
  const box = document.getElementById("adminOrdersList");
  if (!box) return;

  const orders = Array.isArray(memoryStore.orders) ? memoryStore.orders : [];
  if (!orders.length) {
    box.innerHTML = `<p style="font-size:0.84rem; color:#64748b; margin:0;">No orders found.</p>`;
    return;
  }

  box.innerHTML = orders
    .map((o) => {
      const closed = o.status === "Received by Buyer" || (o.status && o.status.toLowerCase().includes("cancel"));
      return `
        <div style="border:1px solid #cbd5e1; background:#f8fafc; border-radius:10px; padding:12px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
          <div>
            <strong>Order #${o.id}</strong> • Buyer: <strong>${o.buyerName}</strong> • Total: <strong>$${Number(o.total || 0).toFixed(2)}</strong>
            <div style="font-size:0.78rem; color:#334155;">🏨 ${o.hotel || "-"} (${o.room || "-"}) • Status: <strong>${o.status}</strong></div>
          </div>
          <div>
            ${
              !closed
                ? `<button type="button" onclick="advanceAdminOrderStatus('${o.id}')" style="background:#0284c7; color:#ffffff; border:none; padding:6px 12px; border-radius:7px; font-weight:700; font-size:0.76rem; cursor:pointer;">Advance Delivery Stage</button>`
                : `<span style="font-size:0.76rem; font-weight:700; color:#64748b;">Completed / Closed</span>`
            }
          </div>
        </div>
      `;
    })
    .join("");
}

async function advanceAdminOrderStatus(orderId) {
  const order = (memoryStore.orders || []).find((o) => String(o.id) === String(orderId));
  if (!order) return;
  if (order.status === "Received by Buyer" || (order.status && order.status.toLowerCase().includes("cancel"))) return;

  const nextStatus =
    order.status === "Packed for Hotel" ? "Delivered at Reception" : "Packed for Hotel";
  order.status = nextStatus;

  if (typeof updateOrderStatusInSupabase === "function") {
    await updateOrderStatusInSupabase(order.id, nextStatus);
  }

  recordAdminLog(
    "order",
    `Updated Order -> ${nextStatus}`,
    `Order #${order.id}`,
    `Buyer: ${order.buyerName} • Hotel: ${order.hotel || "-"}`
  );
  if (typeof saveState === "function") {
    saveState();
  }
  pushAdminBuyerNotification(order.buyerName, order.id, nextStatus);
  refreshAdminAll();
}

function getFilteredAdminLogs() {
  ensureAdminLogsStore();
  const q = (adminLogSearchQuery || "").trim().toLowerCase();
  return memoryStore.adminLogs.filter((entry) => {
    const matchesCat = adminLogCategoryFilter === "all" || entry.category === adminLogCategoryFilter;
    if (!matchesCat) return false;
    if (!q) return true;
    return (
      (entry.action || "").toLowerCase().includes(q) ||
      (entry.target || "").toLowerCase().includes(q) ||
      (entry.details || "").toLowerCase().includes(q) ||
      (entry.actor || "").toLowerCase().includes(q) ||
      (entry.id || "").toLowerCase().includes(q)
    );
  });
}

function refreshAdminLogs() {
  const tbody = document.getElementById("adminLogsTableBody");
  if (!tbody) return;

  const logs = getFilteredAdminLogs();
  if (!logs.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="padding: 14px; color: #64748b; text-align: center;">No admin activity logs match the current filter.</td></tr>`;
    return;
  }

  const catColors = {
    verification: { bg: "#fef3c7", text: "#92400e" },
    payment: { bg: "#dbeafe", text: "#1e40af" },
    sample: { bg: "#f3e8ff", text: "#6b21a8" },
    product: { bg: "#dcfce7", text: "#166534" },
    order: { bg: "#e0f2fe", text: "#0369a1" }
  };

  tbody.innerHTML = logs
    .map((entry) => {
      const badge = catColors[entry.category] || { bg: "#e2e8f0", text: "#0f172a" };
      return `
        <tr style="border-bottom: 1px solid #e2e8f0; background: #ffffff;">
          <td style="padding: 9px 12px; white-space: nowrap; color: #475569;">${entry.timestamp}</td>
          <td style="padding: 9px 12px;">
            <span style="background: ${badge.bg}; color: ${badge.text}; padding: 2px 8px; border-radius: 99px; font-weight: 800; font-size: 0.72rem; text-transform: uppercase;">${entry.category}</span>
          </td>
          <td style="padding: 9px 12px; font-weight: 700; color: #0f172a;">${entry.action}</td>
          <td style="padding: 9px 12px; font-weight: 600;">${entry.target}</td>
          <td style="padding: 9px 12px; color: #334155;">${entry.details || "-"}</td>
          <td style="padding: 9px 12px; color: #64748b;">${entry.actor}</td>
        </tr>
      `;
    })
    .join("");
}

function setAdminLogCategoryFilter(cat) {
  adminLogCategoryFilter = cat;
  refreshAdminLogs();
}

function setAdminLogSearchQuery(val) {
  adminLogSearchQuery = val;
  refreshAdminLogs();
}

function exportAdminLogsCsv() {
  const logs = getFilteredAdminLogs();
  const rows = [
    ["Log ID", "Timestamp", "Category", "Action", "Target", "Details", "Admin"],
    ...logs.map((l) => [
      l.id,
      `"${(l.timestamp || "").replace(/"/g, '""')}"`,
      l.category,
      `"${(l.action || "").replace(/"/g, '""')}"`,
      `"${(l.target || "").replace(/"/g, '""')}"`,
      `"${(l.details || "").replace(/"/g, '""')}"`,
      l.actor
    ])
  ];
  const csv = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "CeylonMemo_Admin_Logs.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function exportAdminLogsJson() {
  const logs = getFilteredAdminLogs();
  const blob = new Blob([JSON.stringify(logs, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "CeylonMemo_Admin_Logs.json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function exportAdminReportCsv() {
  const data = getAdminAnalyticsData();
  const rows = [
    ["CeylonMemo Admin Analytics Report"],
    ["Period", `${adminAnalyticsStartDate || "All"} to ${adminAnalyticsEndDate || "All"}`],
    ["Gross Sales ($)", data.grossSales.toFixed(2)],
    ["Commission Revenue ($)", data.commissionEarned.toFixed(2)],
    ["Active Orders", data.validOrders.length],
    ["Pending Verifications", data.pendingVerifications],
    ["Pending Payments", data.pendingPayments],
    ["Pending Products", data.pendingProducts],
    [],
    ["Month", "Sales ($)", "Commission ($)", "Orders"],
    ...data.monthlyStats.map((m) => [m.month, m.sales.toFixed(2), m.commission.toFixed(2), m.orders])
  ];
  const csv = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "CeylonMemo_Admin_Report.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function exportAdminReportJson() {
  const data = getAdminAnalyticsData();
  const payload = {
    period: { start: adminAnalyticsStartDate || "All", end: adminAnalyticsEndDate || "All" },
    kpis: {
      grossSales: Number(data.grossSales.toFixed(2)),
      commissionEarned: Number(data.commissionEarned.toFixed(2)),
      activeOrders: data.validOrders.length,
      pendingVerifications: data.pendingVerifications,
      pendingPayments: data.pendingPayments,
      pendingProducts: data.pendingProducts
    },
    monthlyStats: data.monthlyStats,
    verifications: memoryStore.sellerVerifications || [],
    subscriptionPayments: memoryStore.subscriptionPayments || [],
    adminLogs: memoryStore.adminLogs || []
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "CeylonMemo_Admin_Analytics.json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function printAdminAnalyticsReport() {
  const data = getAdminAnalyticsData();
  const win = window.open("", "_blank", "width=820,height=720");
  if (!win) return;
  win.document.write(`
    <html><head><title>CeylonMemo Admin Report</title></head>
    <body style="font-family:sans-serif; padding:26px; color:#111;">
      <h2>CeylonMemo — Administrator Analytics Report</h2>
      <p><strong>Period:</strong> ${adminAnalyticsStartDate || "All Dates"} to ${adminAnalyticsEndDate || "All Dates"}</p>
      <p><strong>Gross Sales:</strong> $${data.grossSales.toFixed(2)} &nbsp;|&nbsp; <strong>Commission:</strong> $${data.commissionEarned.toFixed(2)} &nbsp;|&nbsp; <strong>Active Orders:</strong> ${data.validOrders.length}</p>
      <p><strong>Pending Verifications:</strong> ${data.pendingVerifications} &nbsp;|&nbsp; <strong>Pending Payments:</strong> ${data.pendingPayments} &nbsp;|&nbsp; <strong>Pending Products:</strong> ${data.pendingProducts}</p>
      <script>window.onload = function(){ window.print(); };</script>
    </body></html>
  `);
  win.document.close();
}

function scrollAdminTo(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}
