"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { db, auth } from "../firebase";
import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  User,
} from "firebase/auth";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  updateDoc,
  doc,
  getDoc,
  setDoc,
} from "firebase/firestore";

type TalepDurumu = "Yeni" | "Arandı" | "Teklif Verildi" | "Anlaşıldı" | "İptal";
type SekmeTipi = "talepler" | "projeler" | "ozet";

interface Talep {
  id: string;
  ad: string;
  hizmet: string;
  tel: string;
  createdAt?: number;
  durum?: TalepDurumu;
  not?: string;
}

interface Proje {
  id: string;
  baslik: string;
  kategori: string;
  gorsel?: string;
  createdAt?: number;
}

interface BekleyenProje {
  id: string;
  file: File;
  onizleme: string;
  baslik: string;
  kategori: string;
}

interface Bildirim {
  mesaj: string;
  tip: "basari" | "hata" | "bilgi";
}

interface OnayModal {
  baslik: string;
  mesaj: string;
  onayMetni?: string;
  tehlikeli?: boolean;
  islem: () => Promise<void>;
}

const KATEGORILER = ["Pergola", "Kış Bahçesi", "Cam Balkon"] as const;
const DURUMLAR: TalepDurumu[] = [
  "Yeni",
  "Arandı",
  "Teklif Verildi",
  "Anlaşıldı",
  "İptal",
];

const DURUM_STIL: Record<TalepDurumu, string> = {
  Yeni: "bg-sky-500/15 text-sky-300 border-sky-500/35",
  Arandı: "bg-amber-500/15 text-amber-300 border-amber-500/35",
  "Teklif Verildi": "bg-violet-500/15 text-violet-300 border-violet-500/35",
  Anlaşıldı: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
  İptal: "bg-rose-500/15 text-rose-300 border-rose-500/35",
};

const DURUM_BAR_RENK: Record<TalepDurumu, string> = {
  Yeni: "bg-sky-400",
  Arandı: "bg-amber-400",
  "Teklif Verildi": "bg-violet-400",
  Anlaşıldı: "bg-emerald-400",
  İptal: "bg-rose-400",
};

const BASLIK_HAVUZU: Record<string, string[]> = {
  Pergola: [
    "Bioklimatik Pergola Uygulaması",
    "LED Işıklı Açılır Tavan Pergola",
    "Motorlu Raylı Pergola Sistemi",
    "Teras & Bahçe Pergola Projesi",
    "Ticari Mekan Pergola Tavan Sistemi",
    "Antrasit Alüminyum Pergola Uygulaması",
  ],
  "Kış Bahçesi": [
    "Modern Villa Kış Bahçesi",
    "Sürme Camlı Kış Bahçesi Uygulaması",
    "Isı Yalıtımlı Kış Bahçesi Projesi",
    "Bahçe Katı Cam Kış Bahçesi",
    "Dört Mevsim Cam Tavan Kış Bahçesi",
    "Müstakil Bahçe Kış Bahçesi Sistemi",
  ],
  "Cam Balkon": [
    "Isıcamlı Katlanır Cam Balkon Uygulaması",
    "Motorlu Giyotin Cam Balkon Sistemi",
    "Panoramik Sürme Cam Balkon Projesi",
    "Eşiksiz Sürgülü Teras Cam Kapama",
    "Temperli Füme Cam Balkon Uygulaması",
    "Alüminyum Profilli Balkon Camlama",
    "Dört Mevsim Yalıtımlı Cam Balkon",
  ],
};

function telefonRakamlar(tel: string): string {
  return tel.replace(/\D/g, "");
}

function whatsappLinki(tel: string, ad: string, hizmet: string): string {
  let numara = telefonRakamlar(tel);
  if (numara.startsWith("0090")) numara = numara.slice(2);
  else if (numara.startsWith("0")) numara = "90" + numara.slice(1);
  else if (numara.length === 10 && numara.startsWith("5")) numara = "90" + numara;

  const metin = encodeURIComponent(
    `Merhaba ${ad || ""}, Pratik Yapı'dan ${hizmet || "keşif"} talebiniz için ulaşıyoruz. Uygun olduğunuzda ölçü ve fiyat bilgisi paylaşabiliriz.`
  );
  return `https://wa.me/${numara}?text=${metin}`;
}

function tarihFormatla(ts?: number): string {
  if (!ts) return "Tarih kaydı yok";
  return new Date(ts).toLocaleString("tr-TR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function csvHucre(deger: string): string {
  const temiz = (deger || "").replace(/\r?\n/g, " ").replace(/"/g, '""');
  return `"${temiz}"`;
}

export default function AdminPage() {
  // Firebase Auth State
  const [kullanici, setKullanici] = useState<User | null>(null);
  const [authHazir, setAuthHazir] = useState(false);
  const [email, setEmail] = useState("");
  const [sifre, setSifre] = useState("");
  const [girisYapiliyor, setGirisYapiliyor] = useState(false);
  const [hata, setHata] = useState("");

  // Navigasyon & Bildirim
  const [aktifSekme, setAktifSekme] = useState<SekmeTipi>("talepler");
  const [bildirim, setBildirim] = useState<Bildirim | null>(null);
  const [onayModal, setOnayModal] = useState<OnayModal | null>(null);
  const [onayIslemSuruyor, setOnayIslemSuruyor] = useState(false);

  // Veriler
  const [talepler, setTalepler] = useState<Talep[]>([]);
  const [projeler, setProjeler] = useState<Proje[]>([]);
  const [veriCekiliyor, setVeriCekiliyor] = useState(false);
  const [veriHatasi, setVeriHatasi] = useState("");
  const [bugunTs, setBugunTs] = useState<number | null>(null);

  // Ana Sayfa Kapak (Hero) Görseli
  const [heroGorsel, setHeroGorsel] = useState("");
  const [heroYukleniyor, setHeroYukleniyor] = useState(false);

  // Talep Filtreleri & Manuel Ekleme
  const [arama, setArama] = useState("");
  const [durumFiltre, setDurumFiltre] = useState<"Tümü" | TalepDurumu>("Tümü");
  const [kopyalananId, setKopyalananId] = useState<string | null>(null);
  const [manuelFormAcik, setManuelFormAcik] = useState(false);
  const [yeniAd, setYeniAd] = useState("");
  const [yeniTel, setYeniTel] = useState("");
  const [yeniHizmet, setYeniHizmet] = useState("Pergola");
  const [yeniNot, setYeniNot] = useState("");
  const [manuelKaydediliyor, setManuelKaydediliyor] = useState(false);
  const oncekiNotRef = useRef<Record<string, string>>({});

  // Proje Yükleme & Düzenleme
  const [bekleyenler, setBekleyenler] = useState<BekleyenProje[]>([]);
  const [surukleniyor, setSurukleniyor] = useState(false);
  const [analizEdiliyor, setAnalizEdiliyor] = useState(false);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [yuklemeDurumu, setYuklemeDurumu] = useState("");
  const [topluIslemYapiliyor, setTopluIslemYapiliyor] = useState(false);
  const [projeKategoriFiltre, setProjeKategoriFiltre] = useState<string>("Tümü");
  const [seciliGorsel, setSeciliGorsel] = useState<Proje | null>(null);

  const bildir = (mesaj: string, tip: Bildirim["tip"] = "basari") => {
    setBildirim({ mesaj, tip });
  };

  useEffect(() => {
    if (!bildirim) return;
    const t = setTimeout(() => setBildirim(null), 3200);
    return () => clearTimeout(t);
  }, [bildirim]);

  useEffect(() => {
    const kapat = onAuthStateChanged(auth, (user) => {
      const b = new Date(); b.setHours(0, 0, 0, 0); setBugunTs(b.getTime());
      setKullanici(user);
      setAuthHazir(true);
    });
    return () => kapat();
  }, []);

  const verileriGetir = async (sessiz = false) => {
    if (!sessiz) setVeriCekiliyor(true);
    setVeriHatasi("");
    try {
      const [pSnap, tSnap] = await Promise.all([
        getDocs(collection(db, "projeler")),
        getDocs(collection(db, "talepler")),
      ]);

      const projeListesi = pSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Proje, "id">) }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

      const talepListesi = tSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Talep, "id">) }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

      const notMap: Record<string, string> = {};
      talepListesi.forEach((t) => {
        notMap[t.id] = t.not || "";
      });
      oncekiNotRef.current = notMap;

      setProjeler(projeListesi);
      setTalepler(talepListesi);

      try {
        const heroSnap = await getDoc(doc(db, "ayarlar", "hero"));
        setHeroGorsel((heroSnap.data()?.gorsel as string) || "");
      } catch (heroErr) {
        console.error("Kapak görseli okunamadı:", heroErr);
      }
    } catch (err: unknown) {
      const kod = (err as { code?: string })?.code || "";
      if (kod === "permission-denied") {
        setVeriHatasi(
          "Yetki hatası: Firebase Rules yayınlandığından ve bu hesabın Authentication'da tanımlı olduğundan emin ol."
        );
      } else {
        setVeriHatasi("Veriler yüklenirken bir sorun oluştu.");
      }
      console.error("Veri çekme hatası:", err);
    } finally {
      setVeriCekiliyor(false);
    }
  };

  useEffect(() => {
    if (kullanici) verileriGetir();
  }, [kullanici]);

  // Esc tuşu ile açık modalları kapat
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSeciliGorsel(null);
        if (!onayIslemSuruyor) setOnayModal(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onayIslemSuruyor]);

  // İstatistikler & Filtreli Listeler
  const istatistikler = useMemo(() => {
    const yeniSayisi = talepler.filter((t) => (t.durum || "Yeni") === "Yeni").length;
    const anlasilanSayisi = talepler.filter((t) => t.durum === "Anlaşıldı").length;
    const bugunGelen = bugunTs === null ? 0 : talepler.filter((t) => (t.createdAt || 0) >= bugunTs).length;

    const durumSayilari: Record<TalepDurumu, number> = {
      Yeni: 0,
      Arandı: 0,
      "Teklif Verildi": 0,
      Anlaşıldı: 0,
      İptal: 0,
    };
    talepler.forEach((t) => {
      const d = (t.durum || "Yeni") as TalepDurumu;
      if (durumSayilari[d] !== undefined) durumSayilari[d]++;
      else durumSayilari.Yeni++;
    });

    const kategoriSayilari: Record<string, number> = {
      Pergola: 0,
      "Kış Bahçesi": 0,
      "Cam Balkon": 0,
    };
    projeler.forEach((p) => {
      kategoriSayilari[p.kategori] = (kategoriSayilari[p.kategori] || 0) + 1;
    });

    return {
      yeniSayisi,
      anlasilanSayisi,
      bugunGelen,
      durumSayilari,
      kategoriSayilari,
    };
  }, [talepler, projeler, bugunTs]);

  const filtreliTalepler = useMemo(() => {
    const aranan = arama.trim().toLowerCase();
    return talepler.filter((t) => {
      const d = (t.durum || "Yeni") as TalepDurumu;
      if (durumFiltre !== "Tümü" && d !== durumFiltre) return false;
      if (!aranan) return true;
      return (
        (t.ad || "").toLowerCase().includes(aranan) ||
        (t.tel || "").toLowerCase().includes(aranan) ||
        (t.hizmet || "").toLowerCase().includes(aranan) ||
        (t.not || "").toLowerCase().includes(aranan)
      );
    });
  }, [talepler, arama, durumFiltre]);

  const filtreliProjeler = useMemo(() => {
    if (projeKategoriFiltre === "Tümü") return projeler;
    return projeler.filter((p) => p.kategori === projeKategoriFiltre);
  }, [projeler, projeKategoriFiltre]);

  // Auth İşlemleri
  const girisKontrol = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !sifre) {
      setHata("E-posta ve şifre alanlarını doldur.");
      return;
    }
    setHata("");
    setGirisYapiliyor(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), sifre);
      setSifre("");
    } catch (err: unknown) {
      const kod = (err as { code?: string })?.code || "";
      if (
        kod === "auth/invalid-credential" ||
        kod === "auth/user-not-found" ||
        kod === "auth/wrong-password"
      ) {
        setHata("E-posta veya şifre hatalı.");
      } else if (kod === "auth/invalid-email") {
        setHata("Geçerli bir e-posta adresi gir.");
      } else if (kod === "auth/operation-not-allowed") {
        setHata("Firebase Authentication içinde Email/Password kapalı görünüyor.");
      } else if (kod === "auth/too-many-requests") {
        setHata("Çok fazla hatalı deneme yapıldı, biraz bekleyip tekrar dene.");
      } else {
        setHata("Giriş yapılamadı, bilgilerini kontrol et.");
      }
      console.error(err);
    } finally {
      setGirisYapiliyor(false);
    }
  };

  const cikisYap = async () => {
    await signOut(auth);
    setTalepler([]);
    setProjeler([]);
    setBekleyenler([]);
    setHeroGorsel("");
  };

  // Ana Sayfa Kapak (Hero) İşlemleri
  const heroGorselSikistir = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const maxW = 1400;
          const oran = img.width > maxW ? maxW / img.width : 1;
          canvas.width = Math.round(img.width * oran);
          canvas.height = Math.round(img.height * oran);
          const ctx = canvas.getContext("2d");
          if (!ctx) return reject(new Error("Canvas hatası"));
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          let kalite = 0.78;
          let sonuc = canvas.toDataURL("image/jpeg", kalite);
          while (sonuc.length > 900_000 && kalite > 0.35) {
            kalite -= 0.1;
            sonuc = canvas.toDataURL("image/jpeg", kalite);
          }
          if (sonuc.length > 950_000) {
            return reject(new Error("Görsel çok büyük"));
          }
          resolve(sonuc);
        };
        img.onerror = reject;
        img.src = e.target?.result as string;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const heroGorselDegistir = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      bildir("Lütfen geçerli bir görsel dosyası seç.", "hata");
      e.target.value = "";
      return;
    }
    setHeroYukleniyor(true);
    try {
      const veri = await heroGorselSikistir(file);
      await setDoc(doc(db, "ayarlar", "hero"), {
        gorsel: veri,
        updatedAt: Date.now(),
      });
      setHeroGorsel(veri);
      bildir("Ana sayfa arka planı güncellendi!");
    } catch (err: unknown) {
      const kod = (err as { code?: string })?.code || "";
      if (kod === "permission-denied") {
        bildir("Yetki hatası: Firestore Rules'a ayarlar iznini ekleyip Publish et.", "hata");
      } else {
        bildir("Görsel kaydedilemedi. Boyutunu veya kuralları kontrol et.", "hata");
      }
      console.error(err);
    } finally {
      setHeroYukleniyor(false);
      e.target.value = "";
    }
  };

  const heroGorselKaldir = async () => {
    setHeroYukleniyor(true);
    try {
      await setDoc(doc(db, "ayarlar", "hero"), {
        gorsel: "",
        updatedAt: Date.now(),
      });
      setHeroGorsel("");
      bildir("Arka plan görseli kaldırıldı.", "bilgi");
    } catch (err) {
      bildir("Arka plan görseli kaldırılamadı.", "hata");
      console.error(err);
    } finally {
      setHeroYukleniyor(false);
    }
  };

  // Talep İşlemleri
  const talepDurumDegistir = async (id: string, yeniDurum: TalepDurumu) => {
    const eski = talepler.find((t) => t.id === id)?.durum || "Yeni";
    setTalepler((prev) =>
      prev.map((t) => (t.id === id ? { ...t, durum: yeniDurum } : t))
    );
    try {
      await updateDoc(doc(db, "talepler", id), { durum: yeniDurum });
      bildir(`Talep durumu "${yeniDurum}" olarak güncellendi.`);
    } catch (err) {
      setTalepler((prev) =>
        prev.map((t) => (t.id === id ? { ...t, durum: eski } : t))
      );
      bildir("Durum güncellenemedi.", "hata");
      console.error(err);
    }
  };

  const talepNotKaydet = async (id: string, yeniNotDegeri: string) => {
    const temiz = yeniNotDegeri.trim();
    if ((oncekiNotRef.current[id] || "") === temiz) return;
    try {
      await updateDoc(doc(db, "talepler", id), { not: temiz });
      oncekiNotRef.current[id] = temiz;
      bildir("Müşteri notu kaydedildi.", "bilgi");
    } catch (err) {
      bildir("Not kaydedilemedi.", "hata");
      console.error(err);
    }
  };

  const numaraKopyala = async (id: string, tel: string) => {
    try {
      await navigator.clipboard.writeText(tel);
      setKopyalananId(id);
      bildir("Telefon numarası kopyalandı.", "bilgi");
      setTimeout(() => setKopyalananId(null), 1800);
    } catch {
      bildir("Kopyalanamadı, numarayı seçip kopyala.", "hata");
    }
  };

  const talepSilOnayla = (t: Talep) => {
    setOnayModal({
      baslik: "Talebi Sil",
      mesaj: `${t.ad} (${t.tel}) kaydı kalıcı olarak silinecek. Emin misin?`,
      onayMetni: "Evet, Sil",
      tehlikeli: true,
      islem: async () => {
        await deleteDoc(doc(db, "talepler", t.id));
        setTalepler((prev) => prev.filter((item) => item.id !== t.id));
        bildir("Talep silindi.");
      },
    });
  };

  const manuelTalepEkle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!yeniAd.trim() || !yeniTel.trim()) {
      bildir("Ad ve telefon numarası zorunlu.", "hata");
      return;
    }
    setManuelKaydediliyor(true);
    try {
      const yeniKayit = {
        ad: yeniAd.trim(),
        tel: yeniTel.trim(),
        hizmet: yeniHizmet.trim() || "Pergola",
        durum: "Yeni" as TalepDurumu,
        not: yeniNot.trim(),
        createdAt: Date.now(),
      };
      const ref = await addDoc(collection(db, "talepler"), yeniKayit);
      oncekiNotRef.current[ref.id] = yeniKayit.not;
      setTalepler((prev) => [{ id: ref.id, ...yeniKayit }, ...prev]);
      setYeniAd("");
      setYeniTel("");
      setYeniHizmet("Pergola");
      setYeniNot("");
      setManuelFormAcik(false);
      bildir("Manuel talep başarıyla eklendi.");
    } catch (err) {
      bildir("Kayıt eklenirken hata oluştu.", "hata");
      console.error(err);
    } finally {
      setManuelKaydediliyor(false);
    }
  };

  const csvIndir = () => {
    if (filtreliTalepler.length === 0) {
      bildir("İndirilecek talep yok.", "bilgi");
      return;
    }
    const baslik = ["Tarih", "Ad Soyad", "Telefon", "Hizmet", "Durum", "Not"];
    const satirlar = filtreliTalepler.map((t) =>
      [
        csvHucre(tarihFormatla(t.createdAt)),
        csvHucre(t.ad),
        csvHucre(t.tel),
        csvHucre(t.hizmet),
        csvHucre(t.durum || "Yeni"),
        csvHucre(t.not || ""),
      ].join(";")
    );
    const icerik = "\uFEFF" + [baslik.join(";"), ...satirlar].join("\r\n");
    const blob = new Blob([icerik], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pratik-yapi-talepler-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    bildir(`${filtreliTalepler.length} kayıt Excel (CSV) olarak indirildi.`);
  };

  // Görsel Analiz & Sıkıştırma (Mevcut Akıllı Ayrıştırıcı Korundu)
  const gorselVerisiAnalizEt = (dataUrl: string, dosyaAdi = ""): Promise<string> => {
    return new Promise((resolve) => {
      const ad = dosyaAdi.toLowerCase();
      if (ad.includes("pergola")) return resolve("Pergola");
      if (ad.includes("kis") || ad.includes("kış") || ad.includes("bahce")) {
        return resolve("Kış Bahçesi");
      }
      if (
        ad.includes("balkon") ||
        ad.includes("giyotin") ||
        ad.includes("surme") ||
        ad.includes("cam")
      ) {
        return resolve("Cam Balkon");
      }

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const w = 160;
        const h = 160;
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve("Pergola");

        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h).data;

        const gri = new Float32Array(w * h);
        for (let i = 0; i < w * h; i++) {
          const idx = i * 4;
          gri[i] = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
        }

        let ustYatayLamel = 0;
        let ustKoyuKiris = 0;
        let ustSicakLed = 0;
        let ortaDikeyProfil = 0;
        let ortaParlakDisari = 0;
        let altKorkulukBant = 0;
        let altTamBoyCam = 0;
        let altBahceYesil = 0;

        const ustPikselSayisi = w * Math.floor(h * 0.42);
        const ortaPikselSayisi = w * Math.floor(h * 0.5);
        const altPikselSayisi = w * Math.floor(h * 0.35);

        for (let y = 1; y < h - 1; y++) {
          let satirYatayKenar = 0;
          for (let x = 1; x < w - 1; x++) {
            const p = y * w + x;
            const idx = p * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const parlaklik = gri[p];

            const gx =
              -gri[(y - 1) * w + (x - 1)] +
              gri[(y - 1) * w + (x + 1)] -
              2 * gri[y * w + (x - 1)] +
              2 * gri[y * w + (x + 1)] -
              gri[(y + 1) * w + (x - 1)] +
              gri[(y + 1) * w + (x + 1)];

            const gy =
              -gri[(y - 1) * w + (x - 1)] -
              2 * gri[(y - 1) * w + x] -
              gri[(y - 1) * w + (x + 1)] +
              gri[(y + 1) * w + (x - 1)] +
              2 * gri[(y + 1) * w + x] +
              gri[(y + 1) * w + (x + 1)];

            const absGx = Math.abs(gx);
            const absGy = Math.abs(gy);

            if (y < h * 0.42) {
              if (absGy > 110 && absGy > absGx * 1.25) ustYatayLamel++;
              if (parlaklik < 65 && Math.max(r, g, b) - Math.min(r, g, b) < 22) {
                ustKoyuKiris++;
              }
              if (r > 195 && g > 145 && b < 115) ustSicakLed++;
            }

            if (y >= h * 0.25 && y <= h * 0.75) {
              if (absGx > 115 && absGx > absGy * 1.35) ortaDikeyProfil++;
              if (parlaklik > 170) ortaParlakDisari++;
            }

            if (y >= h * 0.52 && y <= h * 0.82) {
              if (absGy > 130 && absGy > absGx * 1.4) satirYatayKenar++;
            }

            if (y > h * 0.65) {
              if (g > r + 12 && g > b + 12 && g > 50) altBahceYesil++;
              if (y > h * 0.78 && absGx > 115 && absGx > absGy * 1.4) altTamBoyCam++;
            }
          }
          if (satirYatayKenar > w * 0.35) altKorkulukBant++;
        }

        const rLamel = (ustYatayLamel / ustPikselSayisi) * 100;
        const rKoyuTavan = (ustKoyuKiris / ustPikselSayisi) * 100;
        const rLed = (ustSicakLed / ustPikselSayisi) * 100;
        const rDikeyCam = (ortaDikeyProfil / ortaPikselSayisi) * 100;
        const rParlakDis = (ortaParlakDisari / ortaPikselSayisi) * 100;
        const rBahce = (altBahceYesil / altPikselSayisi) * 100;
        const rTamBoyCam = (altTamBoyCam / (altPikselSayisi * 0.6)) * 100;

        const pergolaSkor =
          rLamel * 2.4 + rKoyuTavan * 0.9 + rLed * 4.5 - altKorkulukBant * 1.2;
        const camBalkonSkor =
          rDikeyCam * 2.6 +
          altKorkulukBant * 2.2 +
          rParlakDis * 0.45 -
          rBahce * 1.1 -
          rLed * 2.0;
        const kisBahcesiSkor =
          rBahce * 1.9 +
          rTamBoyCam * 2.2 +
          rDikeyCam * 1.4 +
          rLamel * 0.6 -
          altKorkulukBant * 1.5;

        const adaylar = [
          { kategori: "Pergola", skor: pergolaSkor },
          { kategori: "Cam Balkon", skor: camBalkonSkor },
          { kategori: "Kış Bahçesi", skor: kisBahcesiSkor },
        ];
        adaylar.sort((a, b) => b.skor - a.skor);
        resolve(adaylar[0].kategori);
      };
      img.onerror = () => resolve("Pergola");
      img.src = dataUrl;
    });
  };

  const tekDosyaAnalizEt = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const res = e.target?.result as string;
        if (!res) return resolve("Pergola");
        resolve(await gorselVerisiAnalizEt(res, file.name));
      };
      reader.onerror = () => resolve("Pergola");
      reader.readAsDataURL(file);
    });
  };

  const dosyalariIsle = async (dosyaListesi: File[]) => {
    const gorseller = dosyaListesi.filter((f) => f.type.startsWith("image/"));
    if (gorseller.length === 0) return;

    setAnalizEdiliyor(true);
    const sayac: Record<string, number> = {};
    projeler.forEach((p) => {
      sayac[p.kategori] = (sayac[p.kategori] || 0) + 1;
    });
    bekleyenler.forEach((b) => {
      sayac[b.kategori] = (sayac[b.kategori] || 0) + 1;
    });

    const yeniListe: BekleyenProje[] = [];
    for (let i = 0; i < gorseller.length; i++) {
      const file = gorseller[i];
      const kategori = await tekDosyaAnalizEt(file);
      const index = sayac[kategori] || 0;
      sayac[kategori] = index + 1;

      const havuz = BASLIK_HAVUZU[kategori] || ["Özel Yapı Uygulaması"];
      const baslik = havuz[index % havuz.length];

      yeniListe.push({
        id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        onizleme: URL.createObjectURL(file),
        baslik,
        kategori,
      });
    }

    setBekleyenler((prev) => [...prev, ...yeniListe]);
    setAnalizEdiliyor(false);
    bildir(`${yeniListe.length} fotoğraf analiz edildi ve hazırlandı.`, "bilgi");
  };

  const topluDosyaSecildi = async (e: React.ChangeEvent<HTMLInputElement>) => {
    await dosyalariIsle(Array.from(e.target.files || []));
    e.target.value = "";
  };

  const bekleyenGuncelle = (
    id: string,
    alan: "baslik" | "kategori",
    deger: string
  ) => {
    setBekleyenler((prev) =>
      prev.map((item, idx) => {
        if (item.id !== id) return item;
        if (alan === "kategori") {
          const havuz = BASLIK_HAVUZU[deger] || ["Özel Yapı Uygulaması"];
          return { ...item, kategori: deger, baslik: havuz[idx % havuz.length] };
        }
        return { ...item, baslik: deger };
      })
    );
  };

  const bekleyenSil = (id: string) => {
    setBekleyenler((prev) => {
      const silinen = prev.find((i) => i.id === id);
      if (silinen) URL.revokeObjectURL(silinen.onizleme);
      return prev.filter((item) => item.id !== id);
    });
  };

  const bekleyenleriTemizle = () => {
    bekleyenler.forEach((b) => URL.revokeObjectURL(b.onizleme));
    setBekleyenler([]);
  };

  const gorselSikistir = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const maxGenislik = 900;
          const oran = maxGenislik / img.width;
          canvas.width = img.width > maxGenislik ? maxGenislik : img.width;
          canvas.height = img.width > maxGenislik ? img.height * oran : img.height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.75));
        };
        img.onerror = reject;
      };
      reader.onerror = reject;
    });
  };

  const topluYayinla = async () => {
    if (bekleyenler.length === 0) return;
    setYukleniyor(true);
    try {
      for (let i = 0; i < bekleyenler.length; i++) {
        const item = bekleyenler[i];
        setYuklemeDurumu(`Yükleniyor: ${i + 1} / ${bekleyenler.length}`);
        const gorselData = await gorselSikistir(item.file);
        await addDoc(collection(db, "projeler"), {
          baslik: item.baslik.trim() || "Özel Yapı Uygulaması",
          kategori: item.kategori,
          gorsel: gorselData,
          createdAt: Date.now() + i,
        });
      }
      bekleyenleriTemizle();
      await verileriGetir(true);
      bildir("Tüm projeler siteye yayınlandı!");
    } catch (err) {
      bildir("Yükleme sırasında hata oldu. Yetkilerini kontrol et.", "hata");
      console.error(err);
    } finally {
      setYukleniyor(false);
      setYuklemeDurumu("");
    }
  };

  const yayindakiKategoriDegistir = async (id: string, yeniKategori: string) => {
    const eski = projeler.find((p) => p.id === id);
    const sayac = projeler.filter((p) => p.kategori === yeniKategori).length;
    const havuz = BASLIK_HAVUZU[yeniKategori] || ["Özel Yapı Uygulaması"];
    const yeniBaslik = havuz[sayac % havuz.length];

    setProjeler((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, kategori: yeniKategori, baslik: yeniBaslik } : p
      )
    );
    try {
      await updateDoc(doc(db, "projeler", id), {
        kategori: yeniKategori,
        baslik: yeniBaslik,
      });
      bildir(`Kategori "${yeniKategori}" olarak güncellendi.`, "bilgi");
    } catch (err) {
      if (eski) {
        setProjeler((prev) => prev.map((p) => (p.id === id ? eski : p)));
      }
      bildir("Kategori değiştirilemedi.", "hata");
      console.error(err);
    }
  };

  const yayindakiBaslikKaydet = async (id: string, yeniBaslik: string) => {
    if (!yeniBaslik.trim()) return;
    try {
      await updateDoc(doc(db, "projeler", id), { baslik: yeniBaslik.trim() });
      bildir("Proje başlığı güncellendi.", "bilgi");
    } catch (err) {
      bildir("Başlık kaydedilemedi.", "hata");
      console.error(err);
    }
  };

  const yayindakileriYenidenAyir = () => {
    if (projeler.length === 0) return;
    setOnayModal({
      baslik: "Tüm Projeleri Yeniden Ayır",
      mesaj: `${projeler.length} görsel tekrar analiz edilip otomatik kategori ve başlık alacak. Devam edilsin mi?`,
      onayMetni: "Evet, Yeniden Ayır",
      islem: async () => {
        setTopluIslemYapiliyor(true);
        try {
          const sayac: Record<string, number> = {};
          const guncelListe: Proje[] = [];
          for (const p of projeler) {
            const kategori = p.gorsel
              ? await gorselVerisiAnalizEt(p.gorsel, "")
              : "Pergola";
            const idx = sayac[kategori] || 0;
            sayac[kategori] = idx + 1;
            const havuz = BASLIK_HAVUZU[kategori] || ["Özel Yapı Uygulaması"];
            const baslik = havuz[idx % havuz.length];

            await updateDoc(doc(db, "projeler", p.id), { kategori, baslik });
            guncelListe.push({ ...p, kategori, baslik });
          }
          setProjeler(guncelListe);
          bildir("Tüm projeler başarıyla yeniden kategorize edildi.");
        } finally {
          setTopluIslemYapiliyor(false);
        }
      },
    });
  };

  const tumProjeleriSilOnayla = () => {
    if (projeler.length === 0) return;
    setOnayModal({
      baslik: "Tüm Projeleri Sil",
      mesaj: `Yayındaki ${projeler.length} fotoğrafın tamamı kalıcı olarak silinecek!`,
      onayMetni: "Hepsini Sil",
      tehlikeli: true,
      islem: async () => {
        setTopluIslemYapiliyor(true);
        try {
          for (const p of projeler) {
            await deleteDoc(doc(db, "projeler", p.id));
          }
          setProjeler([]);
          bildir("Tüm projeler silindi.");
        } finally {
          setTopluIslemYapiliyor(false);
        }
      },
    });
  };

  const projeSilOnayla = (p: Proje) => {
    setOnayModal({
      baslik: "Projeyi Sil",
      mesaj: `"${p.baslik}" fotoğrafı yayından kaldırılacak. Emin misin?`,
      onayMetni: "Evet, Sil",
      tehlikeli: true,
      islem: async () => {
        await deleteDoc(doc(db, "projeler", p.id));
        setProjeler((prev) => prev.filter((item) => item.id !== p.id));
        bildir("Proje silindi.");
      },
    });
  };

  const onayIsleminiCalistir = async () => {
    if (!onayModal) return;
    setOnayIslemSuruyor(true);
    try {
      await onayModal.islem();
      setOnayModal(null);
    } catch (err) {
      bildir("İşlem sırasında bir hata oluştu.", "hata");
      console.error(err);
    } finally {
      setOnayIslemSuruyor(false);
    }
  };

  // Auth Yükleniyor Ekranı
  if (!authHazir) {
    return (
      <div className="min-h-screen bg-[#07090E] text-slate-300 flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm">
          <span className="w-4 h-4 rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />
          <span>Oturum kontrol ediliyor...</span>
        </div>
      </div>
    );
  }

  // Firebase Giriş Ekranı
  if (!kullanici) {
    return (
      <div className="min-h-screen bg-[#07090E] text-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[560px] h-[320px] bg-sky-500/15 rounded-full blur-[120px] pointer-events-none" />
        <form
          onSubmit={girisKontrol}
          className="relative w-full max-w-sm bg-[#0D1320]/95 backdrop-blur-xl border border-white/10 p-7 rounded-3xl shadow-2xl space-y-4"
        >
          <div className="flex items-center gap-3.5 pb-2">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 text-white font-black text-[10px] flex flex-col items-center justify-center leading-none shadow-lg shadow-sky-500/25">
              <span>PRATİK</span>
              <span className="text-[7px] tracking-widest mt-0.5 text-sky-100">
                YAPI
              </span>
            </div>
            <div>
              <h1 className="text-lg font-black tracking-wide">Yönetim Paneli</h1>
              <p className="text-xs text-slate-400">
                Güvenli Firebase girişi yapın
              </p>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              E-posta
            </label>
            <input
              type="email"
              placeholder="admin@ornek.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-400 transition"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              Şifre
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={sifre}
              onChange={(e) => setSifre(e.target.value)}
              autoComplete="current-password"
              className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-400 transition"
            />
          </div>

          {hata && (
            <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs p-3 rounded-xl">
              {hata}
            </div>
          )}

          <button
            type="submit"
            disabled={girisYapiliyor}
            className="w-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold py-3 rounded-xl text-sm transition shadow-lg shadow-sky-500/25 disabled:opacity-50 cursor-pointer"
          >
            {girisYapiliyor ? "Giriş yapılıyor..." : "Panele Giriş Yap"}
          </button>

          <a
            href="/"
            className="block text-center text-xs text-slate-400 hover:text-sky-400 transition pt-1"
          >
            ← Siteye Dön
          </a>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 pb-20">
      {/* ÜST BAR */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B0F19]/90 backdrop-blur-xl px-4 sm:px-6 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 text-white font-black text-[10px] flex flex-col items-center justify-center leading-none shadow-lg shadow-sky-500/20">
              <span>PRATİK</span>
              <span className="text-[7px] tracking-widest mt-0.5 text-sky-100">
                YAPI
              </span>
            </div>
            <div>
              <div className="font-black text-sm sm:text-base leading-none">
                Admin <span className="text-sky-400">Kontrol</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1 truncate max-w-[180px] sm:max-w-xs">
                {kullanici.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => verileriGetir()}
              disabled={veriCekiliyor}
              className="text-xs bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-2 rounded-xl transition cursor-pointer disabled:opacity-50"
              title="Verileri yenile"
            >
              {veriCekiliyor ? "Yükleniyor..." : "↻ Yenile"}
            </button>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex text-xs bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-2 rounded-xl transition"
            >
              Siteyi Gör ↗
            </a>
            <button
              onClick={cikisYap}
              className="text-xs bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 px-3 py-2 rounded-xl font-semibold transition cursor-pointer"
            >
              Çıkış
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
        {veriHatasi && (
          <div className="bg-rose-500/10 border border-rose-500/35 text-rose-300 text-xs sm:text-sm p-4 rounded-2xl">
            {veriHatasi}
          </div>
        )}

        {/* KPI KARTLARI */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-[#0D1320] border border-white/10 p-4 sm:p-5 rounded-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Toplam Talep
            </p>
            <div className="flex items-end justify-between mt-2">
              <p className="text-2xl sm:text-3xl font-black text-white">
                {talepler.length}
              </p>
              <span className="text-[11px] text-sky-400 font-semibold">
                Bugün +{istatistikler.bugunGelen}
              </span>
            </div>
          </div>

          <div className="bg-[#0D1320] border border-sky-500/25 p-4 sm:p-5 rounded-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
              Yeni / Bekleyen
            </p>
            <div className="flex items-end justify-between mt-2">
              <p className="text-2xl sm:text-3xl font-black text-sky-400">
                {istatistikler.yeniSayisi}
              </p>
              <span className="text-[11px] text-slate-400">Aranacak</span>
            </div>
          </div>

          <div className="bg-[#0D1320] border border-emerald-500/25 p-4 sm:p-5 rounded-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              Anlaşılan İş
            </p>
            <div className="flex items-end justify-between mt-2">
              <p className="text-2xl sm:text-3xl font-black text-emerald-400">
                {istatistikler.anlasilanSayisi}
              </p>
              <span className="text-[11px] text-slate-400">
                %
                {talepler.length > 0
                  ? Math.round(
                      (istatistikler.anlasilanSayisi / talepler.length) * 100
                    )
                  : 0}{" "}
                oran
              </span>
            </div>
          </div>

          <div className="bg-[#0D1320] border border-white/10 p-4 sm:p-5 rounded-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Yayındaki Proje
            </p>
            <div className="flex items-end justify-between mt-2">
              <p className="text-2xl sm:text-3xl font-black text-white">
                {projeler.length}
              </p>
              <span className="text-[11px] text-emerald-400 font-semibold">
                ● pratikyapı.com
              </span>
            </div>
          </div>
        </div>

        {/* SEKME GEÇİŞ ÇUBUĞU */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              {
                id: "talepler",
                etiket: `Müşteri Talepleri (${talepler.length})`,
              },
              { id: "projeler", etiket: `Projeler & Yükle (${projeler.length})` },
              { id: "ozet", etiket: "İstatistik & Dağılım" },
            ] as { id: SekmeTipi; etiket: string }[]
          ).map((sekme) => (
            <button
              key={sekme.id}
              onClick={() => setAktifSekme(sekme.id)}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer border ${
                aktifSekme === sekme.id
                  ? "bg-sky-500 text-black border-sky-400 shadow-lg shadow-sky-500/20"
                  : "bg-[#0D1320] text-slate-300 border-white/10 hover:border-white/25"
              }`}
            >
              {sekme.etiket}
            </button>
          ))}
        </div>

        {/* SEKME 1: MÜŞTERİ TALEPLERİ */}
        {aktifSekme === "talepler" && (
          <section className="space-y-4">
            <div className="bg-[#0D1320] border border-white/10 rounded-2xl p-4 space-y-3">
              <div className="flex flex-col md:flex-row gap-3">
                <input
                  type="text"
                  value={arama}
                  onChange={(e) => setArama(e.target.value)}
                  placeholder="İsim, telefon, hizmet veya not ara..."
                  className="flex-1 bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => setManuelFormAcik(!manuelFormAcik)}
                    className="flex-1 md:flex-none bg-sky-500 hover:bg-sky-400 text-black font-bold px-4 py-2.5 rounded-xl text-xs transition cursor-pointer"
                  >
                    {manuelFormAcik ? "✕ Formu Kapat" : "+ Manuel Talep Ekle"}
                  </button>
                  <button
                    onClick={csvIndir}
                    className="flex-1 md:flex-none bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 font-bold px-4 py-2.5 rounded-xl text-xs transition cursor-pointer"
                  >
                    ↓ Excel (CSV)
                  </button>
                </div>
              </div>

              {/* Durum Filtreleri */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {(["Tümü", ...DURUMLAR] as ("Tümü" | TalepDurumu)[]).map(
                  (d) => {
                    const sayi =
                      d === "Tümü"
                        ? talepler.length
                        : istatistikler.durumSayilari[d];
                    return (
                      <button
                        key={d}
                        onClick={() => setDurumFiltre(d)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border whitespace-nowrap transition cursor-pointer ${
                          durumFiltre === d
                            ? "bg-white text-black border-white"
                            : "bg-slate-950 text-slate-300 border-white/10 hover:border-white/25"
                        }`}
                      >
                        {d} ({sayi})
                      </button>
                    );
                  }
                )}
              </div>

              {/* Manuel Talep Formu */}
              {manuelFormAcik && (
                <form
                  onSubmit={manuelTalepEkle}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 border-t border-white/10 pt-3"
                >
                  <input
                    type="text"
                    placeholder="Müşteri Adı"
                    value={yeniAd}
                    onChange={(e) => setYeniAd(e.target.value)}
                    className="bg-slate-950 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-sky-400"
                  />
                  <input
                    type="tel"
                    placeholder="05XX XXX XX XX"
                    value={yeniTel}
                    onChange={(e) => setYeniTel(e.target.value)}
                    className="bg-slate-950 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-sky-400"
                  />
                  <input
                    type="text"
                    placeholder="Hizmet (Örn: Kış Bahçesi)"
                    value={yeniHizmet}
                    onChange={(e) => setYeniHizmet(e.target.value)}
                    className="bg-slate-950 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-sky-400"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Kısa not..."
                      value={yeniNot}
                      onChange={(e) => setYeniNot(e.target.value)}
                      className="flex-1 min-w-0 bg-slate-950 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-sky-400"
                    />
                    <button
                      type="submit"
                      disabled={manuelKaydediliyor}
                      className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-3.5 py-2 rounded-xl text-xs cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      Kaydet
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Talep Kartları */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {filtreliTalepler.map((t) => {
                const aktifDurum = (t.durum || "Yeni") as TalepDurumu;
                return (
                  <div
                    key={t.id}
                    className="bg-[#0D1320] border border-white/10 hover:border-white/20 rounded-2xl p-4 sm:p-5 space-y-3.5 transition"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-base text-white truncate">
                            {t.ad || "İsimsiz"}
                          </h3>
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                              DURUM_STIL[aktifDurum] || DURUM_STIL.Yeni
                            }`}
                          >
                            {aktifDurum}
                          </span>
                        </div>
                        <p className="text-xs text-sky-300 font-medium mt-1">
                          {t.hizmet}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1">
                          {tarihFormatla(t.createdAt)}
                        </p>
                      </div>

                      <select
                        value={aktifDurum}
                        onChange={(e) =>
                          talepDurumDegistir(
                            t.id,
                            e.target.value as TalepDurumu
                          )
                        }
                        aria-label="Talep durumu"
                        className="bg-slate-950 border border-white/15 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 focus:outline-none focus:border-sky-400 cursor-pointer"
                      >
                        {DURUMLAR.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Hızlı İletişim Butonları */}
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`tel:${telefonRakamlar(t.tel)}`}
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 text-xs font-bold px-3.5 py-2 rounded-xl transition"
                      >
                        📞 {t.tel}
                      </a>
                      <a
                        href={whatsappLinki(t.tel, t.ad, t.hizmet)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold px-3.5 py-2 rounded-xl transition"
                      >
                        💬 WhatsApp
                      </a>
                      <button
                        type="button"
                        onClick={() => numaraKopyala(t.id, t.tel)}
                        className="inline-flex items-center justify-center bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-semibold px-3 py-2 rounded-xl transition cursor-pointer"
                      >
                        {kopyalananId === t.id ? "✓ Kopyalandı" : "Kopyala"}
                      </button>
                      <button
                        type="button"
                        onClick={() => talepSilOnayla(t)}
                        className="ml-auto inline-flex items-center justify-center bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 text-xs font-semibold px-3 py-2 rounded-xl transition cursor-pointer"
                      >
                        Sil
                      </button>
                    </div>

                    {/* Özel Müşteri Notu */}
                    <input
                      type="text"
                      value={t.not || ""}
                      onChange={(e) =>
                        setTalepler((prev) =>
                          prev.map((item) =>
                            item.id === t.id
                              ? { ...item, not: e.target.value }
                              : item
                          )
                        )
                      }
                      onBlur={(e) => talepNotKaydet(t.id, e.target.value)}
                      placeholder="Not ekle (Örn: 35 m² teras, yarın 14:00 keşif) — dışarı tıklayınca kaydeder"
                      className="w-full bg-slate-950/90 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-sky-400"
                    />
                  </div>
                );
              })}
            </div>

            {!veriCekiliyor && filtreliTalepler.length === 0 && (
              <div className="bg-[#0D1320] border border-white/10 rounded-2xl p-10 text-center text-sm text-slate-400">
                Bu filtreye uygun teklif talebi bulunamadı.
              </div>
            )}
          </section>
        )}

        {/* SEKME 2: PROJELER & TOPLU YÜKLEME */}
        {aktifSekme === "projeler" && (
          <section className="space-y-6">
            {/* Ana Sayfa Arka Plan (Hero) Görseli */}
            <div className="bg-[#0D1320] border border-white/10 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-28 h-16 rounded-xl bg-slate-950 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center text-[10px] text-slate-500">
                  {heroGorsel ? (
                    <img
                      src={heroGorsel}
                      alt="Hero"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    "Görsel yok"
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="font-bold text-sm sm:text-base text-white">
                    Ana Sayfa Arka Planı
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Mobil ve PC&apos;de ortak gözüken kapak görseli.
                  </p>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <label className="bg-sky-500 hover:bg-sky-400 text-black font-bold px-4 py-2.5 rounded-xl text-xs cursor-pointer transition">
                  {heroYukleniyor ? "Yükleniyor..." : "Görseli Değiştir"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={heroGorselDegistir}
                    disabled={heroYukleniyor}
                    className="hidden"
                  />
                </label>
                {heroGorsel && (
                  <button
                    type="button"
                    onClick={heroGorselKaldir}
                    disabled={heroYukleniyor}
                    className="bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 font-bold px-3.5 py-2.5 rounded-xl text-xs cursor-pointer transition disabled:opacity-50"
                  >
                    Kaldır
                  </button>
                )}
              </div>
            </div>

            {/* Sürükle-Bırak Toplu Yükleme */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setSurukleniyor(true);
              }}
              onDragLeave={() => setSurukleniyor(false)}
              onDrop={async (e) => {
                e.preventDefault();
                setSurukleniyor(false);
                await dosyalariIsle(Array.from(e.dataTransfer.files || []));
              }}
              className={`bg-[#0D1320] border-2 border-dashed rounded-2xl p-6 transition ${
                surukleniyor
                  ? "border-sky-400 bg-sky-500/10"
                  : "border-white/15 hover:border-white/25"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-bold text-base text-white">
                    Toplu Proje Ekle & Otomatik Ayrıştır
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Fotoğrafları buraya sürükleyip bırak veya seç; kategori ve
                    başlıkları otomatik önerilir.
                  </p>
                </div>
                <label className="bg-sky-500 hover:bg-sky-400 text-black px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer text-center transition shrink-0">
                  {analizEdiliyor
                    ? "Analiz ediliyor..."
                    : "+ Toplu Fotoğraf Seç"}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={topluDosyaSecildi}
                    disabled={analizEdiliyor || yukleniyor}
                    className="hidden"
                  />
                </label>
              </div>

              {bekleyenler.length > 0 && (
                <div className="space-y-3 mt-5 border-t border-white/10 pt-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-emerald-400">
                      {bekleyenler.length} fotoğraf yayına hazır
                    </span>
                    <button
                      onClick={bekleyenleriTemizle}
                      disabled={yukleniyor}
                      className="text-xs text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      Listeyi Temizle
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[460px] overflow-y-auto pr-1">
                    {bekleyenler.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 bg-slate-950 p-3 rounded-xl border border-white/10"
                      >
                        <img
                          src={item.onizleme}
                          alt={item.baslik}
                          className="w-20 h-20 rounded-xl object-cover border border-white/10 shrink-0"
                        />
                        <div className="flex-1 space-y-2 min-w-0">
                          <input
                            type="text"
                            value={item.baslik}
                            onChange={(e) =>
                              bekleyenGuncelle(item.id, "baslik", e.target.value)
                            }
                            className="w-full bg-[#0D1320] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-sky-400"
                          />
                          <div className="flex gap-1.5">
                            {KATEGORILER.map((kat) => (
                              <button
                                key={kat}
                                type="button"
                                onClick={() =>
                                  bekleyenGuncelle(item.id, "kategori", kat)
                                }
                                className={`flex-1 py-1 px-1.5 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                                  item.kategori === kat
                                    ? "bg-emerald-500 text-black"
                                    : "bg-[#0D1320] text-slate-400 hover:bg-white/10"
                                }`}
                              >
                                {kat}
                              </button>
                            ))}
                          </div>
                        </div>
                        <button
                          onClick={() => bekleyenSil(item.id)}
                          disabled={yukleniyor}
                          className="text-xs text-slate-500 hover:text-rose-400 px-2 py-1 cursor-pointer"
                          title="Listeden çıkar"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={topluYayinla}
                    disabled={yukleniyor}
                    className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-3 rounded-xl text-sm transition cursor-pointer disabled:opacity-50"
                  >
                    {yukleniyor
                      ? yuklemeDurumu
                      : `Hepsini Siteye Yayınla (${bekleyenler.length} Fotoğraf)`}
                  </button>
                </div>
              )}
            </div>

            {/* Yayındaki Projeler */}
            <div className="bg-[#0D1320] border border-white/10 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {["Tümü", ...KATEGORILER].map((kat) => {
                    const sayi =
                      kat === "Tümü"
                        ? projeler.length
                        : istatistikler.kategoriSayilari[kat] || 0;
                    return (
                      <button
                        key={kat}
                        onClick={() => setProjeKategoriFiltre(kat)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                          projeKategoriFiltre === kat
                            ? "bg-white text-black border-white"
                            : "bg-slate-950 text-slate-300 border-white/10 hover:border-white/25"
                        }`}
                      >
                        {kat} ({sayi})
                      </button>
                    );
                  })}
                </div>

                {projeler.length > 0 && (
                  <div className="flex gap-2">
                    <button
                      onClick={yayindakileriYenidenAyir}
                      disabled={topluIslemYapiliyor}
                      className="text-[11px] bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 border border-emerald-500/30 px-3 py-1.5 rounded-xl font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {topluIslemYapiliyor
                        ? "Düzenleniyor..."
                        : "Hepsini Yeniden Ayır"}
                    </button>
                    <button
                      onClick={tumProjeleriSilOnayla}
                      disabled={topluIslemYapiliyor}
                      className="text-[11px] bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 border border-rose-500/30 px-3 py-1.5 rounded-xl font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Tümünü Sil
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[600px] overflow-y-auto pr-1">
                {filtreliProjeler.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 bg-slate-950 p-3 rounded-xl border border-white/10"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      {p.gorsel && (
                        <button
                          type="button"
                          onClick={() => setSeciliGorsel(p)}
                          className="shrink-0 cursor-zoom-in rounded-xl overflow-hidden border border-white/10"
                          title="Büyütmek için tıkla"
                        >
                          <img
                            src={p.gorsel}
                            alt={p.baslik}
                            className="w-16 h-16 object-cover hover:scale-110 transition"
                          />
                        </button>
                      )}
                      <div className="flex-1 space-y-1.5 min-w-0">
                        <input
                          type="text"
                          value={p.baslik}
                          onChange={(e) =>
                            setProjeler((prev) =>
                              prev.map((item) =>
                                item.id === p.id
                                  ? { ...item, baslik: e.target.value }
                                  : item
                              )
                            )
                          }
                          onBlur={(e) =>
                            yayindakiBaslikKaydet(p.id, e.target.value)
                          }
                          className="w-full bg-[#0D1320] border border-white/10 rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-sky-400"
                        />
                        <div className="flex gap-1">
                          {KATEGORILER.map((kat) => (
                            <button
                              key={kat}
                              type="button"
                              onClick={() =>
                                yayindakiKategoriDegistir(p.id, kat)
                              }
                              className={`flex-1 py-1 px-1.5 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                                p.kategori === kat
                                  ? "bg-emerald-500 text-black"
                                  : "bg-[#0D1320] text-slate-400 hover:bg-white/10"
                              }`}
                            >
                              {kat}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => projeSilOnayla(p)}
                      className="text-xs bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 border border-rose-500/20 px-2.5 py-2 rounded-xl cursor-pointer shrink-0"
                    >
                      Sil
                    </button>
                  </div>
                ))}
              </div>

              {filtreliProjeler.length === 0 && (
                <p className="text-xs text-slate-500 text-center py-6">
                  Bu kategoride proje yok.
                </p>
              )}
            </div>
          </section>
        )}

        {/* SEKME 3: İSTATİSTİK & DAĞILIM */}
        {aktifSekme === "ozet" && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#0D1320] border border-white/10 rounded-2xl p-6 space-y-4">
              <h2 className="font-bold text-base text-white">
                Talep Durum Dağılımı
              </h2>
              <div className="space-y-3.5">
                {DURUMLAR.map((durum) => {
                  const sayi = istatistikler.durumSayilari[durum];
                  const oran =
                    talepler.length > 0
                      ? Math.round((sayi / talepler.length) * 100)
                      : 0;
                  return (
                    <div key={durum} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-200">
                          {durum}
                        </span>
                        <span className="text-slate-400">
                          {sayi} kayıt (%{oran})
                        </span>
                      </div>
                      <div className="h-2.5 bg-slate-950 rounded-full overflow-hidden border border-white/5">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${DURUM_BAR_RENK[durum]}`}
                          style={{ width: `${oran}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-[#0D1320] border border-white/10 rounded-2xl p-6 space-y-4">
              <h2 className="font-bold text-base text-white">
                Proje Kategori Dağılımı
              </h2>
              <div className="space-y-3.5">
                {KATEGORILER.map((kat) => {
                  const sayi = istatistikler.kategoriSayilari[kat] || 0;
                  const oran =
                    projeler.length > 0
                      ? Math.round((sayi / projeler.length) * 100)
                      : 0;
                  return (
                    <div key={kat} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-200">
                          {kat}
                        </span>
                        <span className="text-slate-400">
                          {sayi} fotoğraf (%{oran})
                        </span>
                      </div>
                      <div className="h-2.5 bg-slate-950 rounded-full overflow-hidden border border-white/5">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-500"
                          style={{ width: `${oran}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* GÖRSEL BÜYÜTME (LIGHTBOX) */}
      {seciliGorsel && seciliGorsel.gorsel && (
        <div
          onClick={() => setSeciliGorsel(null)}
          className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-3xl w-full bg-[#0D1320] border border-white/15 rounded-2xl overflow-hidden shadow-2xl"
          >
            <img
              src={seciliGorsel.gorsel}
              alt={seciliGorsel.baslik}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-sm text-white">
                  {seciliGorsel.baslik}
                </p>
                <p className="text-xs text-emerald-400">
                  {seciliGorsel.kategori}
                </p>
              </div>
              <button
                onClick={() => setSeciliGorsel(null)}
                className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ONAY MODALI */}
      {onayModal && (
        <div
          onClick={() => !onayIslemSuruyor && setOnayModal(null)}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-sm w-full bg-[#0D1320] border border-white/15 rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-white">{onayModal.baslik}</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              {onayModal.mesaj}
            </p>
            <div className="flex gap-2.5 pt-2">
              <button
                disabled={onayIslemSuruyor}
                onClick={() => setOnayModal(null)}
                className="flex-1 bg-white/10 hover:bg-white/15 text-white font-semibold py-2.5 rounded-xl text-xs cursor-pointer disabled:opacity-50"
              >
                Vazgeç
              </button>
              <button
                disabled={onayIslemSuruyor}
                onClick={onayIsleminiCalistir}
                className={`flex-1 font-bold py-2.5 rounded-xl text-xs cursor-pointer disabled:opacity-50 ${
                  onayModal.tehlikeli
                    ? "bg-rose-500 hover:bg-rose-400 text-white"
                    : "bg-emerald-500 hover:bg-emerald-400 text-black"
                }`}
              >
                {onayIslemSuruyor
                  ? "İşleniyor..."
                  : onayModal.onayMetni || "Onayla"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BİLDİRİM (TOAST) */}
      {bildirim && (
        <div
          className={`fixed bottom-5 right-5 z-[60] px-4 py-3 rounded-xl border text-xs font-bold shadow-2xl backdrop-blur-md ${
            bildirim.tip === "hata"
              ? "bg-rose-500/20 border-rose-400/40 text-rose-200"
              : bildirim.tip === "bilgi"
              ? "bg-sky-500/20 border-sky-400/40 text-sky-200"
              : "bg-emerald-500/20 border-emerald-400/40 text-emerald-200"
          }`}
        >
          {bildirim.mesaj}
        </div>
      )}
    </div>
  );
}