# ScoutFit

Kişisel antrenman, beslenme, toparlanma ve günlük alışkanlık takibi için geliştirilmiş **Web (PWA) + Android** mobil uygulaması.

## Öne Çıkan Özellikler

### Bugün Ekranı & Günlük Takip
- **Toparlanma & Kalori Halkaları:** Uyku süresine göre dinamik toparlanma skoru ve günlük kalori hedefi/alınan/yakılan özeti (mobilde yan yana kompakt görünüm).
- **Adım Takibi:** Android APK'da arka planda çalışan yerel **Foreground Service** (TYPE_STEP_COUNTER) ile uygulama kapalıyken bile adım sayma; Web/iOS (PWA) için hızlı manuel adım ekleme (+500 / +1000) ve kiloya göre dinamik kalori/km hesabı.
- **Kafein Sayacı:** Günlük kafein (mg) takibi, +1 Kahve / -1, 17:00 sonrası uyku uyarısı ve günlük 400 mg sınırı bildirimi.
- **Günlük Uyum & 30 Günlük Seri Takvimi:** Temiz / Dengeli / Kaçamak işaretleme, kaçamak sonrası telafi planı ve tıklanabilir 30 günlük renkli seri takvimi.
- **Su Takibi & Akıllı Özetler:** Favori kaplarla hızlı su ekleme, metabolik uyum, telafi analizi ve haftalık özet raporları.

### Antrenman & Performans
- **Akıllı Dinlenme Sayacı:** Önceki antrenman performansını hatırlatma, özel süre ayarı ve süre bittiğinde ses, titreşim veya arka plan bildirimi (AlarmManager + AudioContext).
- **Kişisel Rekorlar (PR):** Epley formülü ile tahmini **1RM** hesaplama, canlı set girişinde **Yeni Rekor** etiketi ve Profil ekranında PR listesi.
- **Programlar & Şablonlar:** Hazır antrenman programları, set/tekrar/ağırlık kaydı, antrenman sonrası yorgunluk/RPE değerlendirmesi.

### Kullanıcı Deneyimi & Altyapı
- **Açılış Ekranı (Splash Screen)** ve koyu/açık tema desteği.
- **Geri Al Çubuğu (Undo):** Silme ve hızlı ekleme işlemlerinde altta 4 saniyelik tek dokunuşla geri alma çubuğu.
- **Çevrimdışı Kuyruk & Dışa Aktarma:** Bağlantı yokken kayıtları kuyruğa alma ve tüm verileri JSON olarak indirebilme.
- **Ayarlar:** Arka planda adım takibi, bildirim izni ve uyarı sesi/titreşim kontrolü.

## Teknolojiler & Mimari

| Katman | Teknoloji |
| :--- | :--- |
| **Arayüz** | React, TypeScript, Vite, Tailwind CSS, Lucide Icons |
| **Durum Yönetimi** | Zustand (yerel kalıcılık + çevrimdışı senkronizasyon) |
| **Mobil (Android)** | Capacitor, Java (ScoutStepPlugin, StepCounterService, AlertReceiver, BootReceiver) |
| **Mobil (iOS / Web)** | Progressive Web App (PWA) - Safari Ana Ekrana Ekle tam ekran desteği |
| **Backend & AI** | Supabase, Groq API, Spoonacular API |
| **Dağıtım** | Vercel (Web/PWA) + Android Debug/Release APK |

## Kurulum & Çalıştırma

### 1. Geliştirme Ortamı (Web)
```bash
npm install
npm run dev
```

### 2. Üretim Derlemesi
```bash
npm run build
```

### 3. Android APK Derleme
```bash
npx cap sync android
cd android
.\gradlew assembleDebug
```

Oluşan APK konumu: android/app/build/outputs/apk/debug/app-debug.apk

> **Not:** Arka planda kesintisiz adım sayımı için Android telefonun pil ayarlarından ScoutFit için **Kısıtlanmamış** seçeneğini etkinleştirmeniz önerilir.