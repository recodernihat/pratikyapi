"use client";

import React, { useState, useEffect, useRef } from "react";
import { db } from "./firebase";
import { collection, getDocs, addDoc, query, orderBy } from "firebase/firestore";

interface Proje {
  id: string;
  baslik: string;
  kategori: string;
  gorsel?: string;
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
}: {
  children: React.ReactNode;
  className?: string;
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
    const rotateX = ((y - centerY) / centerY) * -3.5;
    const rotateY = ((x - centerX) / centerX) * 3.5;

    setStil({
      transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.01, 1.01, 1.01)`,
      backgroundImage: `radial-gradient(circle at ${x}px ${y}px, rgba(14, 165, 233, 0.08), transparent 60%)`,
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
  const [kaydirildi, setKaydirildi] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const [scrollYuzde, setScrollYuzde] = useState(0);
  const [drawerAcik, setDrawerAcik] = useState(false);
  const [yerelFotoHata, setYerelFotoHata] = useState(false);

  // Öncesi / Sonrası Karşılaştırma State
  const [karsilastirmaOran, setKarsilastirmaOran] = useState(50);
  const [karsilastirmaIndex, setKarsilastirmaIndex] = useState(0);

  // Canlı İnteraktif Sistem Simülatörü State (Varsayılan Gündüz Modu)
  const [simLamelAciklik, setSimLamelAciklik] = useState(25);
  const [simLedAcik, setSimLedAcik] = useState(true);
  const [simGiyotinKapali, setSimGiyotinKapali] = useState(75);
  const [simGeceModu, setSimGeceModu] = useState(false);
  const [simYagmurModu, setSimYagmurModu] = useState(false);
  const [simKasaRengi, setSimKasaRengi] = useState<"antrasit" | "siyah" | "titanyum" | "ahsap">("antrasit");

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

  useEffect(() => {
    const projeleriCek = async () => {
      try {
        const snap = await getDocs(query(collection(db, "projeler"), orderBy("createdAt", "desc")));
        setProjeler(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Proje, "id">) })));
      } catch (err) {
        console.error("Projeler yüklenemedi:", err);
      }
    };
    projeleriCek();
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
    vitrinProjeleri[0]?.gorsel || (!yerelFotoHata ? "/bioklimatik.jpg" : null);

  const heroArkaPlanOpaklik = Math.max(0, 0.16 * (1 - scrollY / 450));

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
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans scroll-smooth selection:bg-sky-500 selection:text-white overflow-x-hidden">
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
          20% { opacity: 0.75; }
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
          className="h-full bg-gradient-to-r from-sky-500 via-blue-600 to-emerald-500 transition-all duration-150"
          style={{ width: `${scrollYuzde}%` }}
        />
      </div>

      {/* 1. ÜST MİKRO BİLGİ ŞERİDİ */}
      <div className="bg-slate-100 border-b border-slate-200 text-[11px] text-slate-600 py-2 px-6 hidden md:block">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-6 font-medium">
            <span>✓ Tüm İstanbul’a Ücretsiz Yerinde Keşif</span>
            <span>🛡️ 15 Yıllık Sektör Tecrübesi & 2 Yıl Sistem Garantisi</span>
          </div>
          <div className="flex items-center gap-5 font-semibold text-slate-800">
            <a href="tel:+905348752122" className="hover:text-sky-600 transition">
              📞 +90 534 875 21 22
            </a>
            <a href="tel:+905330874097" className="hover:text-sky-600 transition">
              📞 +90 533 087 40 97
            </a>
          </div>
        </div>
      </div>

      {/* 2. DİNAMİK NAVBAR + SAĞ ÜST KÖŞEDE 3 ÇİZGİ MENÜ BUTONU */}
      <nav
        className={`sticky top-0 z-50 transition-all duration-500 px-5 md:px-10 ${
          kaydirildi
            ? "bg-white/95 backdrop-blur-xl border-b border-slate-200 py-3.5 shadow-md shadow-slate-200/70"
            : "bg-white/80 backdrop-blur-md border-b border-slate-200/70 py-5"
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <a href="#" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-600 text-white font-black text-xs flex flex-col items-center justify-center leading-none shadow-md shadow-sky-500/25 group-hover:rotate-3 group-hover:scale-105 transition-all duration-300">
              <span>PRATİK</span>
              <span className="text-[8px] tracking-widest mt-0.5 text-sky-100">YAPI</span>
            </div>
            <div>
              <div className="text-xl font-black tracking-widest uppercase leading-none text-slate-900">
                PRATİK<span className="text-sky-600">YAPI</span>
              </div>
              <p className="text-[10px] text-slate-500 tracking-[0.22em] uppercase mt-1">
                Pergola & Cam Sistemleri
              </p>
            </div>
          </a>

          <div className="hidden xl:flex items-center space-x-7 text-sm font-semibold text-slate-600">
            <a href="#sistemler" className="hover:text-sky-600 transition-colors">
              Sistemlerimiz
            </a>
            <a href="#simulator" className="hover:text-sky-600 transition-colors">
              Canlı Simülatör
            </a>
            <a href="#oncesi-sonrasi" className="hover:text-sky-600 transition-colors">
              Öncesi / Sonrası
            </a>
            <a href="#sihirbaz" className="hover:text-sky-600 transition-colors">
              Keşif Planlayıcı
            </a>
            <a href="#kurumsal" className="hover:text-sky-600 transition-colors">
              Kurumsal
            </a>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="#iletisim"
              className="hidden sm:inline-flex items-center gap-2 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold text-xs md:text-sm px-5 py-2.5 rounded-full transition-all duration-300 shadow-md shadow-sky-500/25 active:scale-95"
            >
              <span>Ücretsiz Keşif</span>
              <span>→</span>
            </a>

            <button
              onClick={() => setDrawerAcik(!drawerAcik)}
              className="group relative w-11 h-11 rounded-xl bg-slate-100 hover:bg-sky-50 border border-slate-200 hover:border-sky-400 flex flex-col items-center justify-center gap-1.5 transition-all duration-300 cursor-pointer"
              aria-label="Menüyü Aç"
              title="Hızlı Menü"
            >
              <span
                className={`w-5 h-0.5 bg-slate-800 group-hover:bg-sky-600 rounded-full transition-all duration-300 ${
                  drawerAcik ? "rotate-45 translate-y-2" : ""
                }`}
              />
              <span
                className={`w-5 h-0.5 bg-slate-800 group-hover:bg-sky-600 rounded-full transition-all duration-300 ${
                  drawerAcik ? "opacity-0" : ""
                }`}
              />
              <span
                className={`w-5 h-0.5 bg-slate-800 group-hover:bg-sky-600 rounded-full transition-all duration-300 ${
                  drawerAcik ? "-rotate-45 -translate-y-2" : ""
                }`}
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
          className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        />
        <aside
          className={`absolute top-0 right-0 h-full w-80 sm:w-96 bg-white border-l border-slate-200 p-7 flex flex-col justify-between shadow-2xl transition-transform duration-500 ease-out ${
            drawerAcik ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div>
            <div className="flex items-center justify-between border-b border-slate-200 pb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 text-white font-black text-[10px] flex items-center justify-center">
                  PY
                </div>
                <span className="font-black tracking-widest text-sm uppercase text-slate-900">
                  PRATİK<span className="text-sky-600">YAPI</span>
                </span>
              </div>
              <button
                onClick={() => setDrawerAcik(false)}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold px-3 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Ücretsiz Keşif Hattı Aktif</span>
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
                  className="flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold text-slate-700 hover:bg-sky-50 hover:text-sky-600 transition"
                >
                  <span>{link.etiket}</span>
                  <span className="text-slate-400 text-xs">→</span>
                </a>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Hızlı İletişim Hatları
            </p>
            <a
              href="tel:+905348752122"
              className="block bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-900 transition"
            >
              📞 +90 534 875 21 22
            </a>
            <a
              href="tel:+905330874097"
              className="block bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-900 transition"
            >
              📞 +90 533 087 40 97
            </a>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <a
                href="https://wa.me/905330874097"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-2.5 rounded-xl text-xs text-center transition"
              >
                💬 WhatsApp
              </a>
              <button
                onClick={() => formaGit("Pergola")}
                className="bg-sky-600 hover:bg-sky-500 text-white font-bold py-2.5 rounded-xl text-xs text-center transition cursor-pointer"
              >
                Teklif Al
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* 3. HERO VİTRİN (AYDINLIK & FERAH MİMARİ GİRİŞ) */}
      <section className="relative min-h-[86vh] flex items-center justify-center px-6 py-24 overflow-hidden bg-white">
        <div
          style={{
            opacity: heroArkaPlanOpaklik,
            transform: `translateY(${scrollY * 0.22}px) scale(${1 + scrollY * 0.00015})`,
          }}
          className="absolute inset-0 pointer-events-none transition-opacity duration-150 ease-out"
        >
          {heroFotoSrc ? (
            <img
              src={heroFotoSrc}
              onError={() => setYerelFotoHata(true)}
              alt="Bioklimatik Pergola Arka Plan"
              className="w-full h-full object-cover blur-[1px]"
            />
          ) : (
            <svg
              viewBox="0 0 1440 800"
              preserveAspectRatio="xMidYMid slice"
              className="w-full h-full"
            >
              <defs>
                <linearGradient id="bioklimatikSky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e0f2fe" />
                  <stop offset="60%" stopColor="#f1f5f9" />
                  <stop offset="100%" stopColor="#f8fafc" />
                </linearGradient>
                <linearGradient id="beamMetal" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#64748b" />
                  <stop offset="50%" stopColor="#94a3b8" />
                  <stop offset="100%" stopColor="#64748b" />
                </linearGradient>
              </defs>

              <rect width="1440" height="800" fill="url(#bioklimatikSky)" />

              <polygon
                points="230,170 1210,170 1340,340 100,340"
                fill="#cbd5e1"
                stroke="#94a3b8"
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
                      stroke="#64748b"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}

              <rect x="95" y="334" width="1250" height="22" rx="4" fill="url(#beamMetal)" />
              <rect x="125" y="356" width="26" height="390" fill="#94a3b8" />
              <rect x="1289" y="356" width="26" height="390" fill="#94a3b8" />
              <rect x="70" y="696" width="1300" height="104" fill="#e2e8f0" />
            </svg>
          )}
        </div>

        <div className="absolute inset-0 bg-gradient-to-b from-sky-50/85 via-white/80 to-slate-50 pointer-events-none" />
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(to right, #0284c7 1px, transparent 1px), linear-gradient(to bottom, #0284c7 1px, transparent 1px)",
            backgroundSize: "72px 72px",
          }}
        />

        <div className="relative z-10 max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2.5 border border-sky-200 bg-sky-50/90 backdrop-blur-md text-sky-700 text-xs font-bold tracking-[0.22em] uppercase px-5 py-2 rounded-full mb-8 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span>15 Yıllık Mimari Uygulama & Mühendislik</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.08] text-slate-900 mb-6">
            Mekanlarınıza Değer Katan <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-600 via-blue-600 to-emerald-600 animate-shimmer">
              Bioklimatik & Cam Sistemleri
            </span>
          </h1>

          <p className="text-base sm:text-xl text-slate-600 max-w-2xl mx-auto mb-10 leading-relaxed">
            Işıklı otomatik pergola, dört mevsim ısı yalıtımlı kış bahçesi ve motorlu giyotin cam balkon çözümleriyle teras ve bahçelerinizi yeniden tasarlıyoruz.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="#iletisim"
              className="w-full sm:w-auto bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold px-8 py-4 rounded-xl text-base transition-all duration-300 shadow-xl shadow-sky-500/25 hover:-translate-y-1"
            >
              Ücretsiz Keşif Randevusu Al
            </a>
            <a
              href="#simulator"
              className="w-full sm:w-auto bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-semibold px-8 py-4 rounded-xl text-base transition-all duration-300 shadow-sm hover:-translate-y-1"
            >
              Canlı Sistemi Test Et ✦
            </a>
          </div>

          <div className="mt-14 hidden sm:flex justify-center">
            <a
              href="#sistemler"
              className="w-6 h-10 rounded-full border border-slate-300 bg-white/80 flex items-start justify-center p-1.5 text-sky-600 animate-float shadow-sm"
              aria-label="Aşağı Kaydır"
            >
              <span className="w-1 h-2 bg-sky-600 rounded-full" />
            </a>
          </div>
        </div>
      </section>

      {/* 4. ANİMASYONLU GÜVEN & SAYAÇ ŞERİDİ */}
      <section className="border-y border-slate-200 bg-white py-12 px-6">
        <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
          <Reveal delay={0}>
            <p className="text-3xl md:text-5xl font-black text-sky-600">
              <AnimatedCounter hedef={15} sonEk="+" />
            </p>
            <p className="text-xs text-slate-500 font-semibold mt-2 uppercase tracking-widest">
              Yıllık Tecrübe
            </p>
          </Reveal>
          <Reveal delay={100}>
            <p className="text-3xl md:text-5xl font-black text-slate-900">
              <AnimatedCounter hedef={450} sonEk="+" />
            </p>
            <p className="text-xs text-slate-500 font-semibold mt-2 uppercase tracking-widest">
              Teslim Edilen Proje
            </p>
          </Reveal>
          <Reveal delay={200}>
            <p className="text-3xl md:text-5xl font-black text-emerald-600">
              <AnimatedCounter hedef={2} sonEk=" Yıl" />
            </p>
            <p className="text-xs text-slate-500 font-semibold mt-2 uppercase tracking-widest">
              Motor & Sistem Garantisi
            </p>
          </Reveal>
        </div>
      </section>

      {/* 5. TEMİZ MİMARİ SİSTEM KARTLARI */}
      <section id="sistemler" className="py-24 px-6 max-w-7xl mx-auto">
        <Reveal className="text-center mb-16">
          <span className="text-sky-600 text-xs font-bold tracking-[0.25em] uppercase">
            Mimari Çözümlerimiz
          </span>
          <h2 className="text-3xl md:text-5xl font-extrabold mt-2 text-slate-900">
            Gölgelendirme & Cam Sistemleri
          </h2>
          <p className="text-slate-600 mt-4 max-w-2xl mx-auto text-sm md:text-base">
            Her mekanın yapısına özel statik projelendirme, birinci sınıf alüminyum profiller ve sessiz otomasyon teknolojisi.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {SISTEMLER.map((sistem, idx) => (
            <Reveal key={sistem.id} delay={idx * 120}>
              <TiltCard className="bg-white border border-slate-200 rounded-3xl p-8 hover:border-sky-400 flex flex-col justify-between h-full group shadow-xl shadow-slate-200/60">
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 font-black text-lg flex items-center justify-center">
                      {sistem.kod}
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 bg-slate-100 px-3 py-1 rounded-full">
                      {sistem.altBaslik}
                    </span>
                  </div>

                  <h3 className="text-2xl font-bold text-slate-900 mb-3 group-hover:text-sky-600 transition-colors">
                    {sistem.baslik}
                  </h3>
                  <p className="text-slate-600 text-sm leading-relaxed mb-6">
                    {sistem.aciklama}
                  </p>

                  <ul className="space-y-2.5 mb-8 border-t border-slate-100 pt-5">
                    {sistem.ozellikler.map((oz) => (
                      <li key={oz} className="flex items-start gap-2.5 text-xs text-slate-700 font-medium">
                        <span className="text-emerald-600 font-bold mt-0.5">✓</span>
                        <span>{oz}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    onClick={() => setSeciliSistemModal(sistem)}
                    className="bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 py-3 px-3 rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    Teknik & Renkler
                  </button>
                  <button
                    onClick={() => formaGit(sistem.kategoriAdi)}
                    className="bg-sky-600 hover:bg-sky-500 text-white py-3 px-3 rounded-xl text-xs font-bold transition cursor-pointer shadow-md shadow-sky-500/20"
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
      <section id="simulator" className="py-24 px-6 bg-slate-100/80 border-y border-slate-200">
        <div className="max-w-6xl mx-auto">
          <Reveal className="text-center mb-14">
            <span className="text-sky-600 text-xs font-bold tracking-[0.25em] uppercase">
              İnteraktif Teknoloji
            </span>
            <h2 className="text-3xl md:text-5xl font-extrabold mt-2 text-slate-900">
              Canlı Pergola & Giyotin Cam Simülatörü
            </h2>
            <p className="text-slate-600 mt-3 max-w-2xl mx-auto text-sm md:text-base">
              Gündüz/Gece modunu değiştirin, yağmur testi başlatın, tavan lamellerini ve motorlu giyotin camı canlı kontrol edin.
            </p>
          </Reveal>

          <Reveal>
            <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-10 shadow-xl shadow-slate-200/70 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div
                className={`lg:col-span-7 relative rounded-2xl overflow-hidden border border-slate-200 h-[360px] sm:h-[420px] flex flex-col justify-between p-6 select-none transition-colors duration-700 ${
                  simGeceModu
                    ? "bg-gradient-to-b from-[#060B19] via-[#0F172A] to-slate-900"
                    : "bg-gradient-to-b from-sky-500 via-sky-400 to-slate-200"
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
                        className="absolute top-0 w-[1.5px] h-6 bg-gradient-to-b from-transparent to-sky-200 animate-rain"
                      />
                    ))}
                  </div>
                )}

                <div
                  className="absolute inset-x-12 top-16 h-44 rounded-full blur-3xl transition-opacity duration-500 pointer-events-none"
                  style={{
                    opacity: simLedAcik ? (simGeceModu ? 0.65 : 0.35) : 0,
                    background: "rgba(224, 242, 254, 0.85)",
                  }}
                />

                <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                  <span className="bg-slate-900/75 backdrop-blur-md border border-white/15 px-3 py-1 rounded-full text-white">
                    Tavan Açıklığı: %{simLamelAciklik}
                  </span>
                  <div className="flex items-center gap-2">
                    {simYagmurModu && (
                      <span className="bg-sky-600 border border-sky-300 text-white px-3 py-1 rounded-full">
                        🌧️ Yağmur Aktif
                      </span>
                    )}
                    <span
                      className={`px-3 py-1 rounded-full border transition ${
                        simLedAcik
                          ? "bg-sky-600 border-sky-300 text-white"
                          : "bg-slate-900/75 border-white/15 text-slate-200"
                      }`}
                    >
                      LED: {simLedAcik ? "AÇIK" : "KAPALI"}
                    </span>
                  </div>
                </div>

                <div className="relative z-10 my-auto mx-auto w-full max-w-lg">
                  <div
                    className="h-7 rounded-t-lg border-b border-white/15 flex items-center justify-around px-3 shadow-xl transition-colors duration-500 relative"
                    style={{ backgroundColor: kasaRenkKodu }}
                  >
                    {Array.from({ length: 12 }).map((_, i) => (
                      <div
                        key={i}
                        style={{
                          transform: `rotate(${simLamelAciklik * 0.75}deg)`,
                          backgroundColor: kasaRenkKodu,
                        }}
                        className="w-5 h-2.5 border border-white/25 rounded-sm transition-transform duration-300 shadow"
                      />
                    ))}

                    <div
                      className={`absolute -bottom-1 left-3 right-3 h-1 rounded-full transition-all duration-500 ${
                        simLedAcik
                          ? "bg-sky-100 shadow-[0_4px_24px_rgba(125,211,252,0.95)] opacity-100"
                          : "bg-slate-700 opacity-30"
                      }`}
                    />
                  </div>

                  <div className="relative h-44 flex justify-between px-2">
                    <div
                      className="w-4 h-full transition-colors duration-500 shadow-lg"
                      style={{ backgroundColor: kasaRenkKodu }}
                    />

                    <div className="flex-1 relative overflow-hidden border-x border-white/30 bg-white/15">
                      <div
                        style={{
                          transform: `translateY(${(simGiyotinKapali - 100) * 0.65}%)`,
                        }}
                        className="absolute inset-x-0 top-0 h-2/3 bg-gradient-to-b from-sky-200/45 to-white/20 border-b-2 border-white/70 backdrop-blur-[1px] transition-transform duration-500 flex items-end justify-center pb-1"
                      >
                        <span className="text-[9px] text-slate-900 font-bold tracking-widest uppercase bg-white/60 px-2 py-0.5 rounded">
                          Motorlu Giyotin Cam
                        </span>
                      </div>

                      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-sky-200/30 border-t-2 border-white/60 flex items-center justify-center">
                        <span className="text-[9px] text-slate-900 font-bold tracking-widest uppercase bg-white/60 px-2 py-0.5 rounded">
                          Sabit Alt Cam Küpeşte
                        </span>
                      </div>
                    </div>

                    <div
                      className="w-4 h-full transition-colors duration-500 shadow-lg"
                      style={{ backgroundColor: kasaRenkKodu }}
                    />
                  </div>

                  <div className="h-4 rounded-b-lg bg-gradient-to-r from-slate-700 via-slate-600 to-slate-700 border-t border-white/20 shadow-xl" />
                </div>

                <p
                  className={`relative z-20 text-center text-[11px] font-semibold ${
                    simGeceModu ? "text-slate-300" : "text-slate-800"
                  }`}
                >
                  {simYagmurModu && simLamelAciklik > 15
                    ? "⚠️ Yağmur yağıyor! Tavan lamellerini %0 konumuna getirip kapatabilirsiniz."
                    : "Sağdaki akıllı kumandadan tüm fonksiyonları test edebilirsiniz."}
                </p>
              </div>

              <div className="lg:col-span-5 space-y-5 bg-slate-50 border border-slate-200 rounded-2xl p-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-sky-600">
                      Akıllı Kumanda Paneli
                    </span>
                    <h3 className="text-lg font-bold text-slate-900">Sistem Kontrolleri</h3>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSimGeceModu(!simGeceModu)}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-[11px] font-semibold cursor-pointer"
                    >
                      {simGeceModu ? "☀️ Gündüz" : "🌙 Gece"}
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
                          ? "bg-sky-600 text-white border-sky-600"
                          : "bg-white hover:bg-slate-100 border-slate-300 text-slate-800"
                      }`}
                    >
                      🌧️ Yağmur
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-slate-700">Tavan Lamel Açısı</span>
                    <span className="text-sky-600 font-bold">%{simLamelAciklik}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={simLamelAciklik}
                    onChange={(e) => setSimLamelAciklik(Number(e.target.value))}
                    className="w-full accent-sky-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-slate-700">Giyotin Cam Kapanma</span>
                    <span className="text-sky-600 font-bold">%{simGiyotinKapali}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={simGiyotinKapali}
                    onChange={(e) => setSimGiyotinKapali(Number(e.target.value))}
                    className="w-full accent-sky-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setSimLedAcik(!simLedAcik)}
                    className={`py-3 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      simLedAcik
                        ? "bg-sky-600 text-white border-sky-600 shadow-md shadow-sky-500/20"
                        : "bg-white text-slate-700 border-slate-300"
                    }`}
                  >
                    💡 LED Işık: {simLedAcik ? "Açık" : "Kapalı"}
                  </button>

                  <div className="bg-white border border-slate-300 rounded-xl p-2 flex items-center justify-around">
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
                          setSimKasaRengi(r.id as "antrasit" | "siyah" | "titanyum" | "ahsap")
                        }
                        title={r.title}
                        style={{ backgroundColor: r.color }}
                        className={`w-6 h-6 rounded-full border-2 transition cursor-pointer ${
                          simKasaRengi === r.id ? "border-sky-500 scale-110 ring-2 ring-sky-200" : "border-slate-300"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => formaGit("Bioklimatik Pergola & Giyotin Cam")}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3.5 rounded-xl text-xs transition cursor-pointer"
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
        <section id="oncesi-sonrasi" className="py-24 px-6 max-w-6xl mx-auto">
          <Reveal className="text-center mb-10">
            <span className="text-emerald-600 text-xs font-bold tracking-[0.25em] uppercase">
              Mimari Dönüşüm
            </span>
            <h2 className="text-3xl md:text-5xl font-extrabold mt-2 text-slate-900">
              Uygulama Öncesi & Sonrası Farkı
            </h2>
            <p className="text-slate-600 mt-3 text-sm md:text-base">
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
                        ? "bg-sky-600 text-white shadow-md shadow-sky-500/20"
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
            <div className="relative aspect-[16/9] max-h-[520px] w-full rounded-3xl overflow-hidden border border-slate-200 shadow-2xl select-none">
              <img
                src={seciliKarsilastirmaProje.gorsel}
                alt={`${seciliKarsilastirmaProje.baslik} Sonrası`}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <span className="absolute top-4 right-4 z-10 bg-emerald-600 text-white font-black text-[11px] sm:text-xs px-3.5 py-1.5 rounded-full shadow-lg">
                UYGULAMA SONRASI • {seciliKarsilastirmaProje.kategori}
              </span>

              <div
                style={{ clipPath: `inset(0 ${100 - karsilastirmaOran}% 0 0)` }}
                className="absolute inset-0"
              >
                <img
                  src={seciliKarsilastirmaProje.gorsel}
                  alt={`${seciliKarsilastirmaProje.baslik} Öncesi`}
                  className="w-full h-full object-cover grayscale contrast-125 brightness-75"
                />
                <div
                  className="absolute inset-0 opacity-30"
                  style={{
                    backgroundImage:
                      "linear-gradient(to right, #0284c7 1px, transparent 1px), linear-gradient(to bottom, #0284c7 1px, transparent 1px)",
                    backgroundSize: "36px 36px",
                  }}
                />
                <span className="absolute top-4 left-4 z-10 bg-white/95 border border-slate-200 text-slate-900 font-bold text-[11px] sm:text-xs px-3.5 py-1.5 rounded-full shadow">
                  HAM ALAN & ÖLÇÜLENDİRME (ÖNCESİ)
                </span>
              </div>

              <div
                style={{ left: `${karsilastirmaOran}%` }}
                className="absolute top-0 bottom-0 w-0.5 bg-sky-500 shadow-[0_0_20px_rgba(14,165,233,0.95)] pointer-events-none z-20"
              >
                <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-sky-600 text-white font-black text-xs flex items-center justify-center shadow-2xl border-2 border-white">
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
      <section id="sihirbaz" className="py-24 px-6 bg-slate-100/80 border-y border-slate-200">
        <div className="max-w-5xl mx-auto">
          <Reveal className="text-center mb-12">
            <span className="text-sky-600 text-xs font-bold tracking-[0.25em] uppercase">
              Akıllı Planlayıcı
            </span>
            <h2 className="text-3xl md:text-5xl font-extrabold mt-2 text-slate-900">
              Projenizi 30 Saniyede Tasarlayın
            </h2>
            <p className="text-slate-600 mt-3 text-sm md:text-base">
              İhtiyacınız olan sistemi ve yaklaşık alanı seçin, size özel teknik keşif paketini tek tıkla oluşturalım.
            </p>
          </Reveal>

          <Reveal>
            <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-10 shadow-xl shadow-slate-200/70 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-7">
                <div>
                  <label className="block text-xs font-bold text-sky-600 uppercase tracking-wider mb-3">
                    1. Uygulama Yapılacak Sistem
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {["Pergola", "Kış Bahçesi", "Cam Balkon"].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setSihirbazSistem(sec)}
                        className={`py-3.5 px-3 rounded-xl text-xs md:text-sm font-bold border transition-all cursor-pointer ${
                          sihirbazSistem === sec
                            ? "bg-sky-600 text-white border-sky-600 shadow-md shadow-sky-500/20"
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
                    <label className="text-xs font-bold text-sky-600 uppercase tracking-wider">
                      2. Tahmini Alan Genişliği
                    </label>
                    <span className="text-lg font-black text-slate-900 bg-slate-100 border border-slate-200 px-3.5 py-1 rounded-lg">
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
                    className="w-full accent-sky-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
                  />
                  <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                    <span>8 m² (Balkon)</span>
                    <span>45 m² (Teras / Bahçe)</span>
                    <span>120 m² (Ticari Mekan)</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-sky-600 uppercase tracking-wider mb-3">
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
                          className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition cursor-pointer ${
                            secili
                              ? "bg-sky-50 border-sky-500 text-sky-700"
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

              <div className="lg:col-span-5 bg-gradient-to-br from-sky-50 to-white border border-sky-200 rounded-2xl p-6 flex flex-col justify-between space-y-6">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-sky-600">
                    Seçilen Proje Özeti
                  </span>
                  <h3 className="text-2xl font-black text-slate-900 mt-1">{sihirbazSistem}</h3>

                  <div className="mt-5 space-y-3 text-xs border-t border-slate-200 pt-4">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Uygulama Alanı:</span>
                      <span className="font-bold text-slate-900">Yaklaşık {sihirbazMetrekare} m²</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Tahmini Teslimat:</span>
                      <span className="font-bold text-emerald-600">
                        {sihirbazMetrekare > 50 ? "10 - 15 İş Günü" : "7 - 10 İş Günü"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Yerinde Keşif & Ölçü:</span>
                      <span className="font-bold text-sky-600">Ücretsiz</span>
                    </div>
                    <div className="pt-2">
                      <span className="text-slate-500 block mb-1.5">Seçili Donanımlar:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {sihirbazEkstralar.length > 0 ? (
                          sihirbazEkstralar.map((e) => (
                            <span
                              key={e}
                              className="bg-white border border-slate-200 px-2.5 py-1 rounded text-[11px] text-slate-700 font-medium"
                            >
                              {e}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-400">Standart Paket</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={sihirbaziFormaAktar}
                  className="w-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold py-4 rounded-xl text-sm transition shadow-lg shadow-sky-500/20 cursor-pointer"
                >
                  Bu Özelliklerle Net Fiyat Al →
                </button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 9. KURUMSAL */}
      <section id="kurumsal" className="py-24 px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <Reveal direction="left">
            <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-sky-50 via-white to-slate-100 p-8 sm:p-10 shadow-xl shadow-slate-200/60 space-y-6">
              <div className="inline-flex items-center gap-2 bg-sky-100 border border-sky-200 text-sky-700 text-xs font-bold px-3.5 py-1.5 rounded-full">
                <span>PRATİK YAPI MÜHENDİSLİK</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900">
                Kendi Atölyemizden Tüm İstanbul’a Anahtar Teslim Üretim
              </h3>
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                  <p className="text-2xl font-black text-sky-600">6063-T6</p>
                  <p className="text-xs text-slate-500 mt-1">Kalın Etli Alüminyum</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                  <p className="text-2xl font-black text-emerald-600">7-14 Gün</p>
                  <p className="text-xs text-slate-500 mt-1">Ortalama Teslim Süresi</p>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal direction="right" delay={120}>
            <span className="text-sky-600 text-xs font-bold tracking-[0.25em] uppercase">
              Kurumsal
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-2 mb-6 text-slate-900">
              Kalite Tesadüf Değil, 15 Yıllık Tecrübenin Sonucudur
            </h2>
            <p className="text-slate-700 leading-relaxed mb-4 text-sm md:text-base">
              Pratik Yapı olarak, 15 yılı aşkın süredir İstanbul başta olmak üzere konut, villa, kafe ve restoran projelerine modern pergola, kış bahçesi ve cam balkon sistemleri üretiyoruz.
            </p>
            <p className="text-slate-600 leading-relaxed mb-8 text-sm md:text-base">
              Amacımız sadece bir alan kapatmak değil; yapınızın mimarisine değer katan, uzun yıllar sorunsuz çalışan estetik yaşam alanları oluşturmaktır.
            </p>
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200 text-xs md:text-sm">
              <div className="flex items-center gap-2 text-slate-800 font-semibold">
                <span className="text-emerald-600">✓</span> Kendi Atölyemizde Üretim
              </div>
              <div className="flex items-center gap-2 text-slate-800 font-semibold">
                <span className="text-emerald-600">✓</span> Zamanında Teslimat Sözü
              </div>
              <div className="flex items-center gap-2 text-slate-800 font-semibold">
                <span className="text-emerald-600">✓</span> Sertifikalı Motor & Aksam
              </div>
              <div className="flex items-center gap-2 text-slate-800 font-semibold">
                <span className="text-emerald-600">✓</span> Satış Sonrası Teknik Servis
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 10. SIKÇA SORULAN SORULAR */}
      <section id="sss" className="py-24 px-6 bg-slate-100/80 border-t border-slate-200">
        <div className="max-w-4xl mx-auto">
          <Reveal className="text-center mb-12">
            <span className="text-sky-600 text-xs font-bold tracking-[0.25em] uppercase">
              Merak Edilenler
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-2 text-slate-900">
              Sıkça Sorulan Sorular
            </h2>
          </Reveal>

          <div className="space-y-3">
            {SSS_LISTESI.map((item, idx) => {
              const acik = acikSssIndex === idx;
              return (
                <div
                  key={item.soru}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden transition-colors hover:border-sky-300 shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => setAcikSssIndex(acik ? null : idx)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="font-bold text-sm md:text-base text-slate-900">
                      {item.soru}
                    </span>
                    <span
                      className={`text-sky-600 font-bold text-lg transition-transform duration-300 ${
                        acik ? "rotate-45" : "rotate-0"
                      }`}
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
                      <p className="px-5 pb-5 text-xs md:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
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
      <section id="iletisim" className="py-24 px-6 bg-slate-50 border-t border-slate-200">
        <div className="max-w-5xl mx-auto">
          <Reveal className="text-center mb-14">
            <span className="text-sky-600 text-xs font-bold tracking-[0.25em] uppercase">
              Bize Ulaşın
            </span>
            <h2 className="text-3xl md:text-5xl font-extrabold mt-2 text-slate-900">
              Ücretsiz Keşif & Fiyat Teklifi
            </h2>
          </Reveal>

          <Reveal>
            <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xl shadow-slate-200/70 grid grid-cols-1 md:grid-cols-2">
              <div className="p-8 md:p-12 bg-gradient-to-br from-slate-50 via-white to-sky-50/60 flex flex-col justify-between border-b md:border-b-0 md:border-r border-slate-200">
                <div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-2">Doğrudan İletişim</h3>
                  <p className="text-slate-600 text-sm mb-8">
                    Projeniz için ölçü ve net fiyat bilgisi almak üzere bizi arayabilir veya WhatsApp üzerinden alanınızın fotoğrafını gönderebilirsiniz.
                  </p>

                  <div className="space-y-4">
                    <a
                      href="tel:+905348752122"
                      className="flex items-center gap-3.5 text-base md:text-lg font-bold text-slate-900 hover:text-sky-600 transition"
                    >
                      <span className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 text-sm">
                        📞
                      </span>
                      +90 534 875 21 22
                    </a>
                    <a
                      href="tel:+905330874097"
                      className="flex items-center gap-3.5 text-base md:text-lg font-bold text-slate-900 hover:text-sky-600 transition"
                    >
                      <span className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 text-sm">
                        📞
                      </span>
                      +90 533 087 40 97
                    </a>
                    <a
                      href="mailto:info@pratikyapi.com"
                      className="flex items-center gap-3.5 text-sm font-medium text-slate-700 hover:text-sky-600 transition"
                    >
                      <span className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-sm">
                        ✉️
                      </span>
                      info@pratikyapi.com
                    </a>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap gap-3">
                  <a
                    href="https://instagram.com/prtyapi"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-slate-900 hover:bg-sky-600 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition"
                  >
                    Instagram’da Takip Et (@prtyapi)
                  </a>
                </div>
              </div>

              <div className="p-8 md:p-12 flex flex-col justify-center">
                {randevuAlindi ? (
                  <div className="text-center bg-emerald-50 border border-emerald-200 p-8 rounded-2xl">
                    <div className="text-emerald-600 text-5xl mb-3">✓</div>
                    <h3 className="text-2xl font-bold text-slate-900 mb-2">Talebiniz Alındı!</h3>
                    <p className="text-slate-600 text-sm">
                      Sayın <strong>{adSoyad}</strong>, keşif talebiniz ekibimize ulaştı. En kısa sürede sizi arayacağız.
                    </p>
                    <button
                      onClick={() => {
                        setRandevuAlindi(false);
                        setAdSoyad("");
                        setTelefon("");
                      }}
                      className="mt-6 text-xs text-sky-600 underline hover:text-sky-500 cursor-pointer"
                    >
                      Yeni bir talep oluştur
                    </button>
                  </div>
                ) : (
                  <form className="flex flex-col gap-4">
                    {hataMesaji && (
                      <div className="bg-red-50 text-red-600 p-3 rounded-xl border border-red-200 text-xs font-semibold">
                        {hataMesaji}
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                        Ad Soyad
                      </label>
                      <input
                        type="text"
                        value={adSoyad}
                        onChange={(e) => setAdSoyad(e.target.value)}
                        placeholder="Adınız Soyadınız"
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:border-sky-500 focus:bg-white outline-none transition"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                        Telefon Numaranız
                      </label>
                      <input
                        type="tel"
                        value={telefon}
                        onChange={(e) => setTelefon(e.target.value)}
                        placeholder="05XX XXX XX XX"
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:border-sky-500 focus:bg-white outline-none transition"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                        İlgilendiğiniz Sistem / Detay
                      </label>
                      <input
                        type="text"
                        value={hizmet}
                        onChange={(e) => setHizmet(e.target.value)}
                        placeholder="Örn: Pergola, Kış Bahçesi veya Cam Balkon"
                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:border-sky-500 focus:bg-white outline-none transition"
                      />
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {["Pergola", "Kış Bahçesi", "Cam Balkon"].map((h) => (
                          <button
                            key={h}
                            type="button"
                            onClick={() => setHizmet(h)}
                            className="text-[11px] bg-slate-100 hover:bg-slate-200 border border-slate-200 px-2.5 py-1 rounded-lg text-slate-700 font-medium cursor-pointer"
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
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-3xl max-w-2xl w-full p-6 md:p-8 shadow-2xl space-y-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-sky-600 uppercase tracking-widest">
                  {seciliSistemModal.altBaslik}
                </span>
                <h3 className="text-2xl font-black text-slate-900 mt-1">
                  {seciliSistemModal.baslik}
                </h3>
              </div>
              <button
                onClick={() => setSeciliSistemModal(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 w-9 h-9 rounded-full flex items-center justify-center text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              {seciliSistemModal.aciklama}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {seciliSistemModal.teknikDetaylar.map((td) => (
                <div
                  key={td.etiket}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-3.5"
                >
                  <p className="text-[11px] text-slate-500">{td.etiket}</p>
                  <p className="text-xs font-bold text-slate-900 mt-1">{td.deger}</p>
                </div>
              ))}
            </div>

            <div>
              <p className="text-xs font-bold text-sky-600 uppercase tracking-wider mb-2.5">
                Profil & Cam Renk Kartelası
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {seciliSistemModal.renkSecenekleri.map((renk) => (
                  <div
                    key={renk.ad}
                    className="flex items-center gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-2.5"
                  >
                    <span
                      className="w-5 h-5 rounded-full border border-slate-300 shrink-0"
                      style={{ backgroundColor: renk.hex }}
                    />
                    <span className="text-xs text-slate-800 font-medium">{renk.ad}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={() => formaGit(seciliSistemModal.kategoriAdi)}
                className="flex-1 bg-sky-600 hover:bg-sky-500 text-white font-bold py-3.5 rounded-xl text-sm transition cursor-pointer"
              >
                Bu Sistem İçin Ücretsiz Keşif Al
              </button>
              <button
                onClick={() => setSeciliSistemModal(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold px-6 py-3.5 rounded-xl text-sm transition cursor-pointer"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="py-10 px-6 text-center text-xs text-slate-500 border-t border-slate-200 bg-white">
        © 2026 Pratik Yapı — Pergola, Kış Bahçesi & Cam Balkon Sistemleri. Tüm hakları saklıdır.
      </footer>

      {/* SABİT WHATSAPP BUTONU */}
      <a
        href="https://wa.me/905330874097"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 bg-emerald-500 hover:bg-emerald-400 text-white font-bold px-5 py-3.5 rounded-full shadow-2xl hover:scale-105 transition-all duration-300 z-40 flex items-center gap-2 text-sm"
        title="WhatsApp İletişim"
      >
        <span className="text-xl">💬</span>
        <span>WhatsApp</span>
      </a>
    </div>
  );
}