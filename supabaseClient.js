const SUPABASE_URL ="https://ctuorgdeinasydmbxzvp.supabase.co";
const SUPABASE_PUBLISHABLE_KEY ="sb_publishable_tWSmvcn8IimTp3HTuW7XMA_QYdBD8da";

const supabaseClient =
  window.supabase &&
  SUPABASE_PUBLISHABLE_KEY &&
  !SUPABASE_PUBLISHABLE_KEY.includes("PASTE_YOUR_FULL")
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
    : null;

function isSupabaseReady() {
  return Boolean(supabaseClient);
}

async function syncFromSupabase() {
  if (!isSupabaseReady()) return false;

  try {
    const [
      { data: products },
      { data: orders },
      { data: verifications },
      { data: payments },
      { data: samples },
      { data: logs },
      { data: users }
    ] = await Promise.all([
      supabaseClient.from("products").select("*").order("id", { ascending: false }),
      supabaseClient.from("orders").select("*").order("created_at", { ascending: false }),
      supabaseClient.from("seller_verifications").select("*").order("created_at", { ascending: false }),
      supabaseClient.from("subscription_payments").select("*").order("created_at", { ascending: false }),
      supabaseClient.from("sample_submissions").select("*").order("created_at", { ascending: false }),
      supabaseClient.from("admin_logs").select("*").order("created_at", { ascending: false }),
      supabaseClient.from("users").select("*")
    ]);

    if (Array.isArray(products) && products.length) {
      memoryStore.products = products.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        seller: p.seller,
        sellerEmail: p.seller_email,
        price: Number(p.price || 0),
        soldCount: Number(p.sold_count || 0),
        rating: Number(p.rating || 4.5),
        image: p.image_url || "",
        emoji: p.emoji || "🎁",
        status: p.status || "Pending Approval",
        desc: p.description || ""
      }));
    }

    if (Array.isArray(orders) && orders.length) {
      memoryStore.orders = orders.map((o) => ({
        id: o.id,
        buyerName: o.buyer_name,
        country: o.country,
        hotel: o.hotel,
        room: o.room,
        checkOut: o.check_out,
        itemsSummary: o.items_summary,
        total: Number(o.total || 0).toFixed(2),
        status: o.status,
        orderDate: o.order_date
      }));
    }

    if (Array.isArray(verifications)) {
      memoryStore.sellerVerifications = verifications.map((v) => ({
        id: v.id,
        sellerEmail: v.seller_email,
        sellerName: v.seller_name,
        shopName: v.shop_name,
        district: v.district,
        mode: v.mode,
        docType: v.doc_type,
        docNumber: v.doc_number,
        address: v.address,
        idPhotoUrl: v.id_photo_url || "",
        status: v.status
      }));
    }

    if (Array.isArray(payments)) {
      memoryStore.subscriptionPayments = payments.map((pay) => ({
        id: pay.id,
        sellerEmail: pay.seller_email,
        shopName: pay.shop_name,
        planName: pay.plan_name,
        billingCycle: pay.billing_cycle,
        amountLabel: pay.amount_label,
        method: pay.method,
        refNumber: pay.ref_number,
        accountLast4: pay.account_last4,
        status: pay.status
      }));
    }

    if (Array.isArray(samples)) {
      memoryStore.sampleSubmissions = samples.map((s) => ({
        id: s.id,
        sellerEmail: s.seller_email,
        shopName: s.shop_name,
        itemName: s.item_name,
        category: s.category,
        trackingNote: s.tracking_note,
        status: s.status
      }));
    }

    if (Array.isArray(logs)) {
      memoryStore.adminLogs = logs.map((l) => ({
        id: l.id,
        timestamp: l.created_at ? new Date(l.created_at).toLocaleString() : "",
        dateIso: l.date_iso,
        actor: l.actor,
        category: l.category,
        action: l.action,
        target: l.target,
        details: l.details
      }));
    }

    if (Array.isArray(users)) {
      const userMap = {};
      users.forEach((u) => {
        userMap[u.email] = {
          name: u.name,
          email: u.email,
          phone: u.phone,
          role: u.role,
          country: u.country,
          hotel: u.hotel,
          checkIn: u.check_in,
          checkOut: u.check_out,
          shopName: u.shop_name,
          district: u.district,
          plan: u.plan,
          billingCycle: u.billing_cycle,
          subscriptionStatus: u.subscription_status,
          verificationStatus: u.verification_status
        };
      });
      memoryStore.users = { ...memoryStore.users, ...userMap };
    }

    if (typeof saveState === "function") saveState();
    return true;
  } catch (err) {
    console.error("Supabase sync error:", err);
    return false;
  }
}

async function uploadMediaToSupabase(file, folder = "uploads") {
  if (!isSupabaseReady() || !file) return "";
  const safeName = `${folder}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const { error } = await supabaseClient.storage
    .from("ceylonmemo-media")
    .upload(safeName, file, { upsert: false });

  if (error) {
    console.error("Storage upload error:", error);
    return "";
  }
  const { data } = supabaseClient.storage.from("ceylonmemo-media").getPublicUrl(safeName);
  return data?.publicUrl || "";
}
async function saveUserToSupabase(userObj) {
  if (!isSupabaseReady() || !userObj || !userObj.email) return false;

  try {
    const payload = {
      email: userObj.email,
      name: userObj.name,
      phone: userObj.phone || null,
      role: userObj.role,
      country: userObj.country || null,
      hotel: userObj.hotel || null,
      check_in: userObj.checkIn || null,
      check_out: userObj.checkOut || null,
      shop_name: userObj.shopName || null,
      district: userObj.district || null,
      plan: userObj.plan || null,
      billing_cycle: userObj.billingCycle || null,
      subscription_status: userObj.subscriptionStatus || "Pending Selection",
      verification_status: userObj.verificationStatus || "Unverified"
    };

    const res = await fetch(`${SUPABASE_URL}/rest/v1/users`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SUPABASE_PUBLISHABLE_KEY,
        "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
        "Prefer": "return=representation"
      },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("Supabase user save HTTP error:", res.status, text);
      return false;
    }

    return true;
  } catch (err) {
    console.error("Supabase user save exception:", err);
    return false;
  }
}
async function loadSellerProfileFromSupabase(email) {
  if (!isSupabaseReady() || !email) return null;

  try {
    const encodedEmail = encodeURIComponent(email);
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/users?email=eq.${encodedEmail}&select=*`,
      {
        method: "GET",
        headers: {
          "apikey": SUPABASE_PUBLISHABLE_KEY,
          "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
        }
      }
    );

    if (!res.ok) return null;
    const rows = await res.json();
    return rows && rows.length > 0 ? rows[0] : null;
  } catch (err) {
    console.error("Seller profile load error:", err);
    return null;
  }
}

async function updateSellerProfileInSupabase(email, updatesObj) {
  if (!isSupabaseReady() || !email || !updatesObj) return false;

  try {
    const encodedEmail = encodeURIComponent(email);
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/users?email=eq.${encodedEmail}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_PUBLISHABLE_KEY,
          "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
          "Prefer": "return=representation"
        },
        body: JSON.stringify(updatesObj)
      }
    );

    return res.ok;
  } catch (err) {
    console.error("Seller profile update error:", err);
    return false;
  }
}
async function loadSellerProductsFromSupabase(sellerEmail) {
  if (!isSupabaseReady() || !sellerEmail) return null;

  try {
    const encodedEmail = encodeURIComponent(sellerEmail);
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/products?seller_email=eq.${encodedEmail}&select=*`,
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
    console.error("Seller products load error:", err);
    return null;
  }
}

async function saveProductToSupabase(productObj) {
  if (!isSupabaseReady() || !productObj) return false;

  try {
    const payload = {
      name: productObj.name,
      category: productObj.category,
      price: Number(productObj.price),
      weight: productObj.weight || null,
      packaging: productObj.packaging || null,
      description: productObj.desc || null,
      seller_name: productObj.seller || null,
      seller_email: productObj.sellerEmail,
      status: productObj.status || "Pending Approval"
    };

    const res = await fetch(`${SUPABASE_URL}/rest/v1/products`, {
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
    console.error("Product save error:", err);
    return false;
  }
}
async function loadSellerOrdersFromSupabase(shopName) {
  if (!isSupabaseReady()) return null;

  try {
    const query = shopName
      ? `${SUPABASE_URL}/rest/v1/orders?shop_name=eq.${encodeURIComponent(shopName)}&select=*`
      : `${SUPABASE_URL}/rest/v1/orders?select=*`;

    const res = await fetch(query, {
      method: "GET",
      headers: {
        "apikey": SUPABASE_PUBLISHABLE_KEY,
        "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
      }
    });

    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.error("Seller orders load error:", err);
    return null;
  }
}

async function updateOrderStatusInSupabase(orderId, newStatus) {
  if (!isSupabaseReady() || !orderId || !newStatus) return false;

  try {
    const encodedId = encodeURIComponent(orderId);
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/orders?id=eq.${encodedId}`,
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
    console.error("Order status update error:", err);
    return false;
  }
}
