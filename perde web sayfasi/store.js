const PerdeStore = (function () {
  // YENİ SUPABASE PROJENİN BİLGİLERİNİ BURAYA YAPIŞTIR
  const SUPABASE_URL = "https://ubgffxfduniusviidxcj.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InViZ2ZmeGZkdW5pdXN2aWlkeGNqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MTYxNzksImV4cCI6MjExMjk5MjE3OX0.eguaZ-SdHi1MfyqJwPqCeQYdIaM49ch178s0rEbfrpA";
  const STORAGE_BUCKET = "perde-gorselleri";
  const SESSION_KEY = "dekor_perde_sb_session";

   const DEFAULT_PRODUCTS = [
    {
      id: "PL-05",
      kod: "PL-05",
      tur: "plise",
      ad: "Isı Kontrollü Plise Perde",
      birim_fiyat: 1100,
      indirim_fiyat: null,
      rozet: "Özel Ölçü",
      min_m2: 1,
      varsayilan_pile: 3,
      renkler: ["beyaz", "krem", "gri"],
      fotolar: ["images/cat-plise.jpg"],
      aciklama: "Cam balkon ve pencere için özel ölçü ısı yalıtımlı plise perde."
    },
    {
      id: "ZB-14",
      kod: "ZB-14",
      tur: "zebra",
      ad: "Krem Dokulu Zebra Perde",
      birim_fiyat: 950,
      indirim_fiyat: null,
      rozet: "Çok Satan",
      min_m2: 1,
      varsayilan_pile: 3,
      renkler: ["krem", "beyaz", "bej"],
      fotolar: ["images/cat-zebra.jpg"],
      aciklama: "Gündüz ve akşam ışık ayarı yapılabilen şık zebra perde."
    },
    {
      id: "TL-11",
      kod: "TL-11",
      tur: "tul",
      ad: "Keten Dokulu Tül Perde",
      birim_fiyat: 450,
      indirim_fiyat: null,
      rozet: "",
      min_m2: 1,
      varsayilan_pile: 3,
      renkler: ["beyaz", "krem"],
      fotolar: ["images/cat-tul.jpg"],
      aciklama: "Salon ve oturma odaları için dökümlü keten görünümlü tül."
    },
    {
      id: "FN-08",
      kod: "FN-08",
      tur: "fon",
      ad: "Kadife Dokulu Fon Perde",
      birim_fiyat: 750,
      indirim_fiyat: null,
      rozet: "Yeni",
      min_m2: 1,
      varsayilan_pile: 3,
      renkler: ["krem", "kahve", "gri"],
      fotolar: ["images/cat-fon.jpg"],
      aciklama: "Mekâna derinlik katan özel dikim fon perde."
    }
  ];

  const DEFAULT_SUBCATEGORIES = [
    { id: "sub-zebra-keten", tur: "zebra", ad: "Keten Dokulu", slug: "keten-dokulu", sira: 1 },
    { id: "sub-zebra-simli", tur: "zebra", ad: "Simli & Parlak", slug: "simli-parlak", sira: 2 },
    { id: "sub-plise-balkon", tur: "plise", ad: "Cam Balkon", slug: "cam-balkon", sira: 3 },
    { id: "sub-tul-keten", tur: "tul", ad: "Keten Tül", slug: "keten-tul", sira: 4 },
    { id: "sub-fon-kadife", tur: "fon", ad: "Kadife Fon", slug: "kadife-fon", sira: 5 }
  ];

  function slugifyTr(text) {
    return String(text || "")
      .trim()
      .toLowerCase()
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ş/g, "s")
      .replace(/ı/g, "i")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function isConfigured() {
    return (
      SUPABASE_URL &&
      !SUPABASE_URL.includes("BURAYA_") &&
      SUPABASE_ANON_KEY &&
      !SUPABASE_ANON_KEY.includes("BURAYA_")
    );
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // --- OTURUM (AUTH) YÖNETİMİ ---
  function getSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed.expires_at && Date.now() / 1000 > parsed.expires_at - 30) {
        sessionStorage.removeItem(SESSION_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  async function loginAsync(email, password) {
    if (!isConfigured()) throw new Error("store.js içine Supabase bilgileri girilmemiş.");
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY.trim(),
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email: email.trim(), password })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error_description || data.msg || "E-posta veya şifre hatalı.");
    }
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    return data;
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
  }

  function dbHeaders(extra = {}, requireAdmin = false) {
    const cleanKey = SUPABASE_ANON_KEY.trim();
    const session = getSession();
    const token = session?.access_token || cleanKey;

    if (requireAdmin && !session?.access_token) {
      throw new Error("Oturum süreniz dolmuş, lütfen tekrar giriş yapın.");
    }

    const headers = {
      apikey: cleanKey,
      "Content-Type": "application/json",
      ...extra
    };
    if (token.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }

  // --- META ALAN AYRIŞTIRMA (indirim_fiyat, rozet ve alt_kategori) ---
  function parseDescriptionMeta(rawDesc) {
    const text = String(rawDesc || "");
    let indirimFiyat = null;
    let rozet = "";
    let altKategori = "";

    const lines = text.split("\n");
    const cleanLines = [];

    for (const line of lines) {
      const trimmed = line.trim();
      const promoMatch = trimmed.match(/^\[(?:indirim_fiyat|indirim)\s*:\s*([0-9.,]+)\]$/i);
      if (promoMatch) {
        const parsed = Number(promoMatch[1].replace(",", "."));
        if (!isNaN(parsed) && parsed > 0) indirimFiyat = parsed;
        continue;
      }

      const badgeMatch = trimmed.match(/^\[(?:rozet|etiket)\s*:\s*([^\]]+)\]$/i);
      if (badgeMatch) {
        rozet = badgeMatch[1].trim();
        continue;
      }

      const subMatch = trimmed.match(/^\[(?:alt_kategori|sub)\s*:\s*([^\]]+)\]$/i);
      if (subMatch) {
        altKategori = slugifyTr(subMatch[1]);
        continue;
      }

      cleanLines.push(line);
    }

    return {
      indirim_fiyat: indirimFiyat,
      rozet,
      alt_kategori: altKategori,
      aciklama: cleanLines.join("\n").trim()
    };
  }

  function buildDescriptionWithMeta(item) {
    const metaLines = [];
    const promo = Number(item.indirim_fiyat);
    if (!isNaN(promo) && promo > 0) {
      metaLines.push(`[indirim_fiyat: ${promo}]`);
    }
    const rozet = String(item.rozet || "").trim();
    if (rozet) {
      metaLines.push(`[rozet: ${rozet}]`);
    }
    const altKategori = slugifyTr(item.alt_kategori || "");
    if (altKategori) {
      metaLines.push(`[alt_kategori: ${altKategori}]`);
    }
    const body = String(item.aciklama || "").trim();
    return [...metaLines, body].filter(Boolean).join("\n");
  }

  // --- VERİ DÖNÜŞÜMLERİ ---
  function mapDbToProduct(row) {
    const parsed = parseDescriptionMeta(row.aciklama || "");
    const rowPromo = row.indirim_fiyat !== undefined && row.indirim_fiyat !== null
      ? Number(row.indirim_fiyat)
      : parsed.indirim_fiyat;
    const rowRozet = row.rozet !== undefined && row.rozet !== null
      ? String(row.rozet).trim()
      : parsed.rozet;

    return {
      id: row.id,
      kod: row.kod,
      tur: row.tur,
      ad: row.ad,
      birim_fiyat: Number(row.birim_fiyat || 0),
      indirim_fiyat: rowPromo && !isNaN(rowPromo) && rowPromo > 0 ? rowPromo : null,
      rozet: rowRozet,
      alt_kategori: parsed.alt_kategori || "",
      min_m2: Number(row.min_m2 || 1),
      varsayilan_pile: Number(row.varsayilan_pile || 3),
      renkler: Array.isArray(row.renkler) ? row.renkler : [],
      fotolar: Array.isArray(row.fotolar) ? row.fotolar : [],
      aciklama: parsed.aciklama
    };
  }

  function mapProductToDb(item) {
    return {
      id: item.id || item.kod,
      kod: item.kod || item.id,
      tur: item.tur,
      ad: item.ad,
      birim_fiyat: Number(item.birim_fiyat || 0),
      min_m2: Number(item.min_m2 || 1),
      varsayilan_pile: Number(item.varsayilan_pile || 3),
      renkler: Array.isArray(item.renkler) ? item.renkler : [],
      fotolar: Array.isArray(item.fotolar) ? item.fotolar : [],
      aciklama: buildDescriptionWithMeta(item)
    };
  }

  function mapDbToRef(row) {
    return {
      id: row.id,
      baslik: row.baslik,
      tur: row.tur,
      konum: row.konum || "",
      not: row.not_metni || "",
      foto: row.foto || ""
    };
  }

  function mapRefToDb(item) {
    return {
      id: item.id,
      baslik: item.baslik,
      tur: item.tur,
      konum: item.konum || "",
      not_metni: item.not || "",
      foto: item.foto || ""
    };
  }

  // --- ÜRÜN İŞLEMLERİ ---
  async function getAllAsync() {
    if (!isConfigured()) return [...DEFAULT_PRODUCTS];
    const url = `${SUPABASE_URL}/rest/v1/urunler?select=*&order=olusturulma_tarihi.desc`;
    const res = await fetch(url, { headers: dbHeaders() });
    if (!res.ok) throw new Error(`Ürünler çekilemedi (${res.status}): ${await res.text()}`);
    return (await res.json()).map(mapDbToProduct);
  }

  async function upsertAsync(item) {
    const payload = mapProductToDb(item);
    if (!isConfigured()) return { ...item, ...payload };
    const url = `${SUPABASE_URL}/rest/v1/urunler?on_conflict=id`;
    const res = await fetch(url, {
      method: "POST",
      headers: dbHeaders({ Prefer: "resolution=merge-duplicates,return=representation" }, true),
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("Ürün kaydedilemedi: " + (await res.text()));
    const data = await res.json();
    return data[0] ? mapDbToProduct(data[0]) : { ...item, ...payload };
  }

  async function removeAsync(id) {
    if (!isConfigured()) return;
    const url = `${SUPABASE_URL}/rest/v1/urunler?id=eq.${encodeURIComponent(id)}`;
    const res = await fetch(url, {
      method: "DELETE",
      headers: dbHeaders({}, true)
    });
    if (!res.ok) throw new Error("Ürün silinemedi: " + res.status);
  }

  async function resetDefaultsAsync() {
    for (const p of DEFAULT_PRODUCTS) {
      await upsertAsync(p);
    }
    return getAllAsync();
  }

  // --- YAYINDAKİ REFERANSLAR ---
  async function getReferencesAsync() {
    if (!isConfigured()) return [];
    const url = `${SUPABASE_URL}/rest/v1/referanslar?select=*&order=olusturulma_tarihi.desc`;
    const res = await fetch(url, { headers: dbHeaders() });
    if (!res.ok) throw new Error("Referanslar çekilemedi: " + res.status);
    return (await res.json()).map(mapDbToRef);
  }

  async function addReferenceAsync(refItem) {
    const payload = mapRefToDb(refItem);
    const url = `${SUPABASE_URL}/rest/v1/referanslar?on_conflict=id`;
    const res = await fetch(url, {
      method: "POST",
      headers: dbHeaders({ Prefer: "resolution=merge-duplicates,return=representation" }, true),
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("Referans kaydedilemedi: " + (await res.text()));
    const data = await res.json();
    return data[0] ? mapDbToRef(data[0]) : refItem;
  }

  async function removeReferenceAsync(id) {
    const url = `${SUPABASE_URL}/rest/v1/referanslar?id=eq.${encodeURIComponent(id)}`;
    const res = await fetch(url, {
      method: "DELETE",
      headers: dbHeaders({}, true)
    });
    if (!res.ok) throw new Error("Referans silinemedi: " + res.status);
  }

  // --- MÜŞTERİ REFERANS GÖNDERİMİ & ONAY KUYRUĞU ---
  function generatePendingId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return `ref-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  }

  async function submitPendingReferenceAsync(payload) {
    const body = {
      id: payload?.id || generatePendingId(),
      ...payload,
      onaylandi: false
    };
    const res = await fetch(`${SUPABASE_URL}/rest/v1/bekleyen_referanslar`, {
      method: "POST",
      headers: dbHeaders({ Prefer: "return=minimal" }, false),
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error(`Kayıt başarısız (HTTP ${res.status}): ${await res.text()}`);
  }

  async function getPendingReferencesAsync() {
    const url = `${SUPABASE_URL}/rest/v1/bekleyen_referanslar?onaylandi=eq.false&order=olusturulma_tarihi.desc`;
    const res = await fetch(url, { headers: dbHeaders({}, true) });
    if (!res.ok) throw new Error(`Bekleyenler çekilemedi (HTTP ${res.status})`);
    return res.json();
  }

  async function approvePendingReferenceAsync(item) {
    await addReferenceAsync({
      id: "REF-" + Date.now(),
      tur: item.tur,
      konum: item.konum || "",
      baslik: item.baslik,
      not: item.yorum || "",
      foto: item.foto
    });
    const res = await fetch(`${SUPABASE_URL}/rest/v1/bekleyen_referanslar?id=eq.${encodeURIComponent(item.id)}`, {
      method: "PATCH",
      headers: dbHeaders({ Prefer: "return=minimal" }, true),
      body: JSON.stringify({ onaylandi: true })
    });
    if (!res.ok) throw new Error(`Durum güncellenemedi (HTTP ${res.status})`);
  }

  async function rejectPendingReferenceAsync(id) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/bekleyen_referanslar?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: dbHeaders({}, true)
    });
    if (!res.ok) throw new Error(`Silinemedi (HTTP ${res.status})`);
  }

  // --- STORAGE GÖRSEL YÜKLEME ---
  async function uploadImageAsync(fileOrDataUrl, folder = "genel") {
    if (!isConfigured()) {
      throw new Error("Önce store.js içine Supabase URL ve Anon Key girilmelidir.");
    }

    let blob;
    let ext = "jpg";

    if (typeof fileOrDataUrl === "string" && fileOrDataUrl.startsWith("data:")) {
      const arr = fileOrDataUrl.split(",");
      const mimeMatch = arr[0].match(/:(.*?);/);
      const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
      ext = mime.split("/")[1] || "jpg";
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) u8arr[n] = bstr.charCodeAt(n);
      blob = new Blob([u8arr], { type: mime });
    } else if (fileOrDataUrl instanceof Blob) {
      blob = fileOrDataUrl;
      const parts = (fileOrDataUrl.name || "").split(".");
      if (parts.length > 1) ext = parts.pop().toLowerCase();
    } else {
      throw new Error("Desteklenmeyen görsel formatı.");
    }

    const session = getSession();
    const authToken = session?.access_token || SUPABASE_ANON_KEY.trim();
    const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const uploadUrl = `${SUPABASE_URL}/storage/v1/object/${STORAGE_BUCKET}/${fileName}`;

    const res = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY.trim(),
        Authorization: `Bearer ${authToken}`,
        "Content-Type": blob.type || "image/jpeg",
        "x-upsert": "true"
      },
      body: blob
    });

    if (!res.ok) throw new Error("Görsel yüklenemedi: " + (await res.text()));
    return `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/${fileName}`;
  }

  // --- ALT KATEGORİ İŞLEMLERİ ---
  async function getSubcategoriesAsync(tur = "") {
    let list = [...DEFAULT_SUBCATEGORIES];
    if (isConfigured()) {
      try {
        const filterTur = tur ? `&tur=eq.${encodeURIComponent(tur)}` : "";
        const url = `${SUPABASE_URL}/rest/v1/alt_kategoriler?select=*${filterTur}&order=sira.asc,olusturulma_tarihi.asc`;
        const res = await fetch(url, { headers: dbHeaders() });
        if (res.ok) {
          const rows = await res.json();
          if (Array.isArray(rows) && rows.length > 0) {
            list = rows;
          }
        }
      } catch {
        // Tablo henüz yoksa varsayılan listeyi kullan
      }
    }
    if (tur) {
      return list.filter(item => String(item.tur).toLowerCase() === String(tur).toLowerCase());
    }
    return list;
  }

  async function addSubcategoryAsync({ tur, ad }) {
    const cleanTur = String(tur || "").trim().toLowerCase();
    const cleanAd = String(ad || "").trim();
    const slug = slugifyTr(cleanAd);
    if (!cleanTur || !cleanAd || !slug) {
      throw new Error("Geçerli bir ana kategori ve alt kategori adı girin.");
    }

    const row = {
      id: `sub-${cleanTur}-${slug}-${Date.now().toString(36)}`,
      tur: cleanTur,
      ad: cleanAd,
      slug,
      sira: 10
    };

    if (!isConfigured()) return row;

    const url = `${SUPABASE_URL}/rest/v1/alt_kategoriler`;
    const res = await fetch(url, {
      method: "POST",
      headers: dbHeaders({ Prefer: "return=representation" }, true),
      body: JSON.stringify(row)
    });
    if (!res.ok) throw new Error("Alt kategori eklenemedi: " + (await res.text()));
    const data = await res.json();
    return data[0] || row;
  }

  async function removeSubcategoryAsync(id) {
    if (!isConfigured()) return;
    const url = `${SUPABASE_URL}/rest/v1/alt_kategoriler?id=eq.${encodeURIComponent(id)}`;
    const res = await fetch(url, {
      method: "DELETE",
      headers: dbHeaders({}, true)
    });
    if (!res.ok) throw new Error("Alt kategori silinemedi: " + res.status);
  }

  const api = {
    isConfigured,
    slugifyTr,
    escapeHtml,
    getSession,
    loginAsync,
    logout,
    getAllAsync,
    upsertAsync,
    removeAsync,
    resetDefaultsAsync,
    getSubcategoriesAsync,
    addSubcategoryAsync,
    removeSubcategoryAsync,
    getReferencesAsync,
    addReferenceAsync,
    removeReferenceAsync,
    submitPendingReferenceAsync,
    getPendingReferencesAsync,
    approvePendingReferenceAsync,
    rejectPendingReferenceAsync,
    uploadImageAsync
  };

  if (typeof window !== "undefined") {
    window.PerdeStore = api;
  }

  return api;
})();
