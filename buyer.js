let buyerCart = [];
let buyerSelectedCategory = "All";
let buyerSearchQuery = "";
let buyerScrollObserver = null;
let buyerChatThreads = {};
let buyerActiveChatShop = "Matale Spice Co.";
let buyerLastKnownOrderStatuses = {};
let buyerActiveReviewOrderId = null;
let buyerSelectedStarRating = 5;
let buyerPendingReviewMedia = null; // { type: 'image'|'video', name: string, dataUrl: string }

// Real photos per category (replace with local paths like "images/spices.jpg" in Acode if desired)
const CATEGORY_PHOTOS = {
  "Dry Foods": "https://images.unsplash.com/photo-1599599813694-5bbb4439d661?auto=format&fit=crop&w=900&q=80",
  "Preserved Foods": "https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=900&q=80",
  "Spices": "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=900&q=80",
  "Ceylon Tea": "https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?auto=format&fit=crop&w=900&q=80",
  "Fashion": "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=900&q=80",
  "Jewellery": "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=900&q=80",
  "Accessories": "https://images.unsplash.com/photo-1606760227091-3dd1c6316e14?auto=format&fit=crop&w=900&q=80",
  "Memory Items": "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=900&q=80",
  "Ayurveda & Beauty": "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=900&q=80",
  "Curated Gift Boxes": "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=900&q=80"
};

function injectBuyerMotionStyles() {
  if (document.getElementById("ceylonmemoBuyerMotionStyle")) return;
  const style = document.createElement("style");
  style.id = "ceylonmemoBuyerMotionStyle";
  style.textContent = `
    .cm-reveal-card {
      opacity: 0;
      transform: translateY(28px) scale(0.985);
      transition: opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1), transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease;
      will-change: transform, opacity;
    }
    .cm-reveal-card.is-visible {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
    .cm-tall-card:hover {
      box-shadow: 0 14px 30px rgba(20, 83, 45, 0.14);
    }
    @keyframes cmToastSlide {
      from { opacity: 0; transform: translateY(-14px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .cm-toast-anim {
      animation: cmToastSlide 0.3s ease forwards;
    }
  `;
  document.head.appendChild(style);
}

function setupBuyerScrollReveal() {
  injectBuyerMotionStyles();
  const cards = document.querySelectorAll(".cm-reveal-card");
  if (!cards.length) return;

  if (buyerScrollObserver) {
    buyerScrollObserver.disconnect();
  }

  if (!("IntersectionObserver" in window)) {
    cards.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  buyerScrollObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          buyerScrollObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -24px 0px" }
  );

  cards.forEach((card, idx) => {
    card.style.transitionDelay = `${Math.min(idx * 55, 260)}ms`;
    buyerScrollObserver.observe(card);
  });
}

function getFallbackSvg(categoryName, heightPx) {
  return `
    <svg viewBox="0 0 400 220" width="100%" height="${heightPx}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="fbGradTall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#14532d"/>
          <stop offset="100%" stop-color="#15803d"/>
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="url(#fbGradTall)"/>
      <circle cx="330" cy="45" r="65" fill="#4ade80" opacity="0.2"/>
      <text x="22" y="185" fill="#ffffff" font-family="sans-serif" font-size="24" font-weight="bold">${categoryName}</text>
    </svg>`;
}

function handlePhotoError(imgEl, categoryName, heightPx) {
  if (!imgEl || !imgEl.parentElement) return;
  imgEl.style.display = "none";
  const fallbackWrap = imgEl.parentElement.querySelector(".photo-fallback");
  if (fallbackWrap) {
    fallbackWrap.innerHTML = getFallbackSvg(categoryName, heightPx);
    fallbackWrap.style.display = "block";
  }
}

function renderPhotoOverlayCard({ categoryName, title, subtitle, badgeTop, badgeBottom, heightPx = 225, onClickAttr = "" }) {
  const photoUrl = CATEGORY_PHOTOS[categoryName] || "";
  return `
    <div ${onClickAttr} style="position:relative; height:${heightPx}px; border-radius:14px; overflow:hidden; background:#14532d; ${onClickAttr ? "cursor:pointer;" : ""}">
      ${
        photoUrl
          ? `<img src="${photoUrl}" alt="${title}" loading="lazy" onerror="handlePhotoError(this, '${categoryName}', ${heightPx})" style="width:100%; height:100%; object-fit:cover; display:block;" />`
          : ""
      }
      <div class="photo-fallback" style="display:${photoUrl ? "none" : "block"}; width:100%; height:100%;">${!photoUrl ? getFallbackSvg(categoryName, heightPx) : ""}</div>

      <div style="position:absolute; inset:0; background:linear-gradient(180deg, rgba(10,35,20,0.18) 0%, rgba(10,35,20,0.45) 45%, rgba(8,28,16,0.9) 100%); pointer-events:none;"></div>

      <div style="position:absolute; top:12px; left:12px; right:12px; display:flex; justify-content:space-between; align-items:center; gap:8px; z-index:2;">
        ${badgeTop ? `<span style="background:rgba(240,253,244,0.95); color:#14532d; font-size:0.75rem; font-weight:800; padding:4px 11px; border-radius:99px;">${badgeTop}</span>` : "<span></span>"}
        ${badgeBottom ? `<span style="background:rgba(21,128,61,0.94); color:#ffffff; font-size:0.75rem; font-weight:700; padding:4px 11px; border-radius:99px;">${badgeBottom}</span>` : ""}
      </div>

      <div style="position:absolute; left:14px; right:14px; bottom:14px; color:#ffffff; z-index:2;">
        <div style="font-size:1.12rem; font-weight:800; line-height:1.25; text-shadow:0 2px 6px rgba(0,0,0,0.6);">${title}</div>
        ${subtitle ? `<div style="font-size:0.84rem; color:#dcfce7; margin-top:5px; line-height:1.38; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; text-shadow:0 1px 4px rgba(0,0,0,0.7);">${subtitle}</div>` : ""}
      </div>
    </div>
  `;
}

function ensureMultiShopSpices() {
  if (!Array.isArray(memoryStore.products)) {
    memoryStore.products = [];
  }

  const spiceExtras = [
    {
      id: 101,
      name: "True Ceylon Cinnamon Quills (250g)",
      category: "Spices",
      seller: "Matale Spice Co.",
      sellerEmail: "matale-spices@ceylonmemo.lk",
      price: 12,
      emoji: "🌿",
      status: "Approved",
      desc: "Hand-rolled C5 & Alba grade pure Ceylon cinnamon quills in an aroma-lock travel pouch."
    },
    {
      id: 102,
      name: "Roasted Kandy Curry & Pepper Blend",
      category: "Spices",
      seller: "HillCountry Aroma Shop",
      sellerEmail: "kandy-aroma@ceylonmemo.lk",
      price: 10,
      emoji: "🌶️",
      status: "Approved",
      desc: "Slow-roasted Sri Lankan coriander, cumin, fenugreek & black pepper crafted in Kandy."
    },
    {
      id: 103,
      name: "Green Cardamom & Clove Gift Jar",
      category: "Spices",
      seller: "Lanka Heritage Pantry",
      sellerEmail: "lanka-pantry@ceylonmemo.lk",
      price: 15,
      emoji: "🫙",
      status: "Approved",
      desc: "Fragrant whole cardamom pods and sun-dried cloves packed safely for luggage."
    }
  ];

  spiceExtras.forEach((item) => {
    const exists = memoryStore.products.some((p) => p.name === item.name && p.seller === item.seller);
    if (!exists) {
      memoryStore.products.push(item);
    }
  });
}

function ensureBuyerStoreExtensions(buyerName) {
  if (!Array.isArray(memoryStore.orders)) {
    memoryStore.orders = [];
  }
  if (!Array.isArray(memoryStore.buyerNotifications)) {
    memoryStore.buyerNotifications = [];
  }
  if (!Array.isArray(memoryStore.reviews)) {
    memoryStore.reviews = [
      {
        id: "REV-101",
        orderId: "CM-840219",
        buyerName: "Emma Watson",
        shopName: "Matale Spice Co.",
        rating: 5,
        comment: "Delivered right to hotel reception before check-out. Fresh Ceylon cinnamon and sealed aroma tin!",
        mediaType: null,
        mediaUrl: null,
        createdAt: "Dec 2026"
      }
    ];
  }
  if (Object.keys(buyerChatThreads).length === 0) {
    buyerChatThreads = {
      "Matale Spice Co.": [
        { from: "shop", text: `Ayubowan ${buyerName}! Our Ceylon cinnamon & spice tins are flight-sealed and ready for hotel delivery.` }
      ],
      "HillCountry Aroma Shop": [
        { from: "shop", text: "Hello! Need help choosing roasted curry blends or checking hotel delivery timing?" }
      ],
      "CeylonMemo Delivery Desk": [
        { from: "shop", text: "Welcome to CeylonMemo Hotel Delivery Support. Share your hotel name or check-out date anytime!" }
      ]
    };
  }
}

function pushBuyerOrderNotification(buyerName, orderId, newStatus) {
  ensureBuyerStoreExtensions(buyerName);
  const note = {
    id: "NOTIF-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
    buyerName,
    orderId,
    status: newStatus,
    message: `Order #${orderId} status updated to "${newStatus}".`,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    read: false
  };
  memoryStore.buyerNotifications.unshift(note);
  saveState();
  showBuyerToastBanner(note.message);
}

function showBuyerToastBanner(message) {
  const banner = document.getElementById("buyerLiveNotificationBanner");
  if (!banner) return;
  banner.innerHTML = `
    <div class="cm-toast-anim" style="background:#14532d; color:#ffffff; border:2px solid #4ade80; border-radius:12px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; gap:10px; box-shadow:0 10px 24px rgba(20,83,45,0.22);">
      <div style="font-size:0.88rem; font-weight:700;">🔔 ${message}</div>
      <button type="button" onclick="this.parentElement.parentElement.innerHTML=''" style="background:none; border:none; color:#bbf7d0; font-weight:800; font-size:1rem; cursor:pointer;">✕</button>
    </div>
  `;
}

function syncOrderStatusNotifications(buyerName, isInitialSync = false) {
  ensureBuyerStoreExtensions(buyerName);
  const mine = memoryStore.orders.filter((o) => o.buyerName === buyerName);
  let changed = false;

  mine.forEach((o) => {
    const prevStatus = buyerLastKnownOrderStatuses[o.id];
    if (!isInitialSync && prevStatus && prevStatus !== o.status) {
      pushBuyerOrderNotification(buyerName, o.id, o.status);
      changed = true;
    }
    buyerLastKnownOrderStatuses[o.id] = o.status;
  });

  if (changed) {
    refreshBuyerNotificationsPanel(buyerName);
  }
}

async function renderBuyerWorkspace(container, user) {
  if (typeof loadState === "function") {
    loadState();
  }
  ensureMultiShopSpices();
  ensureBuyerStoreExtensions(user.name);

  if (typeof loadApprovedProductsFromSupabase === "function") {
    const remoteProducts = await loadApprovedProductsFromSupabase();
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
        status: rp.status || "Approved"
      }));

      const existingIds = new Set((memoryStore.products || []).map((p) => String(p.id)));
      mappedProducts.forEach((mp) => {
        if (!existingIds.has(String(mp.id))) {
          memoryStore.products.unshift(mp);
        } else {
          memoryStore.products = memoryStore.products.map((ep) =>
            String(ep.id) === String(mp.id) ? { ...ep, ...mp } : ep
          );
        }
      });
    }
  }

  if (typeof loadBuyerOrdersFromSupabase === "function") {
    const remoteOrders = await loadBuyerOrdersFromSupabase(user.name);
    if (Array.isArray(remoteOrders) && remoteOrders.length > 0) {
      const mappedOrders = remoteOrders.map((ro) => ({
        id: ro.id,
        buyerName: ro.buyer_name || user.name,
        country: ro.country || user.country || "Tourist",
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

      const remoteIds = new Set(mappedOrders.map((m) => String(m.id)));
      const remainingOrders = (memoryStore.orders || []).filter((eo) => !remoteIds.has(String(eo.id)));
      memoryStore.orders = [...mappedOrders, ...remainingOrders];
    }
  }

  if (typeof saveState === "function") {
    saveState();
  }

  injectBuyerMotionStyles();
  buyerSelectedCategory = "All";
  buyerSearchQuery = "";

  container.innerHTML = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f291e; min-height: 100vh; background: #f0fdf4;">
      <!-- Nature Green Top Header -->
      <header style="background: #ffffff; border-bottom: 2px solid #86efac; padding: 14px 4%; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; position: sticky; top: 0; z-index: 60;">
        <div style="font-size: 1.4rem; font-weight: 800; color: #14532d;">
          Ceylon<span style="color: #15803d;">Memo</span>
          <span style="font-size: 0.75rem; background: #dcfce7; color: #14532d; border: 1px solid #86efac; padding: 3px 10px; border-radius: 99px; margin-left: 6px;">🧳 Travel Memories</span>
        </div>
        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <button type="button" onclick="scrollToBuyerSection('buyerCartSection')" style="background: #15803d; color: #ffffff; border: none; padding: 6px 13px; border-radius: 99px; font-weight: 700; font-size: 0.82rem; cursor: pointer;">
            🛒 Cart (<span id="headerCartBadge">0</span>)
          </button>
          <button type="button" onclick="scrollToBuyerSection('buyerNotificationsSection')" style="background: #dcfce7; color: #14532d; border: 1.5px solid #15803d; padding: 6px 13px; border-radius: 99px; font-weight: 700; font-size: 0.82rem; cursor: pointer;">
            🔔 Alerts (<span id="headerNotifBadge">0</span>)
          </button>
          <button type="button" onclick="scrollToBuyerSection('buyerChatSection')" style="background: #dcfce7; color: #14532d; border: 1.5px solid #15803d; padding: 6px 13px; border-radius: 99px; font-weight: 700; font-size: 0.82rem; cursor: pointer;">
            💬 Chat
          </button>
          <span style="background: #f0fdf4; border: 1px solid #86efac; color: #14532d; font-weight: 700; font-size: 0.8rem; padding: 5px 11px; border-radius: 99px;">🌍 ${user.name} (${user.country || "Tourist"})</span>
          <button type="button" onclick="returnToLanding()" style="background: #ffffff; color: #14532d; border: 1.5px solid #15803d; padding: 6px 13px; border-radius: 99px; font-weight: 700; font-size: 0.82rem; cursor: pointer;">Logout</button>
        </div>
      </header>

      <!-- Hotel Itinerary Strip -->
      <div style="background: #14532d; color: #ffffff; padding: 12px 4%; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; border-bottom: 3px solid #16a34a;">
        <div style="font-weight: 700; font-size: 0.92rem;">🏨 Hotel Delivery: ${user.hotel || "Specify at Checkout"}</div>
        <div style="font-size: 0.82rem; color: #bbf7d0;">Check-In: ${user.checkIn || "N/A"} &nbsp;|&nbsp; Check-Out: ${user.checkOut || "N/A"}</div>
      </div>

      <!-- Nature Green Hero with Tagline & Mandatory Verification Line -->
      <section style="background: linear-gradient(135deg, #14532d 0%, #15803d 65%, #166534 100%); color: #ffffff; padding: 34px 4%;">
        <div style="max-width: 1120px; margin: 0 auto;">
          <span style="background: rgba(255,255,255,0.16); border: 1px solid rgba(255,255,255,0.28); padding: 4px 12px; border-radius: 99px; font-size: 0.78rem; font-weight: 700;">🌿 Nature Green Workspace • Travel Memories</span>
          <h1 style="font-size: 1.85rem; margin: 10px 0 6px 0; line-height: 1.25;">You pick the memories, we will deliver.</h1>
          <p style="color: #dcfce7; font-size: 0.94rem; max-width: 720px; margin-bottom: 12px;">Explore Sri Lankan keepsakes across 10 curated categories, pay securely online, track real-time order updates, confirm receipt, and share photo/video reviews.</p>
          <div style="display:inline-block; background:rgba(240,253,244,0.16); border:1px solid #86efac; color:#ffffff; padding:7px 14px; border-radius:10px; font-size:0.84rem; font-weight:700;">
            ✔ All sellers and products checked and approved by CeylonMemo team
          </div>
        </div>
      </section>

      <!-- Main Buyer Content -->
      <main style="padding: 26px 4%; max-width: 1120px; margin: 0 auto;">
        <!-- Live Status Change Toast Slot -->
        <div id="buyerLiveNotificationBanner" style="margin-bottom: 16px;"></div>

        <!-- Search & Reset -->
        <div style="margin-bottom: 20px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px;">
          <input type="text" id="buyerSearchInput" oninput="handleBuyerSearch(this.value)" placeholder="🔍 Search spices, tea, batik, cashews, masks, gift boxes..." style="width: 100%; max-width: 520px; padding: 11px 15px; border: 1.5px solid #86efac; border-radius: 10px; background: #ffffff; font-size: 0.94rem;" />
          <button type="button" onclick="selectBuyerCategory('All')" style="background: #dcfce7; color: #14532d; border: 1px solid #86efac; padding: 9px 15px; border-radius: 9px; font-weight: 700; font-size: 0.85rem; cursor: pointer;">Show All Categories</button>
        </div>

        <!-- Tall & Wide Category Cards -->
        <section style="margin-bottom: 28px;">
          <h2 style="font-size: 1.2rem; color: #14532d; margin-bottom: 14px;">📸 Categories (Tall Photo + Details)</h2>
          <div id="buyerVisualCategoryGrid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 18px;"></div>
        </section>

        <!-- Featured Category Spotlight -->
        <section id="featuredCategoryShowcase" class="cm-reveal-card" style="margin-bottom: 30px;"></section>

        <!-- Tall & Wide Approved Products List -->
        <section style="margin-bottom: 34px;">
          <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 14px;">
            <h2 id="buyerCatalogHeading" style="font-size: 1.22rem; color: #14532d;">🛍️ Available Memories From Multiple Shops</h2>
            <span id="buyerCatalogCount" style="font-size: 0.86rem; font-weight: 700; color: #15803d;"></span>
          </div>
          <div id="buyerProductGrid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px;"></div>
        </section>

        <!-- CART & ONLINE PAYMENT (NO COD) -->
        <section id="buyerCartSection" class="cm-reveal-card" style="background: #ffffff; border: 2px solid #86efac; border-radius: 16px; padding: 22px; box-shadow: 0 8px 24px rgba(20, 83, 45, 0.08); margin-bottom: 26px;">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
            <h3 style="color: #14532d; font-size: 1.22rem; margin:0;">🛒 Memory Cart & Secure Payment</h3>
            <button type="button" onclick="clearBuyerCart()" style="background:#fef2f2; color:#dc2626; border:1px solid #fecaca; padding:5px 11px; border-radius:8px; font-weight:700; font-size:0.78rem; cursor:pointer;">Clear Cart</button>
          </div>
          <p style="font-size:0.82rem; color:#15803d; font-weight:700; margin-bottom:12px;">All sellers and products checked and approved by CeylonMemo team</p>

          <!-- Cart Items List -->
          <div id="buyerCartItems" style="margin-bottom: 18px; font-size: 0.92rem; color: #3f6251;">Your cart is empty.</div>

          <!-- Hotel Delivery Details -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; margin-bottom: 16px;">
            <div>
              <label style="display:block; font-size:0.82rem; font-weight:700; color:#14532d; margin-bottom:4px;">Hotel Name & City *</label>
              <input type="text" id="checkoutHotel" value="${user.hotel || ""}" placeholder="e.g., Heritance Kandalama" style="width:100%; padding:10px; border:1px solid #86efac; border-radius:8px; background:#f0fdf4;" />
            </div>
            <div>
              <label style="display:block; font-size:0.82rem; font-weight:700; color:#14532d; margin-bottom:4px;">Room No / Guest Name</label>
              <input type="text" id="checkoutRoom" placeholder="e.g., Room 308" style="width:100%; padding:10px; border:1px solid #86efac; border-radius:8px; background:#f0fdf4;" />
            </div>
            <div>
              <label style="display:block; font-size:0.82rem; font-weight:700; color:#14532d; margin-bottom:4px;">Hotel Check-Out Date *</label>
              <input type="date" id="checkoutDate" value="${user.checkOut || ""}" style="width:100%; padding:10px; border:1px solid #86efac; border-radius:8px; background:#f0fdf4;" />
            </div>
          </div>

          <!-- Payment Method Selector (COD Removed — Online Payment Options Only) -->
          <div style="background:#f0fdf4; border:1.5px solid #86efac; border-radius:12px; padding:14px; margin-bottom:14px;">
            <div style="font-size:0.88rem; font-weight:800; color:#14532d; margin-bottom:8px;">💳 Select Online Payment Method (Cash on Delivery Not Available)</div>
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:8px; margin-bottom:12px;">
              <label style="display:flex; align-items:center; gap:7px; background:#ffffff; border:1px solid #86efac; padding:8px 10px; border-radius:8px; font-size:0.84rem; font-weight:700; cursor:pointer;">
                <input type="radio" name="paymentMethod" value="International Card (Visa/Master)" checked onchange="togglePaymentFields()" />
                <span>💳 Card (Visa / Mastercard)</span>
              </label>
              <label style="display:flex; align-items:center; gap:7px; background:#ffffff; border:1px solid #86efac; padding:8px 10px; border-radius:8px; font-size:0.84rem; font-weight:700; cursor:pointer;">
                <input type="radio" name="paymentMethod" value="Bank / Travel Wallet" onchange="togglePaymentFields()" />
                <span>🏦 Bank / Digital Travel Wallet</span>
              </label>
            </div>

            <div id="cardPaymentBox" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap:10px;">
              <div>
                <label style="display:block; font-size:0.78rem; font-weight:700; color:#14532d; margin-bottom:3px;">Card Last 4 / Reference</label>
                <input type="text" id="payCardRef" placeholder="e.g., 4242" maxlength="19" style="width:100%; padding:8px 10px; border:1px solid #86efac; border-radius:8px; background:#ffffff; font-size:0.88rem;" />
              </div>
              <div>
                <label style="display:block; font-size:0.78rem; font-weight:700; color:#14532d; margin-bottom:3px;">Cardholder Name</label>
                <input type="text" id="payCardHolder" value="${user.name}" style="width:100%; padding:8px 10px; border:1px solid #86efac; border-radius:8px; background:#ffffff; font-size:0.88rem;" />
              </div>
            </div>
            <div id="altPaymentNote" style="display:none; font-size:0.82rem; color:#14532d; font-weight:600; margin-top:4px;"></div>
          </div>

          <div style="background:#fffbeb; border:1px solid #fcd34d; color:#78350f; padding:10px 12px; border-radius:8px; font-size:0.82rem; margin-bottom:14px;">
            🛡 <strong>Off-Platform Notice:</strong> Keep all payments and order updates inside CeylonMemo. CeylonMemo is not responsible for transactions outside the platform.
          </div>

          <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding-top: 12px; border-top: 1px dashed #bbf7d0;">
            <div>
              <div style="font-size: 0.84rem; color: #3f6251;">Hotel Delivery Fee: <strong>$8.00</strong></div>
              <div style="font-size: 1.18rem; font-weight: 800; color: #14532d;">Grand Total: <span id="buyerGrandTotal">$8.00</span></div>
            </div>
            <button type="button" onclick="placeBuyerHotelOrder('${user.name}', '${user.country || "Tourist"}')" style="background: #15803d; color: #ffffff; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 700; cursor: pointer;">💳 Pay & Confirm Hotel Order</button>
          </div>
          <div id="buyerOrderFeedback" style="margin-top: 10px; font-weight: 700; font-size: 0.9rem;"></div>
        </section>

        <!-- ORDER STATUS NOTIFICATIONS FEED -->
        <section id="buyerNotificationsSection" class="cm-reveal-card" style="background: #ffffff; border: 1.5px solid #86efac; border-radius: 16px; padding: 18px; margin-bottom: 24px;">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
            <h3 style="color: #14532d; font-size: 1.1rem; margin:0;">🔔 Order Status Notifications</h3>
            <button type="button" onclick="markBuyerNotificationsRead('${user.name}')" style="background:#dcfce7; color:#14532d; border:1px solid #86efac; padding:5px 11px; border-radius:8px; font-weight:700; font-size:0.78rem; cursor:pointer;">Mark All Read</button>
          </div>
          <div id="buyerNotificationsList" style="display:flex; flex-direction:column; gap:8px;"></div>
        </section>

        <!-- ORDER HISTORY + PARCEL RECEIVED ("ගත්තා") + REVIEW TRIGGER -->
        <section id="buyerOrderHistorySection" class="cm-reveal-card" style="background: #ffffff; border: 1.5px solid #86efac; border-radius: 16px; padding: 20px; margin-bottom: 26px;">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; margin-bottom:12px;">
            <h3 style="color: #14532d; font-size: 1.15rem; margin:0;">📦 Order History & Hotel Delivery Status</h3>
            <button type="button" onclick="refreshBuyerOrders('${user.name}', false)" style="background:#dcfce7; color:#14532d; border:1px solid #86efac; padding:6px 12px; border-radius:8px; font-weight:700; font-size:0.8rem; cursor:pointer;">🔄 Check Status Updates</button>
          </div>
          <div id="buyerOrdersList" style="display: flex; flex-direction: column; gap: 12px;"></div>

          <!-- Review Composer Box (Opens when clicking Write Review on an order) -->
          <div id="buyerReviewComposer" class="hidden" style="margin-top:18px; background:#f0fdf4; border:2px solid #15803d; border-radius:14px; padding:16px;"></div>
        </section>

        <!-- REVIEWS SHOWCASE (Star Ratings + Text + Photo/Video) -->
        <section id="buyerReviewsShowcaseSection" class="cm-reveal-card" style="background: #ffffff; border: 1.5px solid #86efac; border-radius: 16px; padding: 20px; margin-bottom: 26px;">
          <h3 style="color: #14532d; font-size: 1.15rem; margin-bottom: 12px;">⭐ Traveler Reviews (Stars, Text, Photo & Video)</h3>
          <div id="buyerReviewsList" style="display:flex; flex-direction:column; gap:12px;"></div>
        </section>

        <!-- CHAT OPTION SECTION -->
        <section id="buyerChatSection" class="cm-reveal-card" style="background: #ffffff; border: 1.5px solid #86efac; border-radius: 16px; padding: 20px; box-shadow: 0 6px 18px rgba(20, 83, 45, 0.06);">
          <h3 style="color: #14532d; font-size: 1.15rem; margin-bottom: 4px;">💬 Chat With Shops & Hotel Delivery Desk</h3>
          <p style="font-size: 0.82rem; color: #4b6358; margin-bottom: 12px;">Ask about spice/tea packaging, custom memory boxes, or hotel drop-off times.</p>

          <div id="buyerChatShopTabs" style="display:flex; gap:8px; overflow-x:auto; padding-bottom:8px; margin-bottom:12px;"></div>

          <div id="buyerChatMessages" style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:12px; padding:14px; max-height:240px; overflow-y:auto; display:flex; flex-direction:column; gap:8px; margin-bottom:12px;"></div>

          <form onsubmit="sendBuyerChatMessage(event, '${user.name}')" style="display:flex; gap:8px;">
            <input type="text" id="buyerChatInput" placeholder="Type a message to the shop or delivery desk..." required style="flex:1; padding:10px 12px; border:1.5px solid #86efac; border-radius:10px; background:#ffffff; font-size:0.9rem;" />
            <button type="submit" style="background:#15803d; color:#ffffff; border:none; padding:10px 18px; border-radius:10px; font-weight:700; cursor:pointer;">Send</button>
          </form>
        </section>
      </main>
    </div>
  `;

  refreshBuyerVisualCards();
  refreshFeaturedCategoryShowcase();
  refreshBuyerCatalog();
  refreshBuyerCart();
  syncOrderStatusNotifications(user.name, true);
  refreshBuyerNotificationsPanel(user.name);
  await refreshBuyerOrders(user.name, true);
  refreshBuyerReviewsList();
  refreshBuyerChat();
  setupBuyerScrollReveal();
}

function scrollToBuyerSection(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.add("is-visible");
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function handleBuyerSearch(val) {
  buyerSearchQuery = (val || "").trim().toLowerCase();
  refreshBuyerCatalog();
  setupBuyerScrollReveal();
}

function selectBuyerCategory(cat) {
  buyerSelectedCategory = cat;
  refreshBuyerVisualCards();
  refreshFeaturedCategoryShowcase();
  refreshBuyerCatalog();
  setupBuyerScrollReveal();
}

function refreshBuyerVisualCards() {
  const grid = document.getElementById("buyerVisualCategoryGrid");
  if (!grid || typeof categoriesData === "undefined") return;

  grid.innerHTML = categoriesData
    .map((cat) => {
      const cleanName = cat.title.replace(/^\d+\.\s*/, "");
      const isSelected = buyerSelectedCategory === cleanName;
      const itemCount = memoryStore.products.filter((p) => p.status === "Approved" && p.category === cleanName).length;

      return `
        <div class="cm-reveal-card cm-tall-card" style="background:#ffffff; border:${isSelected ? "2.5px solid #15803d" : "1.5px solid #bbf7d0"}; border-radius:16px; padding:8px; box-shadow:0 6px 18px rgba(20,83,45,0.06);">
          ${renderPhotoOverlayCard({
            categoryName: cleanName,
            title: `${cat.icon} ${cat.title}`,
            subtitle: cat.desc,
            badgeTop: isSelected ? "✔ Selected" : `${itemCount} Items`,
            badgeBottom: "Tap to Filter",
            heightPx: 210,
            onClickAttr: `onclick="selectBuyerCategory('${cleanName}')"`
          })}
        </div>
      `;
    })
    .join("");
}

function refreshFeaturedCategoryShowcase() {
  const box = document.getElementById("featuredCategoryShowcase");
  if (!box) return;

  const targetCat = buyerSelectedCategory === "All" ? "Spices" : buyerSelectedCategory;
  const approvedInCat = memoryStore.products.filter(
    (p) => p.status === "Approved" && p.category === targetCat
  );
  const uniqueShops = [...new Set(approvedInCat.map((p) => p.seller))];

  const descriptions = {
    "Spices": "Assorted Sri Lankan spices—pure Ceylon cinnamon quills, roasted curry blends, cardamom, and black pepper—sold by different local shops.",
    "Ceylon Tea": "High-grown Nuwara Eliya golden & silver tips and single-estate teas from verified Sri Lankan estates.",
    "Dry Foods": "Crunchy roasted Sri Lankan cashews and sun-dried tropical fruits packed fresh for your trip."
  };

  const descText =
    descriptions[targetCat] ||
    `Explore handpicked ${targetCat} items listed by multiple local Sri Lankan shops and delivered to your hotel.`;

  box.innerHTML = `
    <div style="background:#ffffff; border:2px solid #86efac; border-radius:16px; padding:18px; display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:20px; align-items:center; box-shadow:0 8px 24px rgba(20,83,45,0.08);">
      <div>
        ${renderPhotoOverlayCard({
          categoryName: targetCat,
          title: `${targetCat} Collection`,
          subtitle: `${uniqueShops.length} Shop(s) • ${approvedInCat.length} Approved Item(s)`,
          badgeTop: "Featured Category",
          badgeBottom: targetCat,
          heightPx: 220
        })}
      </div>
      <div>
        <span style="background:#dcfce7; color:#14532d; font-size:0.75rem; font-weight:800; padding:4px 10px; border-radius:99px;">Category Spotlight: ${targetCat}</span>
        <h3 style="font-size:1.3rem; color:#14532d; margin:8px 0 6px 0;">${targetCat} From Local Vendors</h3>
        <p style="font-size:0.9rem; color:#3f6251; margin-bottom:8px;">${descText}</p>
        <p style="font-size:0.78rem; color:#15803d; font-weight:700; margin-bottom:10px;">All sellers and products checked and approved by CeylonMemo team</p>
        <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:14px;">
          <span style="font-size:0.8rem; font-weight:700; color:#14532d;">Shops in ${targetCat}:</span>
          ${
            uniqueShops.length
              ? uniqueShops
                  .map(
                    (shop) =>
                      `<span onclick="openShopChat('${shop.replace(/'/g, "\\'")}')" style="cursor:pointer; background:#f0fdf4; border:1px solid #86efac; color:#15803d; font-size:0.78rem; font-weight:700; padding:4px 10px; border-radius:99px;">🏪 ${shop} 💬</span>`
                  )
                  .join("")
              : `<span style="font-size:0.78rem; color:#6b7280;">Approved items coming soon</span>`
          }
        </div>
        <button type="button" onclick="selectBuyerCategory('${targetCat}')" style="background:#15803d; color:#ffffff; border:none; padding:9px 16px; border-radius:9px; font-weight:700; font-size:0.86rem; cursor:pointer;">
          Filter by ${targetCat} (${approvedInCat.length})
        </button>
      </div>
    </div>
  `;
}

function refreshBuyerCatalog() {
  const gridEl = document.getElementById("buyerProductGrid");
  const headingEl = document.getElementById("buyerCatalogHeading");
  const countEl = document.getElementById("buyerCatalogCount");
  if (!gridEl) return;

  const approved = memoryStore.products.filter((p) => p.status === "Approved");
  const filtered = approved.filter((p) => {
    const matchCat = buyerSelectedCategory === "All" || p.category === buyerSelectedCategory;
    const matchText =
      !buyerSearchQuery ||
      p.name.toLowerCase().includes(buyerSearchQuery) ||
      p.category.toLowerCase().includes(buyerSearchQuery) ||
      p.seller.toLowerCase().includes(buyerSearchQuery) ||
      p.desc.toLowerCase().includes(buyerSearchQuery);
    return matchCat && matchText;
  });

  if (headingEl) {
    headingEl.textContent =
      buyerSelectedCategory === "All"
        ? "🛍️ Available Memories From Multiple Shops"
        : `🛍️ ${buyerSelectedCategory} — Items From Different Shops`;
  }
  if (countEl) {
    countEl.textContent = `${filtered.length} item(s) available`;
  }

  if (filtered.length === 0) {
    gridEl.innerHTML = `<div style="grid-column: 1 / -1; background:#ffffff; padding:24px; border-radius:12px; text-align:center; color:#3f6251;">No approved items matched your filter.</div>`;
    return;
  }

  gridEl.innerHTML = filtered
    .map(
      (p) => `
      <div class="cm-reveal-card cm-tall-card" style="background: #ffffff; border: 1.5px solid #bbf7d0; border-radius: 16px; padding: 14px; display: flex; flex-direction: column; justify-content: space-between; box-shadow: 0 6px 18px rgba(20, 83, 45, 0.06);">
        <div>
          <div style="margin-bottom: 10px;">
            ${renderPhotoOverlayCard({
              categoryName: p.category,
              title: `${p.emoji || "🌿"} ${p.name}`,
              subtitle: p.desc,
              badgeTop: `🏪 ${p.seller}`,
              badgeBottom: p.category,
              heightPx: 225
            })}
          </div>
          <div style="font-size:0.72rem; color:#15803d; font-weight:700; margin-bottom:8px;">✔ All sellers and products checked and approved by CeylonMemo team</div>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; padding-top: 10px; border-top: 1px dashed #bbf7d0;">
          <strong style="font-size: 1.18rem; color: #14532d;">$${Number(p.price).toFixed(2)}</strong>
          <div style="display:flex; gap:6px;">
            <button type="button" onclick="openShopChat('${p.seller.replace(/'/g, "\\'")}')" style="background:#dcfce7; color:#14532d; border:1px solid #86efac; padding:8px 11px; border-radius:9px; font-weight:700; font-size:0.8rem; cursor:pointer;">💬</button>
            <button type="button" onclick="addToBuyerCart(${p.id})" style="background: #15803d; color: #ffffff; border: none; padding: 9px 15px; border-radius: 9px; font-weight: 700; font-size: 0.85rem; cursor: pointer;">+ Add to Cart</button>
          </div>
        </div>
      </div>
    `
    )
    .join("");
}

function addToBuyerCart(productId) {
  const prod = memoryStore.products.find((p) => p.id === productId);
  if (!prod) return;
  const existing = buyerCart.find((item) => item.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    buyerCart.push({ ...prod, qty: 1 });
  }
  refreshBuyerCart();
}

function changeBuyerCartQty(productId, delta) {
  const idx = buyerCart.findIndex((item) => item.id === productId);
  if (idx === -1) return;
  buyerCart[idx].qty += delta;
  if (buyerCart[idx].qty <= 0) {
    buyerCart.splice(idx, 1);
  }
  refreshBuyerCart();
}

function removeBuyerCartItem(productId) {
  buyerCart = buyerCart.filter((item) => item.id !== productId);
  refreshBuyerCart();
}

function clearBuyerCart() {
  buyerCart = [];
  refreshBuyerCart();
}

function refreshBuyerCart() {
  const cartEl = document.getElementById("buyerCartItems");
  const totalEl = document.getElementById("buyerGrandTotal");
  const badgeEl = document.getElementById("headerCartBadge");

  const totalQty = buyerCart.reduce((acc, item) => acc + item.qty, 0);
  if (badgeEl) badgeEl.textContent = String(totalQty);

  if (!cartEl || !totalEl) return;

  if (buyerCart.length === 0) {
    cartEl.innerHTML = `<div style="color:#4b6358;">Your cart is empty. Click <strong>+ Add to Cart</strong> on any memory item above.</div>`;
    totalEl.textContent = "$8.00";
    return;
  }

  cartEl.innerHTML = buyerCart
    .map(
      (item) => `
      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; padding:10px 0; border-bottom:1px solid #dcfce7;">
        <div>
          <strong>${item.emoji || "🌿"} ${item.name}</strong>
          <span style="font-size:0.78rem; color:#15803d; font-weight:700;"> • ${item.seller}</span>
          <span style="font-size:0.82rem; color:#4b6358;"> ($${Number(item.price).toFixed(2)} each)</span>
        </div>
        <div style="display:flex; align-items:center; gap:7px;">
          <button type="button" onclick="changeBuyerCartQty(${item.id}, -1)" style="width:28px; height:28px; border-radius:6px; border:1px solid #15803d; background:#f0fdf4; color:#14532d; font-weight:800; cursor:pointer;">-</button>
          <span style="font-weight:700; min-width:18px; text-align:center;">${item.qty}</span>
          <button type="button" onclick="changeBuyerCartQty(${item.id}, 1)" style="width:28px; height:28px; border-radius:6px; border:1px solid #15803d; background:#15803d; color:#ffffff; font-weight:800; cursor:pointer;">+</button>
          <strong style="min-width:66px; text-align:right; color:#14532d;">$${(item.price * item.qty).toFixed(2)}</strong>
          <button type="button" onclick="removeBuyerCartItem(${item.id})" style="background:none; border:none; color:#dc2626; font-weight:800; font-size:0.85rem; cursor:pointer; padding:2px 6px;">✕</button>
        </div>
      </div>
    `
    )
    .join("");

  const subtotal = buyerCart.reduce((sum, item) => sum + item.price * item.qty, 0);
  totalEl.textContent = `$${(subtotal + 8).toFixed(2)}`;
}

function togglePaymentFields() {
  const checked = document.querySelector('input[name="paymentMethod"]:checked');
  const method = checked ? checked.value : "International Card (Visa/Master)";
  const cardBox = document.getElementById("cardPaymentBox");
  const altNote = document.getElementById("altPaymentNote");
  if (!cardBox || !altNote) return;

  if (method === "International Card (Visa/Master)") {
    cardBox.style.display = "grid";
    altNote.style.display = "none";
  } else {
    cardBox.style.display = "none";
    altNote.style.display = "block";
    altNote.textContent = "Selected: Complete digital transfer via official CeylonMemo checkout reference.";
  }
}

async function placeBuyerHotelOrder(buyerName, country) {
  const fb = document.getElementById("buyerOrderFeedback");
  const hotel = document.getElementById("checkoutHotel").value.trim();
  const room = document.getElementById("checkoutRoom").value.trim() || "Front Desk";
  const checkOut = document.getElementById("checkoutDate").value;
  const checkedMethod = document.querySelector('input[name="paymentMethod"]:checked');
  const paymentMethod = checkedMethod ? checkedMethod.value : "International Card (Visa/Master)";

  if (buyerCart.length === 0) {
    fb.style.color = "#dc2626";
    fb.textContent = "Please add at least one item to your cart before paying.";
    return;
  }
  if (!hotel || !checkOut) {
    fb.style.color = "#dc2626";
    fb.textContent = "Please enter your Hotel Name and Check-Out Date.";
    return;
  }

  let paymentRef = "WALLET-PAID";
  if (paymentMethod === "International Card (Visa/Master)") {
    const rawRef = (document.getElementById("payCardRef")?.value || "").trim();
    paymentRef = rawRef ? `CARD-${rawRef.slice(-4)}` : "CARD-PAID";
  }

  const primaryShop = buyerCart[0]?.seller || "Matale Spice Co.";
  const subtotal = buyerCart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const newOrder = {
    id: "CM-" + Math.floor(100000 + Math.random() * 900000),
    buyerName,
    country,
    hotel,
    room,
    checkOut,
    shopName: primaryShop,
    paymentMethod,
    paymentRef,
    paymentStatus: "Paid Online",
    itemsSummary: buyerCart.map((i) => `${i.name} (${i.seller}) x${i.qty}`).join(", "),
    orderDate: new Date().toISOString().slice(0, 10),
    total: (subtotal + 8).toFixed(2),
    status: "Scheduled for Hotel Delivery",
    receivedByBuyer: false
  };

  memoryStore.orders.unshift(newOrder);
  buyerLastKnownOrderStatuses[newOrder.id] = newOrder.status;
  if (typeof saveState === "function") {
    saveState();
  }

  if (typeof saveOrderToSupabase === "function") {
    await saveOrderToSupabase(newOrder);
  }

  pushBuyerOrderNotification(buyerName, newOrder.id, newOrder.status);

  buyerCart = [];
  refreshBuyerCart();
  await refreshBuyerOrders(buyerName, true);
  refreshBuyerNotificationsPanel(buyerName);

  fb.style.color = "#15803d";
  fb.textContent = `✔ Online Payment (${paymentMethod}) confirmed for Order #${newOrder.id} — delivering to ${hotel} before ${checkOut}.`;
}

// Buyer confirms parcel received ("ඕඩර් එක ගත්තා")
async function confirmBuyerOrderReceived(orderId, buyerName) {
  const order = memoryStore.orders.find((o) => o.id === orderId && o.buyerName === buyerName);
  if (!order) return;
  order.receivedByBuyer = true;
  order.status = "Received by Buyer";
  buyerLastKnownOrderStatuses[order.id] = order.status;
  if (typeof saveState === "function") {
    saveState();
  }

  if (typeof updateOrderStatusInSupabase === "function") {
    await updateOrderStatusInSupabase(orderId, order.status);
  }

  pushBuyerOrderNotification(buyerName, order.id, "Received by Buyer — Parcel confirmed!");
  await refreshBuyerOrders(buyerName, true);
  refreshBuyerNotificationsPanel(buyerName);
}

async function cancelBuyerOrder(orderId, buyerName) {
  const order = memoryStore.orders.find((o) => o.id === orderId && o.buyerName === buyerName);
  if (!order) return;
  if (
    order.status === "Delivered at Reception" ||
    order.status === "Received by Buyer" ||
    order.status === "Cancelled by Buyer"
  ) {
    return;
  }
  order.status = "Cancelled by Buyer";
  buyerLastKnownOrderStatuses[order.id] = order.status;
  if (typeof saveState === "function") {
    saveState();
  }

  if (typeof updateOrderStatusInSupabase === "function") {
    await updateOrderStatusInSupabase(orderId, order.status);
  }

  pushBuyerOrderNotification(buyerName, order.id, "Cancelled by Buyer");
  await refreshBuyerOrders(buyerName, true);
  refreshBuyerNotificationsPanel(buyerName);
}

function refreshBuyerNotificationsPanel(buyerName) {
  ensureBuyerStoreExtensions(buyerName);
  const listEl = document.getElementById("buyerNotificationsList");
  const badgeEl = document.getElementById("headerNotifBadge");

  const mine = memoryStore.buyerNotifications.filter((n) => n.buyerName === buyerName);
  const unreadCount = mine.filter((n) => !n.read).length;
  if (badgeEl) badgeEl.textContent = String(unreadCount);

  if (!listEl) return;

  if (mine.length === 0) {
    listEl.innerHTML = `<div style="font-size:0.84rem; color:#4b6358;">No status notifications yet. You will be notified whenever an order status changes.</div>`;
    return;
  }

  listEl.innerHTML = mine
    .slice(0, 8)
    .map(
      (n) => `
      <div style="background:${n.read ? "#f8fafc" : "#dcfce7"}; border:1px solid ${n.read ? "#cbd5e1" : "#86efac"}; border-radius:10px; padding:10px 12px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <div style="font-size:0.84rem; color:#14532d; font-weight:${n.read ? "600" : "800"};">
          ${n.read ? "📩" : "🆕"} ${n.message}
        </div>
        <span style="font-size:0.74rem; color:#4b6358; white-space:nowrap;">${n.time || ""}</span>
      </div>
    `
    )
    .join("");
}

function markBuyerNotificationsRead(buyerName) {
  ensureBuyerStoreExtensions(buyerName);
  memoryStore.buyerNotifications.forEach((n) => {
    if (n.buyerName === buyerName) n.read = true;
  });
  if (typeof saveState === "function") {
    saveState();
  }
  refreshBuyerNotificationsPanel(buyerName);
}

async function refreshBuyerOrders(buyerName, skipStatusDiff = false) {
  const box = document.getElementById("buyerOrdersList");
  if (!box) return;
  if (typeof loadState === "function") {
    loadState();
  }
  ensureBuyerStoreExtensions(buyerName);

  if (typeof loadBuyerOrdersFromSupabase === "function") {
    const remoteOrders = await loadBuyerOrdersFromSupabase(buyerName);
    if (Array.isArray(remoteOrders) && remoteOrders.length > 0) {
      const mappedOrders = remoteOrders.map((ro) => ({
        id: ro.id,
        buyerName: ro.buyer_name || buyerName,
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

      const remoteIds = new Set(mappedOrders.map((m) => String(m.id)));
      const remainingOrders = (memoryStore.orders || []).filter((eo) => !remoteIds.has(String(eo.id)));
      memoryStore.orders = [...mappedOrders, ...remainingOrders];
      if (typeof saveState === "function") {
        saveState();
      }
    }
  }

  if (!skipStatusDiff) {
    syncOrderStatusNotifications(buyerName, false);
  } else {
    memoryStore.orders
      .filter((o) => o.buyerName === buyerName)
      .forEach((o) => {
        buyerLastKnownOrderStatuses[o.id] = o.status;
      });
  }

  const mine = memoryStore.orders.filter((o) => o.buyerName === buyerName);
  if (mine.length === 0) {
    box.innerHTML = `<p style="font-size:0.88rem; color:#4b6358;">No orders in your history yet.</p>`;
    return;
  }

  box.innerHTML = mine
    .map((o) => {
      const isReceived = Boolean(o.receivedByBuyer) || o.status === "Received by Buyer";
      const isCancelled = o.status.toLowerCase().includes("cancel") || o.status.toLowerCase().includes("reject");
      const canCancel = !isReceived && !isCancelled && o.status !== "Delivered at Reception";
      const canConfirmReceived = !isReceived && !isCancelled;

      return `
        <div style="border:1.5px solid #bbf7d0; background:#f0fdf4; border-radius:12px; padding:14px; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px;">
          <div>
            <strong>Order #${o.id}</strong> — <span style="font-size:0.92rem; color:#14532d; font-weight:800;">$${o.total}</span>
            <span style="margin-left:6px; background:#dcfce7; color:#14532d; font-size:0.72rem; font-weight:800; padding:2px 8px; border-radius:99px;">💳 ${o.paymentMethod || "Card"} (${o.paymentStatus || "Paid Online"})</span>
            <div style="font-size:0.84rem; color:#3f6251; margin-top:4px;">🏨 <strong>${o.hotel}</strong> (${o.room}) • Check-Out: ${o.checkOut}</div>
            ${o.itemsSummary ? `<div style="font-size:0.8rem; color:#14532d; margin-top:3px;">🧳 Items: ${o.itemsSummary}</div>` : ""}
          </div>
          <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">
            <span style="background:${isCancelled ? "#fee2e2" : "#dcfce7"}; color:${isCancelled ? "#991b1b" : "#14532d"}; border:1px solid ${isCancelled ? "#fca5a5" : "#86efac"}; font-size:0.78rem; font-weight:800; padding:5px 11px; border-radius:99px;">
              Status: ${o.status}
            </span>
            ${
              canConfirmReceived
                ? `<button type="button" onclick="confirmBuyerOrderReceived('${o.id}', '${buyerName}')" style="background:#15803d; color:#ffffff; border:none; padding:6px 12px; border-radius:8px; font-weight:700; font-size:0.78rem; cursor:pointer;">✔ Order Received</button>`
                : ""
            }
            <button type="button" onclick="openReviewComposer('${o.id}', '${buyerName}', '${(o.shopName || "Matale Spice Co.").replace(/'/g, "\\'")}')" style="background:#ffffff; color:#14532d; border:1.5px solid #15803d; padding:6px 12px; border-radius:8px; font-weight:700; font-size:0.78rem; cursor:pointer;">⭐ Write Review</button>
            ${
              canCancel
                ? `<button type="button" onclick="cancelBuyerOrder('${o.id}', '${buyerName}')" style="background:#dc2626; color:#ffffff; border:none; padding:6px 12px; border-radius:8px; font-weight:700; font-size:0.78rem; cursor:pointer;">Cancel Order</button>`
                : ""
            }
          </div>
        </div>
      `;
    })
    .join("");
}

// REVIEW COMPOSER (Star Ratings 1-5 + Text + Photo or Video)
function openReviewComposer(orderId, buyerName, shopName) {
  buyerActiveReviewOrderId = orderId;
  buyerSelectedStarRating = 5;
  buyerPendingReviewMedia = null;

  const composer = document.getElementById("buyerReviewComposer");
  if (!composer) return;

  composer.classList.remove("hidden");
  composer.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
      <h4 style="color:#14532d; margin:0; font-size:1rem;">⭐ Leave a Review for Order #${orderId} (${shopName})</h4>
      <button type="button" onclick="closeReviewComposer()" style="background:none; border:none; color:#dc2626; font-weight:800; font-size:1rem; cursor:pointer;">✕</button>
    </div>

    <div style="margin-bottom:12px;">
      <label style="display:block; font-size:0.82rem; font-weight:700; color:#14532d; margin-bottom:5px;">Star Rating</label>
      <div id="reviewStarButtons" style="display:flex; gap:6px;"></div>
    </div>

    <div style="margin-bottom:12px;">
      <label style="display:block; font-size:0.82rem; font-weight:700; color:#14532d; margin-bottom:5px;">Your Review Text *</label>
      <textarea id="reviewTextInput" rows="3" placeholder="Share how your souvenirs arrived at the hotel, packaging quality, and taste/craftsmanship..." style="width:100%; padding:10px; border:1px solid #86efac; border-radius:8px; background:#ffffff; font-size:0.88rem;"></textarea>
    </div>

    <div style="margin-bottom:12px;">
      <label style="display:block; font-size:0.82rem; font-weight:700; color:#14532d; margin-bottom:5px;">Attach Photo or Video (Optional)</label>
      <input type="file" id="reviewMediaFile" accept="image/*,video/*" onchange="handleReviewMediaChange(event)" style="font-size:0.82rem; color:#14532d;" />
      <div id="reviewMediaPreview" style="margin-top:8px;"></div>
    </div>

    <button type="button" onclick="submitBuyerReview('${orderId}', '${buyerName.replace(/'/g, "\\'")}', '${shopName.replace(/'/g, "\\'")}')" style="background:#15803d; color:#ffffff; border:none; padding:10px 18px; border-radius:9px; font-weight:700; font-size:0.86rem; cursor:pointer;">Submit Review</button>
    <div id="reviewSubmitFeedback" style="margin-top:8px; font-size:0.84rem; font-weight:700;"></div>
  `;

  renderStarSelector();
  composer.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function closeReviewComposer() {
  buyerActiveReviewOrderId = null;
  buyerPendingReviewMedia = null;
  const composer = document.getElementById("buyerReviewComposer");
  if (composer) {
    composer.classList.add("hidden");
    composer.innerHTML = "";
  }
}

function renderStarSelector() {
  const starBox = document.getElementById("reviewStarButtons");
  if (!starBox) return;
  starBox.innerHTML = [1, 2, 3, 4, 5]
    .map(
      (n) => `
      <button type="button" onclick="setReviewStarRating(${n})" style="font-size:1.3rem; padding:4px 8px; border-radius:8px; border:1px solid ${n <= buyerSelectedStarRating ? "#15803d" : "#cbd5e1"}; background:${n <= buyerSelectedStarRating ? "#dcfce7" : "#ffffff"}; cursor:pointer;">
        ${n <= buyerSelectedStarRating ? "★" : "☆"}
      </button>
    `
    )
    .join("");
}

function setReviewStarRating(rating) {
  buyerSelectedStarRating = rating;
  renderStarSelector();
}

function handleReviewMediaChange(event) {
  const file = event.target.files && event.target.files[0];
  const prevBox = document.getElementById("reviewMediaPreview");
  if (!file || !prevBox) {
    buyerPendingReviewMedia = null;
    return;
  }

  const isVideo = file.type.startsWith("video/");
  const mediaType = isVideo ? "video" : "image";
  const objectUrl = URL.createObjectURL(file);

  buyerPendingReviewMedia = {
    type: mediaType,
    name: file.name,
    dataUrl: objectUrl
  };

  prevBox.innerHTML = isVideo
    ? `<video src="${objectUrl}" controls style="max-width:100%; max-height:190px; border-radius:10px; border:1px solid #86efac;"></video>`
    : `<img src="${objectUrl}" alt="Review preview" style="max-width:100%; max-height:190px; border-radius:10px; border:1px solid #86efac; object-fit:cover;" />`;
}

function submitBuyerReview(orderId, buyerName, shopName) {
  const textInput = document.getElementById("reviewTextInput");
  const fb = document.getElementById("reviewSubmitFeedback");
  const comment = textInput ? textInput.value.trim() : "";

  if (!comment) {
    if (fb) {
      fb.style.color = "#dc2626";
      fb.textContent = "Please write a short review text before submitting.";
    }
    return;
  }

  ensureBuyerStoreExtensions(buyerName);
  const newReview = {
    id: "REV-" + Date.now(),
    orderId,
    buyerName,
    shopName,
    rating: buyerSelectedStarRating,
    comment,
    mediaType: buyerPendingReviewMedia ? buyerPendingReviewMedia.type : null,
    mediaUrl: buyerPendingReviewMedia ? buyerPendingReviewMedia.dataUrl : null,
    createdAt: "Just now"
  };

  memoryStore.reviews.unshift(newReview);
  if (typeof saveState === "function") {
    saveState();
  }
  refreshBuyerReviewsList();

  if (fb) {
    fb.style.color = "#15803d";
    fb.textContent = "✔ Thank you! Your review has been posted.";
  }

  setTimeout(() => {
    closeReviewComposer();
  }, 700);
}

function refreshBuyerReviewsList() {
  const listEl = document.getElementById("buyerReviewsList");
  if (!listEl) return;
  ensureBuyerStoreExtensions("Guest");

  if (!memoryStore.reviews.length) {
    listEl.innerHTML = `<p style="font-size:0.86rem; color:#4b6358;">No reviews posted yet.</p>`;
    return;
  }

  listEl.innerHTML = memoryStore.reviews
    .map((r) => {
      const starsStr = "★".repeat(r.rating || 5) + "☆".repeat(5 - (r.rating || 5));
      const mediaHtml = r.mediaUrl
        ? r.mediaType === "video"
          ? `<div style="margin-top:10px;"><video src="${r.mediaUrl}" controls style="max-width:100%; max-height:210px; border-radius:10px; border:1px solid #bbf7d0;"></video></div>`
          : `<div style="margin-top:10px;"><img src="${r.mediaUrl}" alt="Customer review photo" style="max-width:100%; max-height:210px; border-radius:10px; border:1px solid #bbf7d0; object-fit:cover;" /></div>`
        : "";

      return `
        <div style="border:1px solid #bbf7d0; background:#f0fdf4; border-radius:12px; padding:14px;">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px;">
            <div>
              <strong style="color:#14532d;">${r.buyerName}</strong>
              <span style="font-size:0.78rem; color:#15803d; font-weight:700;"> • Order #${r.orderId} • ${r.shopName}</span>
            </div>
            <span style="color:#d97706; font-weight:800; font-size:0.95rem;">${starsStr} (${r.rating}/5)</span>
          </div>
          <p style="font-size:0.88rem; color:#0f291e; margin-top:6px;">${r.comment}</p>
          ${mediaHtml}
          <div style="font-size:0.74rem; color:#6b7280; margin-top:6px;">${r.createdAt || ""}</div>
        </div>
      `;
    })
    .join("");
}

function openShopChat(shopName) {
  if (!buyerChatThreads[shopName]) {
    buyerChatThreads[shopName] = [
      { from: "shop", text: `Hello! You are chatting with ${shopName}. How can we assist with your souvenir & hotel delivery?` }
    ];
  }
  buyerActiveChatShop = shopName;
  refreshBuyerChat();
  scrollToBuyerSection("buyerChatSection");
}

function refreshBuyerChat() {
  const tabsEl = document.getElementById("buyerChatShopTabs");
  const msgEl = document.getElementById("buyerChatMessages");
  if (!tabsEl || !msgEl) return;

  const shopNames = Object.keys(buyerChatThreads);
  if (!shopNames.includes(buyerActiveChatShop) && shopNames.length) {
    buyerActiveChatShop = shopNames[0];
  }

  tabsEl.innerHTML = shopNames
    .map(
      (name) => `
      <button type="button" onclick="openShopChat('${name.replace(/'/g, "\\'")}')" style="padding:7px 13px; border-radius:99px; border:1.5px solid #15803d; background:${buyerActiveChatShop === name ? "#15803d" : "#ffffff"}; color:${buyerActiveChatShop === name ? "#ffffff" : "#14532d"}; font-weight:700; font-size:0.8rem; white-space:nowrap; cursor:pointer;">
        💬 ${name}
      </button>
    `
    )
    .join("");

  const thread = buyerChatThreads[buyerActiveChatShop] || [];
  msgEl.innerHTML = thread
    .map(
      (m) => `
      <div style="align-self:${m.from === "buyer" ? "flex-end" : "flex-start"}; max-width:82%; background:${m.from === "buyer" ? "#15803d" : "#ffffff"}; color:${m.from === "buyer" ? "#ffffff" : "#0f291e"}; border:${m.from === "buyer" ? "none" : "1px solid #86efac"}; padding:9px 13px; border-radius:12px; font-size:0.86rem; line-height:1.35;">
        ${m.text}
      </div>
    `
    )
    .join("");
  msgEl.scrollTop = msgEl.scrollHeight;
}

function sendBuyerChatMessage(event, buyerName) {
  event.preventDefault();
  const input = document.getElementById("buyerChatInput");
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;

  if (!buyerChatThreads[buyerActiveChatShop]) {
    buyerChatThreads[buyerActiveChatShop] = [];
  }

  buyerChatThreads[buyerActiveChatShop].push({ from: "buyer", text });
  input.value = "";
  refreshBuyerChat();

  setTimeout(() => {
    buyerChatThreads[buyerActiveChatShop].push({
      from: "shop",
      text: `Thanks ${buyerName}! ${buyerActiveChatShop} received your note: "${text}". We will match it with your hotel delivery schedule.`
    });
    refreshBuyerChat();
  }, 350);
}
