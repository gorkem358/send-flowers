# 💐 Çiçek Gönder (Send Flowers)

Sevdiklerine mesajınla birlikte **gözlerinin önünde en alttan başlayarak dallanıp budaklanarak büyüyen** dijital bir çiçek buketi göndermeni sağlayan, tamamen istemci taraflı (sunucusuz) web uygulaması.

🔗 **Canlı Demo:** [send-flowers.netlify.app](https://send-flowers.netlify.app/)

---

## 📸 Ekran Görüntüleri

<table>
  <tr>
    <td align="center" width="58%">
      <img src="assets/create.png" alt="Buket oluşturma ekranı" />
      <br />
      <sub><b>Buket oluşturma, yazı tipi ve mesaj seçimi</b></sub>
    </td>
    <td align="center" width="42%">
      <img src="assets/gift.png" alt="Alıcının gördüğü büyüyen buket ekranı" />
      <br />
      <sub><b>Alıcının linkte gördüğü büyüyen buket ve paylaşım</b></sub>
    </td>
  </tr>
</table>

---

## ✨ Özellikler

- **🌱 Canlı Büyüme Animasyonu:** Link açıldığında önce mesaj kelime kelime belirir, ardından buket en alttaki saplardan başlayıp dallanarak büyür, yapraklar açar, çiçekler tek tek çiçeklenir ve son olarak ambalajla kurdele yerleşir.
- **🌸 8 Hazır Buket & 10 Çiçek Türü:** Aşk Bahçesi, Gün Işığı, Bahar Şenliği, Lavanta Rüyası, Gökkuşağı, Zarif Beyaz, Pastel Masal ve Kır Çiçekleri (gül, şakayık, lale, papatya, kozmos, ayçiçeği, lilyum, gelincik, lavanta, cipsofila).
- **🌿 Dolgunluk & Düzen Seçimi:** *Zarif*, *Normal*, *Dolgun* ve *Çok Dolgun* seçenekleriyle buketin yoğunluğunu ayarlayabilir, *"Farklı bir düzen dene"* ile yerleşimi yeniden karıştırabilirsin.
- **✍️ Hazır veya Özel Mesaj + 4 Yazı Tipi:** 7 hazır şablon ya da kendi mesajın; *El Yazısı*, *Zarif*, *Samimi* ve *Modern* yazı tipi önizlemeleriyle.
- **🎵 Arka Plan Müziği (Web Audio API):** Harici ses dosyası gerektirmeden tarayıcıda üretilen yankılı 5 farklı melodi (*Romantik Piyano*, *Müzik Kutusu*, *Rüya Arpi*, *Gün Batımı*, *Bahar Valsi*). Zarf açılış ekranıyla tek dokunuşta başlar.
- **🔗 Sunucusuz Kısa Linkler:** Veritabanı veya backend yoktur. Tüm buket ve mesaj verisi kompakt formatta URL hash'i içinde taşınır; gönderenin önizlemede gördüğü buket, alıcının gördüğüyle birebir aynıdır.
- **📲 Sosyal Medya & Hikaye Paylaşımı:** Alıcı, aldığı buketi 1080×1920 hikaye görseli olarak indirebilir/paylaşabilir veya WhatsApp, X, Facebook ve Telegram üzerinden tek tıkla paylaşabilir.

---

## 🚀 Yerelde Çalıştırma

Herhangi bir derleme (build) adımı veya bağımlılık yoktur. Statik bir sunucuyla doğrudan çalıştırabilirsin:

```bash
git clone <repo-url>
cd sendflowers
python3 -m http.server 8765
```

Ardından tarayıcıda `http://localhost:8765` adresini aç.

---

## 📁 Proje Yapısı

```text
sendflowers/
├── index.html        # Buket oluşturma ve link üretme sayfası
├── gift.html         # Alıcının açtığı animasyonlu buket sayfası
├── css/
│   └── style.css     # Tüm sayfa ve animasyon stilleri
├── js/
│   ├── bouquet.js    # Prosedürel SVG buket çizim motoru ve kısa link kodlayıcı
│   ├── music.js      # Web Audio API arka plan müzik sentezleyici
│   ├── app.js        # Oluşturma sayfası etkileşimleri
│   └── gift.js       # Hediye sayfası animasyon, müzik ve paylaşım akışı
├── assets/           # README ekran görüntüleri
├── og-home.png       # Ana sayfa Open Graph kapak görseli (1200×630)
├── og-gift.png       # Hediye sayfası Open Graph kapak görseli (1200×630)
└── favicon.svg       # Site ikonu
```

---

## 🛠️ Teknolojiler

- **HTML5 / CSS3 / Vanilla JavaScript** (sıfır harici kütüphane)
- **Prosedürel SVG** (deterministik seed ile her seferinde aynı buket)
- **Web Audio API** (harici dosya gerektirmeyen arka plan müzikleri)
- **HTML5 Canvas** (1080×1920 hikaye görseli üretimi)

---

## 📄 Lisans

MIT
