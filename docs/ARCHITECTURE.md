# ScoutFit — Mimari Özet

- **Proje yolu:** `C:\dev\bitirme_projesi_scoutfit`
- **Repo:** `https://github.com/AdilMammadov29/ScoutFit.git` (ana dal: `main`)
- **Stack:** React + TypeScript + Vite + Tailwind CSS + Supabase + Groq API + Capacitor (Android)
- **Dağıtım:**
  - Web & iOS (PWA): Vercel (otomatik deploy `main` dalından)
  - Android: Capacitor APK (`com.scoutfit.app`, `webDir: dist`)

## Önemli Bileşenler (`src/components/`)
- `shell.tsx` — Uygulama iskeleti, navigasyon ve alt menü
- `today.tsx` — Ana gün ekranı (Bento grid, SVG halkalar)
- `meals.tsx` — Öğün ve kalori takibi
- `train.tsx` — Antrenman ekranı
- `coach.tsx` — AI koç ekranı
- `profile.tsx` — Profil ekranı
- `hydrationCard.tsx` — Su takibi kartı
- `intelligenceInsightsCard.tsx` — Analiz/içgörü kartı
- `weeklyReportCard.tsx` — Haftalık rapor kartı

## Sık Kullanılan Komutlar
- Geliştirme: `npm run dev`
- Web build: `npm run build`
- Android sync + APK:
  `npm run build; npx cap sync android; cd android; .\gradlew assembleDebug; cd ..`
- APK çıktı yolu: `android\app\build\outputs\apk\debug\app-debug.apk`
