"use client";

import React, { useState, useEffect, useRef } from "react";
import { db } from "./firebase";
import { collection, getDocs, addDoc, doc, getDoc } from "firebase/firestore";

interface Proje {
  id: string;
  baslik: string;
  kategori: string;
  gorsel?: string;
  createdAt?: number;
}

interface SistemBilgi {
  id: string;
  kod: string;
  kategoriAdi: string;
  baslik: string;
  altBaslik: string;
  aciklama: string;
  ozellikler: string[];
  teknikDetaylar: { etiket: string; deger: string }[];
  renkSecenekleri: { ad: string; hex: string }[];
}

const SISTEMLER: SistemBilgi[] = [
  {
    id: "pergola",
    kod: "01",
    kategoriAdi: "Pergola",
    baslik: "Bioklimatik & Raylı Pergola",
    altBaslik: "Akıllı Tavan Teknolojisi",
    aciklama:
      "Kendi ekseni etrafında dönen veya geriye toplanabilen alüminyum panellerle güneş ışığını ve havalandırmayı tek tuşla kontrol edin. Gizli yağmur deresi ve entegre LED aydınlatma ile dört mevsim konfor sağlar.",
    ozellikler: [
      "Somfy / Becker Uzaktan Kumandalı Motor",
      "Dimmerli Gizli Günışığı & Beyaz LED",
      "Gizli Su Tahliye & Yağmur Yalıtımı",
      "120 km/s Rüzgar ve Yüksek Kar Yükü Dayanımı",
    ],
    teknikDetaylar: [
      { etiket: "Profil Malzemesi", deger: "6063-T6 Ekstrüzyon Alüminyum" },
      { etiket: "Boya Standardı", deger: "Qualicoat Elektrostatik Toz Boya" },
      { etiket: "Otomasyon", deger: "Uzaktan Kumanda + Akıllı Telefon Kontrolü" },
      { etiket: "Garanti Süresi", deger: "2 Yıl Motor & Mekanik Sistem Garantisi" },
    ],
    renkSecenekleri: [
      { ad: "Antrasit Gri (RAL 7016)", hex: "#2f353b" },
      { ad: "Mat Siyah (RAL 9005)", hex: "#141414" },
      { ad: "Titanyum Metalik", hex: "#525866" },
      { ad: "Krem Beyaz (RAL 9016)", hex: "#e5e5e0" },
    ],
  },
  {
    id: "kis-bahcesi",
    kod: "02",
    kategoriAdi: "Kış Bahçesi",
    baslik: "Isı Yalıtımlı Kış Bahçesi",
    altBaslik: "Dört Mevsim Yaşam Alanı",
    aciklama:
      "Bahçenizi, terasınızı veya işletmenizin açık alanını yüksek ısı ve ses yalıtımlı cam tavan ve sürme sistemlerle kapatarak 365 gün keyifle kullanabileceğiniz ferah bir odaya dönüştürün.",
    ozellikler: [
      "Isıcam Konfor & Güneş Kontrollü Cam Tavan",
      "Isı Bariyerli Alüminyum Taşıyıcı Sistem",
      "Sürme, Katlanır veya Giyotin Cam Entegrasyonu",
      "Yoğuşma Önleyici Özel Fitil ve Tahliye Kanalları",
    ],
    teknikDetaylar: [
      { etiket: "Cam Kombinasyonu", deger: "4+16+4 mm Temperli Isıcam Sinerji" },
      { etiket: "Isı Yalıtımı", deger: "EPDM Çift Contalı Tam Sızdırmazlık" },
      { etiket: "Taşıyıcı Statik", deger: "Gizli Çelik Takviyeli Alüminyum Konstrüksiyon" },
      { etiket: "Teslimat", deger: "Özel Ölçü Projelendirme & Hızlı Montaj" },
    ],
    renkSecenekleri: [
      { ad: "Antrasit Gri (RAL 7016)", hex: "#2f353b" },
      { ad: "Bronz Eloksal", hex: "#4a3c31" },
      { ad: "Mat Siyah (RAL 9005)", hex: "#141414" },
      { ad: "Ceviz Ahşap Kaplama", hex: "#5c3a21" },
    ],
  },
  {
    id: "cam-balkon",
    kod: "03",
    kategoriAdi: "Cam Balkon",
    baslik: "Motorlu Giyotin & Sürme Cam",
    altBaslik: "Panoramik Kesintisiz Manzara",
    aciklama:
      "Dikey hareketli motorlu giyotin cam sistemleri, eşiksiz sürme ve katlanır cam balkon çözümleriyle manzaranızı bölmeden rüzgar, yağmur ve dış ortam gürültüsünü tamamen dışarıda bırakın.",
    ozellikler: [
      "Zincirli & Sessiz Motorlu Giyotin Sistem",
      "Küpeşte Görevini Gören Sabit Alt Panel",
      "Eşiksiz Geçiş Sağlayan Paslanmaz Rulmanlı Sürme",
      "Çocuk Emniyet Kilidi ve Darbe Dayanımlı Temperli Cam",
    ],
    teknikDetaylar: [
      { etiket: "Cam Kalınlığı", deger: "8 mm / 10 mm Temperli veya Isıcamlı" },
      { etiket: "Cam Renkleri", deger: "Şeffaf, Füme, Bronz ve Reflekte Cam" },
      { etiket: "Hareket Mekanizması", deger: "Çelik Zincir & Sessiz Rulmanlı Taşıyıcı" },
      { etiket: "Kullanım Alanı", deger: "Balkon, Teras, Kafe & Restoran Cepheleri" },
    ],
    renkSecenekleri: [
      { ad: "Antrasit Profil + Füme Cam", hex: "#2f353b" },
      { ad: "Siyah Profil + Şeffaf Cam", hex: "#18181b" },
      { ad: "Eloksal Gri + Bronz Cam", hex: "#71717a" },
      { ad: "Ahşap Desen + Sinerji Cam", hex: "#6b4423" },
    ],
  },
];

const SSS_LISTESI = [
  {
    soru: "Pergola ve kış bahçesi sistemleri için belediye ruhsatı gerekir mi?",
    cevap:
      "Açılır-kapanır hareketli tente, bioklimatik pergola ve katlanır/sürme cam balkon sistemleri sabit betonarme yapı sınıfına girmediği için çoğu projede ruhsat gerektirmez. Keşif ekibimiz mekanınıza özel en uygun çözümü yerinde planlar.",
  },
  {
    soru: "Kış aylarında yoğun yağmur, rüzgar ve kar yüküne dayanıklı mı?",
    cevap:
      "Evet. Kullanılan 6063-T6 kalın etli alüminyum profiller, paslanmaz çelik bağlantı elemanları ve gizli su tahliye kanalları sayesinde şiddetli yağış, fırtına ve kar yüküne karşı tam dayanım sağlar.",
  },
  {
    soru: "Keşif ve ölçülendirme hizmeti ücretli mi?",
    cevap:
      "İstanbul genelinde yerinde keşif, lazer ölçülendirme ve teknik projelendirme hizmetimiz tamamen ücretsizdir. Ekibimiz adresinize gelerek alanınıza en uygun modeli ve net fiyat teklifini sunar.",
  },
  {
    soru: "Siparişten sonra üretim ve montaj ne kadar sürer?",
    cevap:
      "Ölçü alımının ardından projenin metrekaresine ve seçilen boya/cam özelliklerine bağlı olarak ortalama 7 ila 14 iş günü içerisinde üretim tamamlanır ve uzman ekibimizce 1-2 gün içinde montajı yapılır.",
  },
  {
    soru: "Motor ve aydınlatma sistemlerinin garantisi var mı?",
    cevap:
      "Tüm projelerimizde Avrupa standartlarında sertifikalı motor ve LED otomasyon sistemleri kullanıyoruz. Tüm mekanik aksam, motor ve su sızdırmazlık uygulamalarımız Pratik Yapı garantisi altındadır.",
  },
];

function Reveal({
  children,
  delay = 0,
  direction = "up",
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  direction?: "up" | "left" | "right" | "scale";
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [gorundu, setGorundu] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setGorundu(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const baslangicSinifi =
    direction === "left"
      ? "opacity-0 -translate-x-10"
      : direction === "right"
      ? "opacity-0 translate-x-10"
      : direction === "scale"
      ? "opacity-0 scale-95"
      : "opacity-0 translate-y-8";

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: `${delay}ms`,
        transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
      }}
      className={`transition-all duration-700 ${
        gorundu ? "opacity-100 translate-x-0 translate-y-0 scale-100" : baslangicSinifi
      } ${className}`}
    >
      {children}
    </div>
  );
}

function AnimatedCounter({
  hedef,
  sonEk = "",
  onEk = "",
}: {
  hedef: number;
  sonEk?: string;
  onEk?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [deger, setDeger] = useState(0);
  const [basladi, setBasladi] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !basladi) {
          setBasladi(true);
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [basladi]);

  useEffect(() => {
    if (!basladi) return;
    const sure = 1500;
    const baslangic = performance.now();

    const adim = (simdi: number) => {
      const gecen = simdi - baslangic;
      const oran = Math.min(gecen / sure, 1);
      const yumusak = 1 - Math.pow(1 - oran, 3);
      setDeger(Math.floor(yumusak * hedef));
      if (oran < 1) requestAnimationFrame(adim);
    };
    requestAnimationFrame(adim);
  }, [basladi, hedef]);

  return (
    <span ref={ref}>
      {onEk}
      {deger.toLocaleString("tr-TR")}
      {sonEk}
    </span>
  );
}

function TiltCard({
  children,
  className = "",
  koyuTema = true,
}: {
  children: React.ReactNode;
  className?: string;
  koyuTema?: boolean;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [stil, setStil] = useState<React.CSSProperties>({});

  const fareHareket = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -4;
    const rotateY = ((x - centerX) / centerX) * 4;

    setStil({
      transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.015, 1.015, 1.015)`,
      backgroundImage: `radial-gradient(circle at ${x}px ${y}px, ${
        koyuTema ? "rgba(56, 189, 248, 0.16)" : "rgba(14, 165, 233, 0.1)"
      }, transparent 60%)`,
    });
  };

  const fareCikis = () => {
    setStil({
      transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
    });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={fareHareket}
      onMouseLeave={fareCikis}
      style={stil}
      className={`transition-transform duration-300 ease-out ${className}`}
    >
      {children}
    </div>
  );
}

export default function Home() {
  // Siyah / Beyaz (Koyu / Açık) Tema State
  const [koyuTema, setKoyuTema] = useState(true);

  const [kaydirildi, setKaydirildi] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const [scrollYuzde, setScrollYuzde] = useState(0);
  const [drawerAcik, setDrawerAcik] = useState(false);

  // Arka Plan Görsel State (Admin + Kademeli Yedek)
  const [heroOzelGorsel, setHeroOzelGorsel] = useState("");
  const [heroOzelHata, setHeroOzelHata] = useState(false);
  const [projeHeroHata, setProjeHeroHata] = useState(false);
  const [yerelFotoHata, setYerelFotoHata] = useState(false);

  // Öncesi / Sonrası Karşılaştırma State
  const [karsilastirmaOran, setKarsilastirmaOran] = useState(50);
  const [karsilastirmaIndex, setKarsilastirmaIndex] = useState(0);

  // Canlı İnteraktif Sistem Simülatörü State
  const [simLamelAciklik, setSimLamelAciklik] = useState(25);
  const [simLedAcik, setSimLedAcik] = useState(true);
  const [simGiyotinKapali, setSimGiyotinKapali] = useState(75);
  const [simGeceModu, setSimGeceModu] = useState(true);
  const [simYagmurModu, setSimYagmurModu] = useState(false);
  const [simKasaRengi, setSimKasaRengi] = useState<
    "antrasit" | "siyah" | "titanyum" | "ahsap"
  >("antrasit");

  // Firestore Projeler State
  const [projeler, setProjeler] = useState<Proje[]>([]);

  // Teknik Detay Modal State
  const [seciliSistemModal, setSeciliSistemModal] = useState<SistemBilgi | null>(null);

  // Keşif Sihirbazı State
  const [sihirbazSistem, setSihirbazSistem] = useState("Pergola");
  const [sihirbazMetrekare, setSihirbazMetrekare] = useState(28);
  const [sihirbazEkstralar, setSihirbazEkstralar] = useState<string[]>([
    "Gizli LED Aydınlatma",
    "Uzaktan Kumanda",
  ]);

  // SSS Accordion State
  const [acikSssIndex, setAcikSssIndex] = useState<number | null>(0);

  // Randevu Form State
  const [adSoyad, setAdSoyad] = useState("");
  const [telefon, setTelefon] = useState("");
  const [hizmet, setHizmet] = useState("Pergola");
  const [randevuAlindi, setRandevuAlindi] = useState(false);
  const [hataMesaji, setHataMesaji] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);

  const temaDegistir = () => {
    const yeniKoyu = !koyuTema;
    setKoyuTema(yeniKoyu);
    setSimGeceModu(yeniKoyu);
  };

  useEffect(() => {
    const verileriCek = async () => {
      const [projelerRes, heroRes] = await Promise.allSettled([
        getDocs(collection(db, "projeler")),
        getDoc(doc(db, "ayarlar", "hero")),
      ]);

      if (projelerRes.status === "fulfilled") {
        const liste = projelerRes.value.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Proje, "id">) }))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setProjeler(liste);
        setProjeHeroHata(false);
      } else {
        console.error("Projeler yüklenemedi:", projelerRes.reason);
      }

      if (heroRes.status === "fulfilled") {
        const ozel = heroRes.value.data()?.gorsel;
        if (typeof ozel === "string" && ozel.trim()) {
          setHeroOzelGorsel(ozel);
          setHeroOzelHata(false);
        } else {
          setHeroOzelGorsel("");
        }
      } else {
        console.error("Kapak görseli okunamadı:", heroRes.reason);
      }
    };
    verileriCek();
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrollY(y);
      setKaydirildi(y > 40);
      const toplamYukseklik =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (toplamYukseklik > 0) {
        setScrollYuzde(Math.min(100, Math.round((y / toplamYukseklik) * 100)));
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSeciliSistemModal(null);
        setDrawerAcik(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const vitrinProjeleri = projeler.filter((p) => p.gorsel).slice(0, 3);
  const heroFotoSrc =
    heroOzelGorsel && !heroOzelHata
      ? heroOzelGorsel
      : vitrinProjeleri[0]?.gorsel && !projeHeroHata
      ? vitrinProjeleri[0].gorsel
      : !yerelFotoHata
      ? "/bioklimatik.jpg"
      : null;

  const heroFotoHataYonet = () => {
    if (heroOzelGorsel && !heroOzelHata) {
      setHeroOzelHata(true);
    } else if (vitrinProjeleri[0]?.gorsel && !projeHeroHata) {
      setProjeHeroHata(true);
    } else {
      setYerelFotoHata(true);
    }
  };

  // En üstte belirgin görünür, 500px aşağı kaydırdıkça tamamen kaybolur
  const heroArkaPlanOpaklik = Math.max(
    0,
    (koyuTema ? 0.55 : 0.45) * (1 - scrollY / 500)
  );

  const randevuGonder = async () => {
    if (adSoyad.trim() === "" || telefon.trim() === "") {
      setHataMesaji("Lütfen adınızı ve telefon numaranızı girin.");
      return;
    }
    if (telefon.replace(/\s/g, "").length < 10) {
      setHataMesaji("Lütfen geçerli bir telefon numarası girin.");
      return;
    }
    setHataMesaji("");
    setGonderiliyor(true);

    try {
      await addDoc(collection(db, "talepler"), {
        ad: adSoyad.trim(),
        tel: telefon.trim(),
        hizmet,
        createdAt: Date.now(),
      });
      setRandevuAlindi(true);
    } catch (err) {
      setHataMesaji("Talep gönderilirken bir sorun oluştu, lütfen WhatsApp'tan ulaşın.");
      console.error(err);
    } finally {
      setGonderiliyor(false);
    }
  };

  const formaGit = (secilenHizmet: string) => {
    setHizmet(secilenHizmet);
    setSeciliSistemModal(null);
    setDrawerAcik(false);
    document.getElementById("iletisim")?.scrollIntoView({ behavior: "smooth" });
  };

  const ekstraSecToggle = (ekstra: string) => {
    setSihirbazEkstralar((prev) =>
      prev.includes(ekstra) ? prev.filter((item) => item !== ekstra) : [...prev, ekstra]
    );
  };

  const sihirbaziFormaAktar = () => {
    const ozet =
      sihirbazEkstralar.length > 0
        ? `${sihirbazSistem} (${sihirbazMetrekare} m² • ${sihirbazEkstralar.join(", ")})`
        : `${sihirbazSistem} (${sihirbazMetrekare} m²)`;
    formaGit(ozet);
  };

  const seciliKarsilastirmaProje =
    vitrinProjeleri[karsilastirmaIndex] || vitrinProjeleri[0];

  const kasaRenkKodu =
    simKasaRengi === "antrasit"
      ? "#2d3339"
      : simKasaRengi === "siyah"
      ? "#121316"
      : simKasaRengi === "titanyum"
      ? "#525a66"
      : "#78492a";

  return (
    <div
      className={`min-h-screen w-full max-w-full font-sans scroll-smooth overflow-x-clip transition-colors duration-500 ${
        koyuTema
          ? "bg-[#07090E] text-slate-100 selection:bg-sky-500 selection:text-black"
          : "bg-slate-50 text-slate-900 selection:bg-sky-600 selection:text-white"
      }`}
    >
      <style>{`
        @keyframes shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        .animate-shimmer {
          background-size: 200% auto;
          animation: shimmer 5s linear infinite;
        }
        @keyframes rainFall {
          0% { transform: translateY(-20px) translateX(0); opacity: 0; }
          20% { opacity: 0.8; }
          100% { transform: translateY(240px) translateX(-18px); opacity: 0; }
        }
        .animate-rain {
          animation: rainFall 0.85s linear infinite;
        }
        @keyframes floatY {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        .animate-float {
          animation: floatY 3.5s ease-in-out infinite;
        }
      `}</style>

      {/* ÜST SAFİR-ZÜMRÜT SCROLL İLERLEME ÇİZGİSİ */}
      <div className="fixed top-0 left-0 right-0 h-[3px] z-[60] bg-transparent pointer-events-none">
        <div
          className="h-full bg-gradient-to-r from-sky-400 via-blue-500 to-emerald-400 transition-all duration-150"
          style={{ width: `${scrollYuzde}%` }}
        />
      </div>

      {/* 1. ÜST MİKRO BİLGİ ŞERİDİ */}
      <div
        className={`border-b text-[11px] py-2 px-6 hidden md:block overflow-hidden transition-colors duration-500 ${
          koyuTema
            ? "bg-slate-950/90 border-white/10 text-slate-400"
            : "bg-slate-100 border-slate-200 text-slate-600"
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <span className="truncate">✓ Tüm İstanbul’a Ücretsiz Yerinde Keşif</span>
            <span className="truncate">🛡️ 15 Yıllık Sektör Tecrübesi & 2 Yıl Sistem Garantisi</span>
          </div>
          <div
            className={`flex items-center gap-5 font-medium shrink-0 whitespace-nowrap ${
              koyuTema ? "text-slate-300" : "text-slate-800"
            }`}
          >
            <a href="tel:+905348752122" className="hover:text-sky-400 transition">
              📞 +90 534 875 21 22
            </a>
            <a href="tel:+905330874097" className="hover:text-sky-400 transition">
              📞 +90 533 087 40 97
            </a>
          </div>
        </div>
      </div>

      {/* 2. DİNAMİK NAVBAR + SİYAH/BEYAZ TUŞU + SAĞ ÜST 3 ÇİZGİ MENÜ */}
      <nav
        className={`sticky top-0 z-50 w-full transition-all duration-500 px-3 sm:px-6 lg:px-10 ${
          koyuTema
            ? kaydirildi
              ? "bg-[#07090E]/90 backdrop-blur-xl border-b border-white/10 py-3 shadow-2xl shadow-black/80"
              : "bg-[#07090E]/75 backdrop-blur-md border-b border-white/5 py-3.5 sm:py-4"
            : kaydirildi
            ? "bg-white/95 backdrop-blur-xl border-b border-slate-200 py-3 shadow-md shadow-slate-200/70"
            : "bg-white/85 backdrop-blur-md border-b border-slate-200/70 py-3.5 sm:py-4"
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 min-w-0">
          <a href="#" className="flex items-center gap-2 sm:gap-3 group min-w-0 shrink">
            <div className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 text-white font-black flex flex-col items-center justify-center leading-none overflow-hidden px-0.5 shadow-lg shadow-sky-500/25 group-hover:rotate-3 group-hover:scale-105 transition-all duration-300">
              <span className="text-[7.5px] sm:text-[8.5px] tracking-tighter whitespace-nowrap">
                PRATİK
              </span>
              <span className="text-[6.5px] sm:text-[7px] tracking-widest mt-0.5 text-sky-100">
                YAPI
              </span>
            </div>
            <div className="min-w-0">
              <div
                className={`text-base sm:text-xl font-black tracking-wider sm:tracking-widest uppercase leading-none truncate ${
                  koyuTema ? "text-white" : "text-slate-900"
                }`}
              >
                PRATİK<span className={koyuTema ? "text-sky-400" : "text-sky-600"}>YAPI</span>
              </div>
              <p
                className={`hidden sm:block text-[9px] sm:text-[10px] tracking-[0.18em] sm:tracking-[0.22em] uppercase mt-1 truncate ${
                  koyuTema ? "text-slate-400" : "text-slate-500"
                }`}
              >
                Pergola & Cam Sistemleri
              </p>
            </div>
          </a>

          <div
            className={`hidden xl:flex items-center space-x-5 2xl:space-x-7 text-sm font-medium whitespace-nowrap ${
              koyuTema ? "text-slate-300" : "text-slate-600"
            }`}
          >
            <a
              href="#sistemler"
              className={koyuTema ? "hover:text-sky-400 transition-colors" : "hover:text-sky-600 transition-colors"}
            >
              Sistemlerimiz
            </a>
            <a
              href="#simulator"
              className={koyuTema ? "hover:text-sky-400 transition-colors" : "hover:text-sky-600 transition-colors"}
            >
              Canlı Simülatör
            </a>
            <a
              href="#oncesi-sonrasi"
              className={koyuTema ? "hover:text-sky-400 transition-colors" : "hover:text-sky-600 transition-colors"}
            >
              Öncesi / Sonrası
            </a>
            <a
              href="#sihirbaz"
              className={koyuTema ? "hover:text-sky-400 transition-colors" : "hover:text-sky-600 transition-colors"}
            >
              Keşif Planlayıcı
            </a>
            <a
              href="#kurumsal"
              className={koyuTema ? "hover:text-sky-400 transition-colors" : "hover:text-sky-600 transition-colors"}
            >
              Kurumsal
            </a>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* SİYAH / BEYAZ TEMA TUŞU */}
            <button
              type="button"
              onClick={temaDegistir}
              aria-label="Siyah Beyaz Tema Değiştir"
              title={koyuTema ? "Beyaz (Açık) Temaya Geç" : "Siyah (Koyu) Temaya Geç"}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-xl border text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all duration-300 cursor-pointer active:scale-95 ${
                koyuTema
                  ? "bg-white/10 hover:bg-white/20 border-white/15 text-amber-300"
                  : "bg-slate-900 hover:bg-slate-800 border-slate-800 text-white shadow-sm"
              }`}
            >
              <span className="text-sm leading-none">{koyuTema ? "☀️" : "🌙"}</span>
              <span>{koyuTema ? "Beyaz" : "Siyah"}</span>
            </button>

            <a
              href="#iletisim"
              className="hidden sm:inline-flex items-center gap-2 whitespace-nowrap shrink-0 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold text-xs md:text-sm px-4 lg:px-5 py-2.5 rounded-full transition-all duration-300 shadow-lg shadow-sky-500/25 active:scale-95"
            >
              <span>Ücretsiz Keşif</span>
              <span>→</span>
            </a>

            <button
              onClick={() => setDrawerAcik(!drawerAcik)}
              className={`group relative w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all duration-300 cursor-pointer ${
                koyuTema
                  ? "bg-white/5 hover:bg-sky-500/15 border-white/15 hover:border-sky-400/50"
                  : "bg-slate-100 hover:bg-sky-50 border-slate-200 hover:border-sky-400"
              }`}
              aria-label="Menüyü Aç"
              title="Hızlı Menü"
            >
              <span
                className={`w-5 h-0.5 rounded-full transition-all duration-300 ${
                  koyuTema ? "bg-white group-hover:bg-sky-400" : "bg-slate-800 group-hover:bg-sky-600"
                } ${drawerAcik ? "rotate-45 translate-y-2" : ""}`}
              />
              <span
                className={`w-5 h-0.5 rounded-full transition-all duration-300 ${
                  koyuTema ? "bg-white group-hover:bg-sky-400" : "bg-slate-800 group-hover:bg-sky-600"
                } ${drawerAcik ? "opacity-0" : ""}`}
              />
              <span
                className={`w-5 h-0.5 rounded-full transition-all duration-300 ${
                  koyuTema ? "bg-white group-hover:bg-sky-400" : "bg-slate-800 group-hover:bg-sky-600"
                } ${drawerAcik ? "-rotate-45 -translate-y-2" : ""}`}
              />
            </button>
          </div>
        </div>
      </nav>

      {/* SAĞ KÖŞE 3 ÇİZGİDEN AÇILAN YAN MENÜ */}
      <div
        className={`fixed inset-0 z-[70] transition-opacity duration-300 ${
          drawerAcik ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <div
          onClick={() => setDrawerAcik(false)}
          className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        />
        <aside
          className={`absolute top-0 right-0 h-full w-[85vw] max-w-sm sm:w-96 border-l p-6 sm:p-7 flex flex-col justify-between shadow-2xl transition-transform duration-500 ease-out ${
            koyuTema
              ? "bg-[#0B0F19] border-white/10 text-slate-100"
              : "bg-white border-slate-200 text-slate-900"
          } ${drawerAcik ? "translate-x-0" : "translate-x-full"}`}
        >
          <div>
            <div
              className={`flex items-center justify-between border-b pb-5 ${
                koyuTema ? "border-white/10" : "border-slate-200"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-400 to-blue-600 text-white font-black text-[10px] flex items-center justify-center">
                  PY
                </div>
                <span className="font-black tracking-widest text-sm uppercase">
                  PRATİK<span className={koyuTema ? "text-sky-400" : "text-sky-600"}>YAPI</span>
                </span>
              </div>
              <button
                onClick={() => setDrawerAcik(false)}
                className={`w-9 h-9 rounded-full flex items-center justify-center text-sm cursor-pointer ${
                  koyuTema
                    ? "bg-white/5 hover:bg-white/15 text-slate-300"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                }`}
              >
                ✕
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <div
                className={`inline-flex items-center gap-2 border text-[11px] font-semibold px-3 py-1 rounded-full ${
                  koyuTema
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                    : "bg-emerald-50 border-emerald-200 text-emerald-700"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Ücretsiz Keşif Aktif</span>
              </div>

              <button
                type="button"
                onClick={temaDegistir}
                className={`px-3 py-1 rounded-full border text-[11px] font-bold cursor-pointer ${
                  koyuTema
                    ? "bg-white/10 border-white/15 text-amber-300"
                    : "bg-slate-900 border-slate-800 text-white"
                }`}
              >
                {koyuTema ? "☀️ Beyaz Mod" : "🌙 Siyah Mod"}
              </button>
            </div>

            <div className="mt-6 flex flex-col gap-1.5">
              {[
                { etiket: "Sistemlerimiz & Modeller", href: "#sistemler" },
                { etiket: "Canlı Pergola & Cam Simülatörü", href: "#simulator" },
                { etiket: "Öncesi / Sonrası Dönüşüm", href: "#oncesi-sonrasi" },
                { etiket: "30 Saniyede Keşif Planlayıcı", href: "#sihirbaz" },
                { etiket: "Kurumsal", href: "#kurumsal" },
                { etiket: "Sıkça Sorulan Sorular", href: "#sss" },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setDrawerAcik(false)}
                  className={`flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold transition ${
                    koyuTema
                      ? "text-slate-200 hover:bg-sky-500/10 hover:text-sky-400"
                      : "text-slate-700 hover:bg-sky-50 hover:text-sky-600"
                  }`}
                >
                  <span>{link.etiket}</span>
                  <span className="text-slate-400 text-xs">→</span>
                </a>
              ))}
            </div>
          </div>

          <div
            className={`border-t pt-5 space-y-3 ${
              koyuTema ? "border-white/10" : "border-slate-200"
            }`}
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Hızlı İletişim Hatları
            </p>
            <a
              href="tel:+905348752122"
              className={`block border rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                koyuTema
                  ? "bg-white/5 hover:bg-white/10 border-white/10 text-white"
                  : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-900"
              }`}
            >
              📞 +90 534 875 21 22
            </a>
            <a
              href="tel:+905330874097"
              className={`block border rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                koyuTema
                  ? "bg-white/5 hover:bg-white/10 border-white/10 text-white"
                  : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-900"
              }`}
            >
              📞 +90 533 087 40 97
            </a>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <a
                href="https://wa.me/905330874097"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-2.5 rounded-xl text-xs text-center transition"
              >
                💬 WhatsApp
              </a>
              <button
                onClick={() => formaGit("Pergola")}
                className="bg-sky-500 hover:bg-sky-400 text-black font-bold py-2.5 rounded-xl text-xs text-center transition cursor-pointer"
              >
                Teklif Al
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* 3. HERO VİTRİN (ADMİNDEN DEĞİŞEBİLEN & KADEMELİ YEDEKLİ ARKA PLAN) */}
      <section className="relative w-full min-h-[86vh] flex items-center justify-center px-4 sm:px-6 py-20 sm:py-24 overflow-hidden">
        <div
          style={{
            opacity: heroArkaPlanOpaklik,
            transform: `translateY(${scrollY * 0.25}px) scale(${1 + scrollY * 0.00018})`,
          }}
          className="absolute inset-0 pointer-events-none transition-opacity duration-100 ease-out"
        >
          {heroFotoSrc ? (
            <img
              key={heroFotoSrc}
              src={heroFotoSrc}
              onError={heroFotoHataYonet}
              decoding="async"
              alt="Bioklimatik Pergola Arka Plan"
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <svg
              viewBox="0 0 1440 800"
              preserveAspectRatio="xMidYMid slice"
              className="w-full h-full"
            >
              <defs>
                <linearGradient id="bioklimatikSky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={koyuTema ? "#0f172a" : "#bae6fd"} />
                  <stop offset="60%" stopColor={koyuTema ? "#1e293b" : "#e2e8f0"} />
                  <stop offset="100%" stopColor={koyuTema ? "#07090e" : "#f8fafc"} />
                </linearGradient>
                <linearGradient id="ledGlow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="beamMetal" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#1e293b" />
                  <stop offset="50%" stopColor="#475569" />
                  <stop offset="100%" stopColor="#1e293b" />
                </linearGradient>
              </defs>

              <rect width="1440" height="800" fill="url(#bioklimatikSky)" />

              <polygon
                points="230,170 1210,170 1340,340 100,340"
                fill="#0b1120"
                stroke="#64748b"
                strokeWidth="3"
              />

              {[192, 214, 236, 258, 280, 302, 322].map((yPos, index) => {
                const spread = index * 18;
                return (
                  <g key={yPos}>
                    <line
                      x1={222 - spread}
                      y1={yPos}
                      x2={1218 + spread}
                      y2={yPos}
                      stroke="#94a3b8"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                    <line
                      x1={226 - spread}
                      y1={yPos + 4}
                      x2={1214 + spread}
                      y2={yPos + 4}
                      stroke="#7dd3fc"
                      strokeWidth="2.5"
                      opacity="0.95"
                    />
                  </g>
                );
              })}

              <polygon
                points="140,340 1300,340 1240,680 200,680"
                fill="url(#ledGlow)"
                opacity="0.45"
              />

              <rect x="95" y="334" width="1250" height="22" rx="4" fill="url(#beamMetal)" />
              <line
                x1="115"
                y1="356"
                x2="1325"
                y2="356"
                stroke="#e0f2fe"
                strokeWidth="3.5"
              />

              <rect x="125" y="356" width="26" height="390" fill="#334155" />
              <rect x="1289" y="356" width="26" height="390" fill="#334155" />
              <rect x="245" y="356" width="16" height="340" fill="#1e293b" />
              <rect x="1179" y="356" width="16" height="340" fill="#1e293b" />

              <rect
                x="151"
                y="356"
                width="1138"
                height="240"
                fill="#38bdf8"
                fillOpacity="0.12"
                stroke="#7dd3fc"
                strokeOpacity="0.4"
                strokeWidth="1.5"
              />
              <line
                x1="151"
                y1="520"
                x2="1289"
                y2="520"
                stroke="#bae6fd"
                strokeOpacity="0.5"
                strokeWidth="2"
              />

              <rect x="70" y="696" width="1300" height="104" fill="#090d16" />
              <line
                x1="70"
                y1="696"
                x2="1370"
                y2="696"
                stroke="#475569"
                strokeWidth="2"
              />
            </svg>
          )}
        </div>

        {/* Üstte foto görünsün diye hafif geçiş, altta sayfa rengine erir */}
        <div
          className={`absolute inset-0 pointer-events-none ${
            koyuTema
              ? "bg-gradient-to-b from-[#07090E]/40 via-[#07090E]/55 to-[#07090E]"
              : "bg-gradient-to-b from-white/45 via-white/60 to-slate-50"
          }`}
        />

        <div
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(to right, #38bdf8 1px, transparent 1px), linear-gradient(to bottom, #38bdf8 1px, transparent 1px)",
            backgroundSize: "72px 72px",
          }}
        />

        <div className="relative z-10 max-w-5xl w-full mx-auto text-center">
          <div
            className={`inline-flex items-center gap-2 border backdrop-blur-md text-[10px] sm:text-xs font-bold tracking-[0.14em] sm:tracking-[0.22em] uppercase px-4 sm:px-5 py-2 rounded-full mb-8 max-w-full ${
              koyuTema
                ? "border-sky-400/45 bg-slate-950/65 text-sky-300"
                : "border-sky-300 bg-white/85 text-sky-700 shadow-sm"
            }`}
          >
            <span className="w-2 h-2 shrink-0 rounded-full bg-emerald-400 animate-ping" />
            <span>15 Yıllık Mimari Uygulama & Mühendislik</span>
          </div>

          <h1
            className={`text-3xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.1] mb-6 break-words ${
              koyuTema
                ? "text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]"
                : "text-slate-900"
            }`}
          >
            Mekanlarınıza Değer Katan <br className="hidden sm:block" />
            <span
              className={`text-transparent bg-clip-text animate-shimmer ${
                koyuTema
                  ? "bg-gradient-to-r from-sky-300 via-blue-400 to-emerald-300"
                  : "bg-gradient-to-r from-sky-600 via-blue-600 to-emerald-600"
              }`}
            >
              Bioklimatik & Cam Sistemleri
            </span>
          </h1>

          <p
            className={`text-sm sm:text-xl max-w-2xl mx-auto mb-10 leading-relaxed font-medium ${
              koyuTema
                ? "text-slate-200 drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]"
                : "text-slate-700"
            }`}
          >
            Işıklı otomatik pergola, dört mevsim ısı yalıtımlı kış bahçesi ve motorlu giyotin cam balkon çözümleriyle teras ve bahçelerinizi yeniden tasarlıyoruz.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4">
            <a
              href="#iletisim"
              className="w-full sm:w-auto bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold px-8 py-4 rounded-xl text-sm sm:text-base transition-all duration-300 shadow-2xl shadow-sky-500/30 hover:-translate-y-1"
            >
              Ücretsiz Keşif Randevusu Al
            </a>
            <a
              href="#simulator"
              className={`w-full sm:w-auto backdrop-blur-md border font-semibold px-8 py-4 rounded-xl text-sm sm:text-base transition-all duration-300 hover:-translate-y-1 ${
                koyuTema
                  ? "bg-slate-950/65 hover:bg-white/15 border-white/25 text-white"
                  : "bg-white/90 hover:bg-white border-slate-300 text-slate-900 shadow-sm"
              }`}
            >
              Canlı Sistemi Test Et ✦
            </a>
          </div>

          <div className="mt-14 hidden sm:flex justify-center">
            <a
              href="#sistemler"
              className={`w-6 h-10 rounded-full border flex items-start justify-center p-1.5 animate-float ${
                koyuTema
                  ? "border-white/30 bg-slate-950/50 text-sky-400"
                  : "border-slate-300 bg-white/80 text-sky-600"
              }`}
              aria-label="Aşağı Kaydır"
            >
              <span
                className={`w-1 h-2 rounded-full ${
                  koyuTema ? "bg-sky-400" : "bg-sky-600"
                }`}
              />
            </a>
          </div>
        </div>
      </section>

      {/* 4. ANİMASYONLU GÜVEN & SAYAÇ ŞERİDİ */}
      <section
        className={`border-y py-12 px-4 sm:px-6 overflow-x-hidden transition-colors duration-500 ${
          koyuTema
            ? "border-white/10 bg-slate-900/45"
            : "border-slate-200 bg-white"
        }`}
      >
        <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
          <Reveal delay={0}>
            <p
              className={`text-3xl md:text-5xl font-black ${
                koyuTema ? "text-sky-400" : "text-sky-600"
              }`}
            >
              <AnimatedCounter hedef={15} sonEk="+" />
            </p>
            <p
              className={`text-xs mt-2 uppercase tracking-widest font-semibold ${
                koyuTema ? "text-slate-400" : "text-slate-500"
              }`}
            >
              Yıllık Tecrübe
            </p>
          </Reveal>
          <Reveal delay={100}>
            <p
              className={`text-3xl md:text-5xl font-black ${
                koyuTema ? "text-white" : "text-slate-900"
              }`}
            >
              <AnimatedCounter hedef={450} sonEk="+" />
            </p>
            <p
              className={`text-xs mt-2 uppercase tracking-widest font-semibold ${
                koyuTema ? "text-slate-400" : "text-slate-500"
              }`}
            >
              Teslim Edilen Proje
            </p>
          </Reveal>
          <Reveal delay={200}>
            <p
              className={`text-3xl md:text-5xl font-black ${
                koyuTema ? "text-emerald-400" : "text-emerald-600"
              }`}
            >
              <AnimatedCounter hedef={2} sonEk=" Yıl" />
            </p>
            <p
              className={`text-xs mt-2 uppercase tracking-widest font-semibold ${
                koyuTema ? "text-slate-400" : "text-slate-500"
              }`}
            >
              Motor & Sistem Garantisi
            </p>
          </Reveal>
        </div>
      </section>

      {/* 5. TEMİZ MİMARİ SİSTEM KARTLARI */}
      <section id="sistemler" className="py-24 px-4 sm:px-6 max-w-7xl mx-auto overflow-x-hidden">
        <Reveal className="text-center mb-16">
          <span
            className={`text-xs font-bold tracking-[0.25em] uppercase ${
              koyuTema ? "text-sky-400" : "text-sky-600"
            }`}
          >
            Mimari Çözümlerimiz
          </span>
          <h2
            className={`text-3xl md:text-5xl font-extrabold mt-2 ${
              koyuTema ? "text-white" : "text-slate-900"
            }`}
          >
            Gölgelendirme & Cam Sistemleri
          </h2>
          <p
            className={`mt-4 max-w-2xl mx-auto text-sm md:text-base ${
              koyuTema ? "text-slate-400" : "text-slate-600"
            }`}
          >
            Her mekanın yapısına özel statik projelendirme, birinci sınıf alüminyum profiller ve sessiz otomasyon teknolojisi.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
          {SISTEMLER.map((sistem, idx) => (
            <Reveal key={sistem.id} delay={idx * 120}>
              <TiltCard
                koyuTema={koyuTema}
                className={`border rounded-3xl p-6 sm:p-8 flex flex-col justify-between h-full group shadow-2xl transition-colors ${
                  koyuTema
                    ? "bg-slate-900/75 border-white/10 hover:border-sky-500/50"
                    : "bg-white border-slate-200 hover:border-sky-400 shadow-slate-200/70"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-6">
                    <span
                      className={`w-12 h-12 shrink-0 rounded-2xl border font-black text-lg flex items-center justify-center ${
                        koyuTema
                          ? "bg-sky-500/10 border-sky-500/30 text-sky-400"
                          : "bg-sky-50 border-sky-200 text-sky-600"
                      }`}
                    >
                      {sistem.kod}
                    </span>
                    <span
                      className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full text-right ${
                        koyuTema
                          ? "text-slate-400 bg-white/5"
                          : "text-slate-600 bg-slate-100"
                      }`}
                    >
                      {sistem.altBaslik}
                    </span>
                  </div>

                  <h3
                    className={`text-2xl font-bold mb-3 transition-colors ${
                      koyuTema
                        ? "text-white group-hover:text-sky-400"
                        : "text-slate-900 group-hover:text-sky-600"
                    }`}
                  >
                    {sistem.baslik}
                  </h3>
                  <p
                    className={`text-sm leading-relaxed mb-6 ${
                      koyuTema ? "text-slate-400" : "text-slate-600"
                    }`}
                  >
                    {sistem.aciklama}
                  </p>

                  <ul
                    className={`space-y-2.5 mb-8 border-t pt-5 ${
                      koyuTema ? "border-white/10" : "border-slate-100"
                    }`}
                  >
                    {sistem.ozellikler.map((oz) => (
                      <li
                        key={oz}
                        className={`flex items-start gap-2.5 text-xs ${
                          koyuTema ? "text-slate-300" : "text-slate-700 font-medium"
                        }`}
                      >
                        <span
                          className={`font-bold mt-0.5 ${
                            koyuTema ? "text-emerald-400" : "text-emerald-600"
                          }`}
                        >
                          ✓
                        </span>
                        <span>{oz}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    onClick={() => setSeciliSistemModal(sistem)}
                    className={`border py-3 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
                      koyuTema
                        ? "bg-white/5 hover:bg-white/10 border-white/10 text-white"
                        : "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800"
                    }`}
                  >
                    Teknik & Renkler
                  </button>
                  <button
                    onClick={() => formaGit(sistem.kategoriAdi)}
                    className={`py-3 px-3 rounded-xl text-xs font-bold transition cursor-pointer shadow-lg ${
                      koyuTema
                        ? "bg-sky-500 hover:bg-sky-400 text-black shadow-sky-500/20"
                        : "bg-sky-600 hover:bg-sky-500 text-white shadow-sky-500/20"
                    }`}
                  >
                    Teklif Al →
                  </button>
                </div>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 6. CANLI İNTERAKTİF BİOKLİMATİK PERGOLA & GİYOTİN CAM SİMÜLATÖRÜ */}
      <section
        id="simulator"
        className={`py-24 px-4 sm:px-6 border-y overflow-x-hidden transition-colors duration-500 ${
          koyuTema
            ? "bg-slate-900/45 border-white/10"
            : "bg-slate-100/80 border-slate-200"
        }`}
      >
        <div className="max-w-6xl mx-auto">
          <Reveal className="text-center mb-14">
            <span
              className={`text-xs font-bold tracking-[0.25em] uppercase ${
                koyuTema ? "text-sky-400" : "text-sky-600"
              }`}
            >
              İnteraktif Teknoloji
            </span>
            <h2
              className={`text-3xl md:text-5xl font-extrabold mt-2 ${
                koyuTema ? "text-white" : "text-slate-900"
              }`}
            >
              Canlı Pergola & Giyotin Cam Simülatörü
            </h2>
            <p
              className={`mt-3 max-w-2xl mx-auto text-sm md:text-base ${
                koyuTema ? "text-slate-400" : "text-slate-600"
              }`}
            >
              Gece/Gündüz modunu değiştirin, yağmur testi başlatın, tavan lamellerini ve motorlu giyotin camı canlı kontrol edin.
            </p>
          </Reveal>

          <Reveal>
            <div
              className={`border rounded-3xl p-4 sm:p-6 md:p-10 shadow-2xl grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center ${
                koyuTema
                  ? "bg-[#0B0F19] border-white/10"
                  : "bg-white border-slate-200 shadow-slate-200/70"
              }`}
            >
              <div
                className={`lg:col-span-7 relative rounded-2xl overflow-hidden border h-[340px] sm:h-[420px] flex flex-col justify-between p-4 sm:p-6 select-none transition-colors duration-700 ${
                  simGeceModu
                    ? "bg-gradient-to-b from-[#060B19] via-[#0F172A] to-slate-900 border-white/10"
                    : "bg-gradient-to-b from-sky-600 via-sky-500 to-slate-200 border-slate-200"
                }`}
              >
                <div
                  className="absolute inset-0 transition-opacity duration-500 pointer-events-none"
                  style={{
                    opacity: !simGeceModu ? (simLamelAciklik / 100) * 0.65 : 0,
                    background:
                      "radial-gradient(circle at 50% 0%, rgba(255, 255, 255, 0.8), transparent 70%)",
                  }}
                />

                {simYagmurModu && (
                  <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
                    {Array.from({ length: 28 }).map((_, idx) => (
                      <span
                        key={idx}
                        style={{
                          left: `${(idx * 3.6) % 100}%`,
                          animationDelay: `${(idx % 7) * 0.12}s`,
                        }}
                        className="absolute top-0 w-[1.5px] h-6 bg-gradient-to-b from-transparent to-sky-300/90 animate-rain"
                      />
                    ))}
                  </div>
                )}

                <div
                  className="absolute inset-x-12 top-16 h-44 rounded-full blur-3xl transition-opacity duration-500 pointer-events-none"
                  style={{
                    opacity: simLedAcik ? (simGeceModu ? 0.7 : 0.35) : 0,
                    background: "rgba(224, 242, 254, 0.8)",
                  }}
                />

                <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] font-bold">
                  <span className="bg-black/65 backdrop-blur-md border border-white/15 px-3 py-1 rounded-full text-white">
                    Tavan Açıklığı: %{simLamelAciklik}
                  </span>
                  <div className="flex items-center gap-2">
                    {simYagmurModu && (
                      <span className="bg-sky-500/30 border border-sky-300 text-sky-100 px-3 py-1 rounded-full">
                        🌧️ Yağmur Aktif
                      </span>
                    )}
                    <span
                      className={`px-3 py-1 rounded-full border transition ${
                        simLedAcik
                          ? "bg-sky-500/30 border-sky-300 text-sky-100"
                          : "bg-black/65 border-white/15 text-slate-300"
                      }`}
                    >
                      LED: {simLedAcik ? "AÇIK" : "KAPALI"}
                    </span>
                  </div>
                </div>

                <div className="relative z-10 my-auto mx-auto w-full max-w-lg">
                  <div
                    className="h-7 rounded-t-lg border-b border-white/15 flex items-center justify-around px-2 sm:px-3 shadow-xl transition-colors duration-500 relative"
                    style={{ backgroundColor: kasaRenkKodu }}
                  >
                    {Array.from({ length: 12 }).map((_, i) => (
                      <div
                        key={i}
                        style={{
                          transform: `rotate(${simLamelAciklik * 0.75}deg)`,
                          backgroundColor: kasaRenkKodu,
                        }}
                        className="w-4 sm:w-5 h-2.5 border border-white/25 rounded-sm transition-transform duration-300 shadow"
                      />
                    ))}

                    <div
                      className={`absolute -bottom-1 left-3 right-3 h-1 rounded-full transition-all duration-500 ${
                        simLedAcik
                          ? "bg-sky-200 shadow-[0_4px_24px_rgba(125,211,252,1)] opacity-100"
                          : "bg-slate-700 opacity-30"
                      }`}
                    />
                  </div>

                  <div className="relative h-40 sm:h-44 flex justify-between px-2">
                    <div
                      className="w-3.5 sm:w-4 h-full transition-colors duration-500 shadow-lg"
                      style={{ backgroundColor: kasaRenkKodu }}
                    />

                    <div className="flex-1 relative overflow-hidden border-x border-white/20 bg-white/[0.05]">
                      <div
                        style={{
                          transform: `translateY(${(simGiyotinKapali - 100) * 0.65}%)`,
                        }}
                        className="absolute inset-x-0 top-0 h-2/3 bg-gradient-to-b from-sky-300/30 to-sky-100/15 border-b-2 border-white/50 backdrop-blur-[1px] transition-transform duration-500 flex items-end justify-center pb-1"
                      >
                        <span className="text-[9px] text-white/85 tracking-widest uppercase">
                          Motorlu Giyotin Cam
                        </span>
                      </div>

                      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-sky-300/20 border-t-2 border-white/40 flex items-center justify-center">
                        <span className="text-[9px] text-white/75 tracking-widest uppercase">
                          Sabit Alt Cam Küpeşte
                        </span>
                      </div>
                    </div>

                    <div
                      className="w-3.5 sm:w-4 h-full transition-colors duration-500 shadow-lg"
                      style={{ backgroundColor: kasaRenkKodu }}
                    />
                  </div>

                  <div className="h-4 rounded-b-lg bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 border-t border-white/15 shadow-2xl" />
                </div>

                <p
                  className={`relative z-20 text-center text-[11px] font-medium ${
                    simGeceModu ? "text-slate-300" : "text-slate-800"
                  }`}
                >
                  {simYagmurModu && simLamelAciklik > 15
                    ? "⚠️ Yağmur yağıyor! Tavan lamellerini %0 konumuna getirip kapatabilirsiniz."
                    : "Sağdaki akıllı kumandadan tüm fonksiyonları test edebilirsiniz."}
                </p>
              </div>

              <div
                className={`lg:col-span-5 space-y-5 border rounded-2xl p-5 sm:p-6 ${
                  koyuTema
                    ? "bg-slate-900/90 border-white/10"
                    : "bg-slate-50 border-slate-200"
                }`}
              >
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${
                    koyuTema ? "border-white/10" : "border-slate-200"
                  }`}
                >
                  <div>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-widest ${
                        koyuTema ? "text-sky-400" : "text-sky-600"
                      }`}
                    >
                      Akıllı Kumanda Paneli
                    </span>
                    <h3
                      className={`text-lg font-bold ${
                        koyuTema ? "text-white" : "text-slate-900"
                      }`}
                    >
                      Sistem Kontrolleri
                    </h3>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSimGeceModu(!simGeceModu)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                        koyuTema
                          ? "bg-white/5 hover:bg-white/10 border-white/10 text-white"
                          : "bg-white hover:bg-slate-100 border-slate-300 text-slate-800"
                      }`}
                    >
                      {simGeceModu ? "🌙 Gece" : "☀️ Gündüz"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const yeniDurum = !simYagmurModu;
                        setSimYagmurModu(yeniDurum);
                        if (yeniDurum) {
                          setSimLamelAciklik(0);
                          setSimGiyotinKapali(100);
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition ${
                        simYagmurModu
                          ? "bg-sky-500 text-black border-sky-400"
                          : koyuTema
                          ? "bg-white/5 hover:bg-white/10 border-white/10 text-slate-300"
                          : "bg-white hover:bg-slate-100 border-slate-300 text-slate-800"
                      }`}
                    >
                      🌧️ Yağmur
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className={koyuTema ? "text-slate-300" : "text-slate-700"}>
                      Tavan Lamel Açısı
                    </span>
                    <span className={koyuTema ? "text-sky-400" : "text-sky-600"}>
                      %{simLamelAciklik}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={simLamelAciklik}
                    onChange={(e) => setSimLamelAciklik(Number(e.target.value))}
                    className="w-full accent-sky-500 cursor-pointer h-2 bg-slate-700 rounded-lg"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className={koyuTema ? "text-slate-300" : "text-slate-700"}>
                      Giyotin Cam Kapanma
                    </span>
                    <span className={koyuTema ? "text-sky-400" : "text-sky-600"}>
                      %{simGiyotinKapali}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={simGiyotinKapali}
                    onChange={(e) => setSimGiyotinKapali(Number(e.target.value))}
                    className="w-full accent-sky-500 cursor-pointer h-2 bg-slate-700 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setSimLedAcik(!simLedAcik)}
                    className={`py-3 px-2.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold border transition cursor-pointer ${
                      simLedAcik
                        ? "bg-sky-500 text-black border-sky-400 shadow-lg shadow-sky-500/20"
                        : koyuTema
                        ? "bg-slate-950 text-slate-300 border-white/10"
                        : "bg-white text-slate-700 border-slate-300"
                    }`}
                  >
                    💡 LED Işık: {simLedAcik ? "Açık" : "Kapalı"}
                  </button>

                  <div
                    className={`border rounded-xl p-2 flex items-center justify-around ${
                      koyuTema
                        ? "bg-slate-950 border-white/10"
                        : "bg-white border-slate-300"
                    }`}
                  >
                    {[
                      { id: "antrasit", color: "#2d3339", title: "Antrasit" },
                      { id: "siyah", color: "#121316", title: "Siyah" },
                      { id: "titanyum", color: "#525a66", title: "Titanyum" },
                      { id: "ahsap", color: "#78492a", title: "Ahşap" },
                    ].map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() =>
                          setSimKasaRengi(
                            r.id as "antrasit" | "siyah" | "titanyum" | "ahsap"
                          )
                        }
                        title={r.title}
                        style={{ backgroundColor: r.color }}
                        className={`w-6 h-6 rounded-full border-2 transition cursor-pointer ${
                          simKasaRengi === r.id
                            ? "border-sky-400 scale-110"
                            : "border-white/30"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => formaGit("Bioklimatik Pergola & Giyotin Cam")}
                  className={`w-full font-bold py-3.5 rounded-xl text-xs transition cursor-pointer ${
                    koyuTema
                      ? "bg-white hover:bg-slate-200 text-black"
                      : "bg-slate-900 hover:bg-slate-800 text-white"
                  }`}
                >
                  Bu Sistem İçin Ücretsiz Keşif Al →
                </button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 7. UYGULAMA ÖNCESİ & SONRASI KARŞILAŞTIRMA SÜRGÜSÜ */}
      {seciliKarsilastirmaProje && seciliKarsilastirmaProje.gorsel && (
        <section id="oncesi-sonrasi" className="py-24 px-4 sm:px-6 max-w-6xl mx-auto overflow-x-hidden">
          <Reveal className="text-center mb-10">
            <span
              className={`text-xs font-bold tracking-[0.25em] uppercase ${
                koyuTema ? "text-emerald-400" : "text-emerald-600"
              }`}
            >
              Mimari Dönüşüm
            </span>
            <h2
              className={`text-3xl md:text-5xl font-extrabold mt-2 ${
                koyuTema ? "text-white" : "text-slate-900"
              }`}
            >
              Uygulama Öncesi & Sonrası Farkı
            </h2>
            <p
              className={`mt-3 text-sm md:text-base ${
                koyuTema ? "text-slate-400" : "text-slate-600"
              }`}
            >
              Sürgüyü sağa-sola kaydırarak ham alan planı ile tamamlanmış uygulama arasındaki farkı görün.
            </p>

            {vitrinProjeleri.length > 1 && (
              <div className="flex flex-wrap justify-center gap-2 mt-6">
                {vitrinProjeleri.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setKarsilastirmaIndex(idx)}
                    className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                      karsilastirmaIndex === idx
                        ? "bg-sky-500 text-black shadow-lg shadow-sky-500/20"
                        : koyuTema
                        ? "bg-slate-900 text-slate-300 border border-white/10 hover:border-white/30"
                        : "bg-white text-slate-700 border border-slate-200 hover:border-sky-400"
                    }`}
                  >
                    {p.baslik}
                  </button>
                ))}
              </div>
            )}
          </Reveal>

          <Reveal>
            <div
              className={`relative aspect-[16/9] max-h-[520px] w-full rounded-3xl overflow-hidden border shadow-2xl select-none ${
                koyuTema ? "border-white/15" : "border-slate-200"
              }`}
            >
              <img
                src={seciliKarsilastirmaProje.gorsel}
                alt={`${seciliKarsilastirmaProje.baslik} Sonrası`}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <span className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10 bg-emerald-500 text-black font-black text-[9px] sm:text-xs px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full shadow-lg">
                SONRASI • {seciliKarsilastirmaProje.kategori}
              </span>

              <div
                style={{ clipPath: `inset(0 ${100 - karsilastirmaOran}% 0 0)` }}
                className="absolute inset-0"
              >
                <img
                  src={seciliKarsilastirmaProje.gorsel}
                  alt={`${seciliKarsilastirmaProje.baslik} Öncesi`}
                  className="w-full h-full object-cover grayscale contrast-125 brightness-55"
                />
                <div
                  className="absolute inset-0 opacity-30"
                  style={{
                    backgroundImage:
                      "linear-gradient(to right, #38bdf8 1px, transparent 1px), linear-gradient(to bottom, #38bdf8 1px, transparent 1px)",
                    backgroundSize: "36px 36px",
                  }}
                />
                <span className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10 bg-slate-950/90 border border-white/15 text-slate-200 font-bold text-[9px] sm:text-xs px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full">
                  HAM ALAN (ÖNCESİ)
                </span>
              </div>

              <div
                style={{ left: `${karsilastirmaOran}%` }}
                className="absolute top-0 bottom-0 w-0.5 bg-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.95)] pointer-events-none z-20"
              >
                <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-sky-500 text-black font-black text-xs flex items-center justify-center shadow-2xl border-2 border-white">
                  ⇄
                </div>
              </div>

              <input
                type="range"
                min={5}
                max={95}
                value={karsilastirmaOran}
                onChange={(e) => setKarsilastirmaOran(Number(e.target.value))}
                aria-label="Öncesi ve Sonrası Karşılaştırma Sürgüsü"
                className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-30"
              />
            </div>
          </Reveal>
        </section>
      )}

      {/* 8. İNTERAKTİF PROJE KEŞİF SİHİRBAZI */}
      <section
        id="sihirbaz"
        className={`py-24 px-4 sm:px-6 border-y overflow-x-hidden transition-colors duration-500 ${
          koyuTema
            ? "bg-slate-900/45 border-white/10"
            : "bg-slate-100/80 border-slate-200"
        }`}
      >
        <div className="max-w-5xl mx-auto">
          <Reveal className="text-center mb-12">
            <span
              className={`text-xs font-bold tracking-[0.25em] uppercase ${
                koyuTema ? "text-sky-400" : "text-sky-600"
              }`}
            >
              Akıllı Planlayıcı
            </span>
            <h2
              className={`text-3xl md:text-5xl font-extrabold mt-2 ${
                koyuTema ? "text-white" : "text-slate-900"
              }`}
            >
              Projenizi 30 Saniyede Tasarlayın
            </h2>
            <p
              className={`mt-3 text-sm md:text-base ${
                koyuTema ? "text-slate-400" : "text-slate-600"
              }`}
            >
              İhtiyacınız olan sistemi ve yaklaşık alanı seçin, size özel teknik keşif paketini tek tıkla oluşturalım.
            </p>
          </Reveal>

          <Reveal>
            <div
              className={`border rounded-3xl p-5 sm:p-6 md:p-10 shadow-2xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center ${
                koyuTema
                  ? "bg-[#0B0F19] border-white/10"
                  : "bg-white border-slate-200 shadow-slate-200/70"
              }`}
            >
              <div className="lg:col-span-7 space-y-7">
                <div>
                  <label
                    className={`block text-xs font-bold uppercase tracking-wider mb-3 ${
                      koyuTema ? "text-sky-400" : "text-sky-600"
                    }`}
                  >
                    1. Uygulama Yapılacak Sistem
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {["Pergola", "Kış Bahçesi", "Cam Balkon"].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setSihirbazSistem(sec)}
                        className={`py-3 sm:py-3.5 px-2 sm:px-3 rounded-xl text-[11px] sm:text-sm font-bold border transition-all cursor-pointer whitespace-nowrap ${
                          sihirbazSistem === sec
                            ? "bg-sky-500 text-black border-sky-400 shadow-lg shadow-sky-500/20"
                            : koyuTema
                            ? "bg-slate-900 text-slate-300 border-white/10 hover:border-white/25"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        {sec}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      className={`text-xs font-bold uppercase tracking-wider ${
                        koyuTema ? "text-sky-400" : "text-sky-600"
                      }`}
                    >
                      2. Tahmini Alan Genişliği
                    </label>
                    <span
                      className={`text-base sm:text-lg font-black border px-3 sm:px-3.5 py-1 rounded-lg ${
                        koyuTema
                          ? "text-white bg-slate-900 border-white/10"
                          : "text-slate-900 bg-slate-100 border-slate-200"
                      }`}
                    >
                      {sihirbazMetrekare} m²
                    </span>
                  </div>
                  <input
                    type="range"
                    min={8}
                    max={120}
                    step={2}
                    value={sihirbazMetrekare}
                    onChange={(e) => setSihirbazMetrekare(Number(e.target.value))}
                    className="w-full accent-sky-500 cursor-pointer h-2 bg-slate-700 rounded-lg"
                  />
                  <div className="flex justify-between text-[10px] sm:text-[11px] text-slate-500 mt-1">
                    <span>8 m² (Balkon)</span>
                    <span>45 m² (Teras)</span>
                    <span>120 m² (Ticari)</span>
                  </div>
                </div>

                <div>
                  <label
                    className={`block text-xs font-bold uppercase tracking-wider mb-3 ${
                      koyuTema ? "text-sky-400" : "text-sky-600"
                    }`}
                  >
                    3. Tercih Edilen Donanımlar
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "Gizli LED Aydınlatma",
                      "Uzaktan Kumanda",
                      "Isıcam Konfor",
                      "Rüzgar & Yağmur Sensörü",
                      "Giyotin Yan Kapama",
                    ].map((ek) => {
                      const secili = sihirbazEkstralar.includes(ek);
                      return (
                        <button
                          key={ek}
                          type="button"
                          onClick={() => ekstraSecToggle(ek)}
                          className={`px-3 sm:px-3.5 py-2 rounded-full text-xs font-semibold border transition cursor-pointer ${
                            secili
                              ? koyuTema
                                ? "bg-sky-500/20 border-sky-400 text-sky-300"
                                : "bg-sky-50 border-sky-500 text-sky-700"
                              : koyuTema
                              ? "bg-slate-900 border-white/10 text-slate-400 hover:text-white"
                              : "bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {secili ? "✓ " : "+ "}
                          {ek}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div
                className={`lg:col-span-5 border rounded-2xl p-6 flex flex-col justify-between space-y-6 ${
                  koyuTema
                    ? "bg-gradient-to-br from-slate-900 to-[#07090E] border-sky-500/30"
                    : "bg-gradient-to-br from-sky-50 to-white border-sky-200"
                }`}
              >
                <div>
                  <span
                    className={`text-[11px] font-bold uppercase tracking-widest ${
                      koyuTema ? "text-sky-400" : "text-sky-600"
                    }`}
                  >
                    Seçilen Proje Özeti
                  </span>
                  <h3
                    className={`text-2xl font-black mt-1 ${
                      koyuTema ? "text-white" : "text-slate-900"
                    }`}
                  >
                    {sihirbazSistem}
                  </h3>

                  <div
                    className={`mt-5 space-y-3 text-xs border-t pt-4 ${
                      koyuTema ? "border-white/10" : "border-slate-200"
                    }`}
                  >
                    <div className="flex justify-between">
                      <span className={koyuTema ? "text-slate-400" : "text-slate-500"}>
                        Uygulama Alanı:
                      </span>
                      <span className={`font-bold ${koyuTema ? "text-white" : "text-slate-900"}`}>
                        Yaklaşık {sihirbazMetrekare} m²
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className={koyuTema ? "text-slate-400" : "text-slate-500"}>
                        Tahmini Teslimat:
                      </span>
                      <span
                        className={`font-bold ${
                          koyuTema ? "text-emerald-400" : "text-emerald-600"
                        }`}
                      >
                        {sihirbazMetrekare > 50 ? "10 - 15 İş Günü" : "7 - 10 İş Günü"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className={koyuTema ? "text-slate-400" : "text-slate-500"}>
                        Yerinde Keşif & Ölçü:
                      </span>
                      <span className={`font-bold ${koyuTema ? "text-sky-400" : "text-sky-600"}`}>
                        Ücretsiz
                      </span>
                    </div>
                    <div className="pt-2">
                      <span
                        className={`block mb-1.5 ${
                          koyuTema ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        Seçili Donanımlar:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {sihirbazEkstralar.length > 0 ? (
                          sihirbazEkstralar.map((e) => (
                            <span
                              key={e}
                              className={`border px-2.5 py-1 rounded text-[11px] ${
                                koyuTema
                                  ? "bg-white/5 border-white/10 text-slate-200"
                                  : "bg-white border-slate-200 text-slate-700 font-medium"
                              }`}
                            >
                              {e}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-500">Standart Paket</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={sihirbaziFormaAktar}
                  className="w-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold py-4 rounded-xl text-sm transition shadow-xl shadow-sky-500/20 cursor-pointer"
                >
                  Bu Özelliklerle Net Fiyat Al →
                </button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 9. KURUMSAL */}
      <section id="kurumsal" className="py-24 px-4 sm:px-6 max-w-7xl mx-auto overflow-x-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <Reveal direction="left">
            <div
              className={`rounded-3xl border p-6 sm:p-10 shadow-2xl space-y-6 ${
                koyuTema
                  ? "border-white/10 bg-gradient-to-br from-slate-900 via-[#0B0F19] to-slate-950"
                  : "border-slate-200 bg-gradient-to-br from-sky-50 via-white to-slate-100 shadow-slate-200/60"
              }`}
            >
              <div
                className={`inline-flex items-center gap-2 border text-xs font-bold px-3.5 py-1.5 rounded-full ${
                  koyuTema
                    ? "bg-sky-500/10 border-sky-500/30 text-sky-400"
                    : "bg-sky-100 border-sky-200 text-sky-700"
                }`}
              >
                <span>PRATİK YAPI MÜHENDİSLİK</span>
              </div>
              <h3
                className={`text-2xl sm:text-3xl font-black ${
                  koyuTema ? "text-white" : "text-slate-900"
                }`}
              >
                Kendi Atölyemizden Tüm İstanbul’a Anahtar Teslim Üretim
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 pt-2">
                <div
                  className={`border rounded-2xl p-4 ${
                    koyuTema
                      ? "bg-white/5 border-white/10"
                      : "bg-white border-slate-200 shadow-sm"
                  }`}
                >
                  <p
                    className={`text-xl sm:text-2xl font-black ${
                      koyuTema ? "text-sky-400" : "text-sky-600"
                    }`}
                  >
                    6063-T6
                  </p>
                  <p
                    className={`text-xs mt-1 ${
                      koyuTema ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    Kalın Etli Alüminyum
                  </p>
                </div>
                <div
                  className={`border rounded-2xl p-4 ${
                    koyuTema
                      ? "bg-white/5 border-white/10"
                      : "bg-white border-slate-200 shadow-sm"
                  }`}
                >
                  <p
                    className={`text-xl sm:text-2xl font-black ${
                      koyuTema ? "text-emerald-400" : "text-emerald-600"
                    }`}
                  >
                    7-14 Gün
                  </p>
                  <p
                    className={`text-xs mt-1 ${
                      koyuTema ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    Ortalama Teslim Süresi
                  </p>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal direction="right" delay={120}>
            <span
              className={`text-xs font-bold tracking-[0.25em] uppercase ${
                koyuTema ? "text-sky-400" : "text-sky-600"
              }`}
            >
              Kurumsal
            </span>
            <h2
              className={`text-3xl md:text-4xl font-extrabold mt-2 mb-6 ${
                koyuTema ? "text-white" : "text-slate-900"
              }`}
            >
              Kalite Tesadüf Değil, 15 Yıllık Tecrübenin Sonucudur
            </h2>
            <p
              className={`leading-relaxed mb-4 text-sm md:text-base ${
                koyuTema ? "text-slate-300" : "text-slate-700"
              }`}
            >
              Pratik Yapı olarak, 15 yılı aşkın süredir İstanbul başta olmak üzere konut, villa, kafe ve restoran projelerine modern pergola, kış bahçesi ve cam balkon sistemleri üretiyoruz.
            </p>
            <p
              className={`leading-relaxed mb-8 text-sm md:text-base ${
                koyuTema ? "text-slate-400" : "text-slate-600"
              }`}
            >
              Amacımız sadece bir alan kapatmak değil; yapınızın mimarisine değer katan, uzun yıllar sorunsuz çalışan estetik yaşam alanları oluşturmaktır.
            </p>
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t text-xs md:text-sm ${
                koyuTema ? "border-white/10" : "border-slate-200"
              }`}
            >
              <div
                className={`flex items-center gap-2 font-semibold ${
                  koyuTema ? "text-slate-200" : "text-slate-800"
                }`}
              >
                <span className={koyuTema ? "text-emerald-400" : "text-emerald-600"}>✓</span> Kendi Atölyemizde Üretim
              </div>
              <div
                className={`flex items-center gap-2 font-semibold ${
                  koyuTema ? "text-slate-200" : "text-slate-800"
                }`}
              >
                <span className={koyuTema ? "text-emerald-400" : "text-emerald-600"}>✓</span> Zamanında Teslimat Sözü
              </div>
              <div
                className={`flex items-center gap-2 font-semibold ${
                  koyuTema ? "text-slate-200" : "text-slate-800"
                }`}
              >
                <span className={koyuTema ? "text-emerald-400" : "text-emerald-600"}>✓</span> Sertifikalı Motor & Aksam
              </div>
              <div
                className={`flex items-center gap-2 font-semibold ${
                  koyuTema ? "text-slate-200" : "text-slate-800"
                }`}
              >
                <span className={koyuTema ? "text-emerald-400" : "text-emerald-600"}>✓</span> Satış Sonrası Teknik Servis
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 10. SIKÇA SORULAN SORULAR */}
      <section
        id="sss"
        className={`py-24 px-4 sm:px-6 border-t overflow-x-hidden transition-colors duration-500 ${
          koyuTema
            ? "bg-slate-900/45 border-white/10"
            : "bg-slate-100/80 border-slate-200"
        }`}
      >
        <div className="max-w-4xl mx-auto">
          <Reveal className="text-center mb-12">
            <span
              className={`text-xs font-bold tracking-[0.25em] uppercase ${
                koyuTema ? "text-sky-400" : "text-sky-600"
              }`}
            >
              Merak Edilenler
            </span>
            <h2
              className={`text-3xl md:text-4xl font-extrabold mt-2 ${
                koyuTema ? "text-white" : "text-slate-900"
              }`}
            >
              Sıkça Sorulan Sorular
            </h2>
          </Reveal>

          <div className="space-y-3">
            {SSS_LISTESI.map((item, idx) => {
              const acik = acikSssIndex === idx;
              return (
                <div
                  key={item.soru}
                  className={`border rounded-2xl overflow-hidden transition-colors ${
                    koyuTema
                      ? "bg-[#0B0F19] border-white/10 hover:border-white/25"
                      : "bg-white border-slate-200 hover:border-sky-300 shadow-sm"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setAcikSssIndex(acik ? null : idx)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span
                      className={`font-bold text-sm md:text-base ${
                        koyuTema ? "text-white" : "text-slate-900"
                      }`}
                    >
                      {item.soru}
                    </span>
                    <span
                      className={`font-bold text-lg shrink-0 transition-transform duration-300 ${
                        koyuTema ? "text-sky-400" : "text-sky-600"
                      } ${acik ? "rotate-45" : "rotate-0"}`}
                    >
                      +
                    </span>
                  </button>
                  <div
                    className={`grid transition-all duration-300 ease-in-out ${
                      acik ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p
                        className={`px-5 pb-5 text-xs md:text-sm leading-relaxed border-t pt-3 ${
                          koyuTema
                            ? "text-slate-400 border-white/5"
                            : "text-slate-600 border-slate-100"
                        }`}
                      >
                        {item.cevap}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11. İLETİŞİM & RANDEVU FORMU */}
      <section
        id="iletisim"
        className={`py-24 px-4 sm:px-6 border-t overflow-x-hidden transition-colors duration-500 ${
          koyuTema
            ? "bg-[#07090E] border-white/10"
            : "bg-slate-50 border-slate-200"
        }`}
      >
        <div className="max-w-5xl mx-auto">
          <Reveal className="text-center mb-14">
            <span
              className={`text-xs font-bold tracking-[0.25em] uppercase ${
                koyuTema ? "text-sky-400" : "text-sky-600"
              }`}
            >
              Bize Ulaşın
            </span>
            <h2
              className={`text-3xl md:text-5xl font-extrabold mt-2 ${
                koyuTema ? "text-white" : "text-slate-900"
              }`}
            >
              Ücretsiz Keşif & Fiyat Teklifi
            </h2>
          </Reveal>

          <Reveal>
            <div
              className={`border rounded-3xl overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2 ${
                koyuTema
                  ? "bg-[#0B0F19] border-white/10"
                  : "bg-white border-slate-200 shadow-slate-200/70"
              }`}
            >
              <div
                className={`p-6 sm:p-8 md:p-12 flex flex-col justify-between border-b md:border-b-0 md:border-r ${
                  koyuTema
                    ? "bg-gradient-to-br from-slate-900 via-[#0B0F19] to-black border-white/10"
                    : "bg-gradient-to-br from-slate-50 via-white to-sky-50/60 border-slate-200"
                }`}
              >
                <div>
                  <h3
                    className={`text-2xl font-bold mb-2 ${
                      koyuTema ? "text-white" : "text-slate-900"
                    }`}
                  >
                    Doğrudan İletişim
                  </h3>
                  <p
                    className={`text-sm mb-8 ${
                      koyuTema ? "text-slate-400" : "text-slate-600"
                    }`}
                  >
                    Projeniz için ölçü ve net fiyat bilgisi almak üzere bizi arayabilir veya WhatsApp üzerinden alanınızın fotoğrafını gönderebilirsiniz.
                  </p>

                  <div className="space-y-4">
                    <a
                      href="tel:+905348752122"
                      className={`flex items-center gap-3.5 text-base md:text-lg font-bold transition ${
                        koyuTema
                          ? "text-white hover:text-sky-400"
                          : "text-slate-900 hover:text-sky-600"
                      }`}
                    >
                      <span
                        className={`w-10 h-10 shrink-0 rounded-xl border flex items-center justify-center text-sm ${
                          koyuTema
                            ? "bg-sky-500/10 border-sky-500/30 text-sky-400"
                            : "bg-sky-50 border-sky-200 text-sky-600"
                        }`}
                      >
                        📞
                      </span>
                      +90 534 875 21 22
                    </a>
                    <a
                      href="tel:+905330874097"
                      className={`flex items-center gap-3.5 text-base md:text-lg font-bold transition ${
                        koyuTema
                          ? "text-white hover:text-sky-400"
                          : "text-slate-900 hover:text-sky-600"
                      }`}
                    >
                      <span
                        className={`w-10 h-10 shrink-0 rounded-xl border flex items-center justify-center text-sm ${
                          koyuTema
                            ? "bg-sky-500/10 border-sky-500/30 text-sky-400"
                            : "bg-sky-50 border-sky-200 text-sky-600"
                        }`}
                      >
                        📞
                      </span>
                      +90 533 087 40 97
                    </a>
                    <a
                      href="mailto:info@pratikyapi.com"
                      className={`flex items-center gap-3.5 text-sm transition break-all ${
                        koyuTema
                          ? "text-slate-300 hover:text-sky-400"
                          : "text-slate-700 font-medium hover:text-sky-600"
                      }`}
                    >
                      <span
                        className={`w-10 h-10 shrink-0 rounded-xl border flex items-center justify-center text-sm ${
                          koyuTema
                            ? "bg-white/5 border-white/10"
                            : "bg-slate-100 border-slate-200"
                        }`}
                      >
                        ✉️
                      </span>
                      info@pratikyapi.com
                    </a>
                  </div>
                </div>

                <div
                  className={`mt-8 pt-6 border-t flex flex-wrap gap-3 ${
                    koyuTema ? "border-white/10" : "border-slate-200"
                  }`}
                >
                  <a
                    href="https://instagram.com/prtyapi"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition ${
                      koyuTema
                        ? "bg-white/10 hover:bg-sky-500 hover:text-black text-white"
                        : "bg-slate-900 hover:bg-sky-600 text-white"
                    }`}
                  >
                    Instagram’da Takip Et (@prtyapi)
                  </a>
                </div>
              </div>

              <div className="p-6 sm:p-8 md:p-12 flex flex-col justify-center">
                {randevuAlindi ? (
                  <div
                    className={`text-center border p-8 rounded-2xl ${
                      koyuTema
                        ? "bg-emerald-500/10 border-emerald-500/30"
                        : "bg-emerald-50 border-emerald-200"
                    }`}
                  >
                    <div
                      className={`text-5xl mb-3 ${
                        koyuTema ? "text-emerald-400" : "text-emerald-600"
                      }`}
                    >
                      ✓
                    </div>
                    <h3
                      className={`text-2xl font-bold mb-2 ${
                        koyuTema ? "text-white" : "text-slate-900"
                      }`}
                    >
                      Talebiniz Alındı!
                    </h3>
                    <p
                      className={`text-sm ${
                        koyuTema ? "text-slate-300" : "text-slate-600"
                      }`}
                    >
                      Sayın <strong>{adSoyad}</strong>, keşif talebiniz ekibimize ulaştı. En kısa sürede sizi arayacağız.
                    </p>
                    <button
                      onClick={() => {
                        setRandevuAlindi(false);
                        setAdSoyad("");
                        setTelefon("");
                      }}
                      className={`mt-6 text-xs underline cursor-pointer ${
                        koyuTema
                          ? "text-sky-400 hover:text-sky-300"
                          : "text-sky-600 hover:text-sky-500"
                      }`}
                    >
                      Yeni bir talep oluştur
                    </button>
                  </div>
                ) : (
                  <form className="flex flex-col gap-4">
                    {hataMesaji && (
                      <div
                        className={`p-3 rounded-xl border text-xs font-semibold ${
                          koyuTema
                            ? "bg-red-500/10 text-red-400 border-red-500/30"
                            : "bg-red-50 text-red-600 border-red-200"
                        }`}
                      >
                        {hataMesaji}
                      </div>
                    )}
                    <div>
                      <label
                        className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${
                          koyuTema ? "text-slate-400" : "text-slate-600"
                        }`}
                      >
                        Ad Soyad
                      </label>
                      <input
                        type="text"
                        value={adSoyad}
                        onChange={(e) => setAdSoyad(e.target.value)}
                        placeholder="Adınız Soyadınız"
                        className={`w-full p-3.5 rounded-xl border text-sm outline-none transition ${
                          koyuTema
                            ? "bg-slate-950 border-white/10 text-white focus:border-sky-400"
                            : "bg-slate-50 border-slate-300 text-slate-900 focus:border-sky-500 focus:bg-white"
                        }`}
                      />
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${
                          koyuTema ? "text-slate-400" : "text-slate-600"
                        }`}
                      >
                        Telefon Numaranız
                      </label>
                      <input
                        type="tel"
                        value={telefon}
                        onChange={(e) => setTelefon(e.target.value)}
                        placeholder="05XX XXX XX XX"
                        className={`w-full p-3.5 rounded-xl border text-sm outline-none transition ${
                          koyuTema
                            ? "bg-slate-950 border-white/10 text-white focus:border-sky-400"
                            : "bg-slate-50 border-slate-300 text-slate-900 focus:border-sky-500 focus:bg-white"
                        }`}
                      />
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${
                          koyuTema ? "text-slate-400" : "text-slate-600"
                        }`}
                      >
                        İlgilendiğiniz Sistem / Detay
                      </label>
                      <input
                        type="text"
                        value={hizmet}
                        onChange={(e) => setHizmet(e.target.value)}
                        placeholder="Örn: Pergola, Kış Bahçesi veya Cam Balkon"
                        className={`w-full p-3.5 rounded-xl border text-sm outline-none transition ${
                          koyuTema
                            ? "bg-slate-950 border-white/10 text-white focus:border-sky-400"
                            : "bg-slate-50 border-slate-300 text-slate-900 focus:border-sky-500 focus:bg-white"
                        }`}
                      />
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {["Pergola", "Kış Bahçesi", "Cam Balkon"].map((h) => (
                          <button
                            key={h}
                            type="button"
                            onClick={() => setHizmet(h)}
                            className={`text-[11px] border px-2.5 py-1 rounded-lg cursor-pointer ${
                              koyuTema
                                ? "bg-white/5 hover:bg-white/10 border-white/10 text-slate-300"
                                : "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700 font-medium"
                            }`}
                          >
                            {h}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={gonderiliyor}
                      onClick={randevuGonder}
                      className="mt-3 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white p-4 rounded-xl font-bold text-sm transition shadow-lg shadow-sky-500/20 disabled:opacity-50 cursor-pointer active:scale-95"
                    >
                      {gonderiliyor ? "Gönderiliyor..." : "Ücretsiz Keşif Talebi Gönder"}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* TEKNİK DETAY & RENK KARTELASI PENCERESİ */}
      {seciliSistemModal && (
        <div
          onClick={() => setSeciliSistemModal(null)}
          className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`border rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 shadow-2xl space-y-6 ${
              koyuTema
                ? "bg-[#0B0F19] border-white/15 text-white"
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span
                  className={`text-xs font-bold uppercase tracking-widest ${
                    koyuTema ? "text-sky-400" : "text-sky-600"
                  }`}
                >
                  {seciliSistemModal.altBaslik}
                </span>
                <h3 className="text-2xl font-black mt-1">
                  {seciliSistemModal.baslik}
                </h3>
              </div>
              <button
                onClick={() => setSeciliSistemModal(null)}
                className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-sm cursor-pointer ${
                  koyuTema
                    ? "bg-white/10 hover:bg-white/20 text-white"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                }`}
              >
                ✕
              </button>
            </div>

            <p
              className={`text-sm leading-relaxed ${
                koyuTema ? "text-slate-300" : "text-slate-600"
              }`}
            >
              {seciliSistemModal.aciklama}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {seciliSistemModal.teknikDetaylar.map((td) => (
                <div
                  key={td.etiket}
                  className={`border rounded-xl p-3.5 ${
                    koyuTema
                      ? "bg-slate-950 border-white/10"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <p className="text-[11px] text-slate-400">{td.etiket}</p>
                  <p className="text-xs font-bold mt-1">{td.deger}</p>
                </div>
              ))}
            </div>

            <div>
              <p
                className={`text-xs font-bold uppercase tracking-wider mb-2.5 ${
                  koyuTema ? "text-sky-400" : "text-sky-600"
                }`}
              >
                Profil & Cam Renk Kartelası
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {seciliSistemModal.renkSecenekleri.map((renk) => (
                  <div
                    key={renk.ad}
                    className={`flex items-center gap-2.5 border rounded-xl p-2.5 ${
                      koyuTema
                        ? "bg-slate-950 border-white/10 text-slate-200"
                        : "bg-slate-50 border-slate-200 text-slate-800"
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full border border-slate-400/50 shrink-0"
                      style={{ backgroundColor: renk.hex }}
                    />
                    <span className="text-xs font-medium">{renk.ad}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={() => formaGit(seciliSistemModal.kategoriAdi)}
                className={`flex-1 font-bold py-3.5 rounded-xl text-sm transition cursor-pointer ${
                  koyuTema
                    ? "bg-sky-500 hover:bg-sky-400 text-black"
                    : "bg-sky-600 hover:bg-sky-500 text-white"
                }`}
              >
                Bu Sistem İçin Ücretsiz Keşif Al
              </button>
              <button
                onClick={() => setSeciliSistemModal(null)}
                className={`font-semibold px-6 py-3.5 rounded-xl text-sm transition cursor-pointer ${
                  koyuTema
                    ? "bg-white/10 hover:bg-white/15 text-white"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                }`}
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer
        className={`py-10 px-6 text-center text-xs border-t transition-colors duration-500 ${
          koyuTema
            ? "text-slate-500 border-white/10 bg-[#07090E]"
            : "text-slate-500 border-slate-200 bg-white"
        }`}
      >
        © 2026 Pratik Yapı — Pergola, Kış Bahçesi & Cam Balkon Sistemleri. Tüm hakları saklıdır.
      </footer>

      {/* SABİT WHATSAPP BUTONU */}
      <a
        href="https://wa.me/905330874097"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-5 py-3.5 rounded-full shadow-2xl hover:scale-105 transition-all duration-300 z-40 flex items-center gap-2 text-sm"
        title="WhatsApp İletişim"
      >
        <span className="text-xl">💬</span>
        <span>WhatsApp</span>
      </a>
    </div>
  );
}