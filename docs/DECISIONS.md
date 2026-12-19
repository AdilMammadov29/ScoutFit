# ScoutFit — Teknik Kararlar

- **UI Dili:** Bento grid düzeni, SVG ilerleme halkaları, Fraunces + Inter fontları, sistem temasına göre otomatik Dark/Light mod.
- **Mobil Stratejisi:**
  - **Android:** Capacitor ile yerel APK (`com.scoutfit.app`).
  - **iOS:** Windows ortamında Xcode olmadığı için Vercel üzerinden PWA ("Ana Ekrana Ekle", tam ekran `standalone`).
- **Klasör ve Git Kuralları:**
  - Klasör isminde boşluk ve Türkçe karakter kullanılmaz (`bitirme_projesi_scoutfit`).
  - `*.code-workspace`, `android/.idea/`, `android/build/` ve `android/.gradle/` repoya eklenmez.
  - Büyük UI veya özellik işleri ayrı dalda yapılıp `main` ile birleştirilir.
