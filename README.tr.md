<h1>
  <img src="public/brand/rimvo-mark-128.png" width="64" height="40" alt="">
  RIMVO
</h1>

[English](README.md) · **Türkçe**

> **Ritim, ses ile buluşuyor.** İki parçayı karıştırmak, yaratıcı geçişler yapmak ve mixini WAV veya MP3 olarak kaydetmek için sade, yerel öncelikli bir tarayıcı DJ konsolu.

**[RIMVO'yu tarayıcında aç](https://ardacankyaa.github.io/rimvo/)**: kurulum ya da yerel sunucu gerekmez. Paketteki demo parçalarla başlamak için **Try a mix**'i seç ya da kendi müziğini ekle. Arayüzü **EN / TR** düğmesiyle Türkçeye çevirebilirsin.

## Genel bakış

RIMVO, donanım hissi veren bir DJ deneyimini doğrudan web'e getiren, yalnızca istemcide çalışan bir tarayıcı uygulamasıdır. Ses tamamen cihazında, Web Audio API ve özel AudioWorklet'lerle işlenir: sunucu yok, hesap yok ve hiçbir ses cihazından çıkmaz.

## Özellikler

- **İki desteli konsol:** MP3, WAV ve FLAC dosyaları için bağımsız desteler.
- **Ses motoru:** Gerçek zamanlı perde kaydırma, plak scratch'i, hot cue, beat loop ve beat jump.
- **BPM ve ton analizi:** Tarayıcıda Web Worker ile ritim ve ton tahmini; elle tap ve tempo ayarı.
- **Geçişler ve efektler:** Air, Echo, Sweep geçişleri; 3 bantlı EQ, rezonanslı filtreler, flanger, tremolo ve overdrive.
- **Stereo kayıt:** Ana çıkışın gerçek zamanlı kaydı; kayıpsız WAV veya 320 kbps MP3 olarak indirme. MP3 dönüşümü cihazında arka planda yapılır.
- **Duyarlı arayüz:** Koyu ve açık tema, klavye kısayolları, dokunmatik ekranlar için çoklu dokunma.
- **Çevrimdışı çalışır:** İlk ziyaretten sonra bağlantı olmadan da açılır.

## İlk mixin

**Try a mix** ile iki demo parçayı yükle, **Play both**'a bas, crossfader'ı kaydır ve efektleri dene. Kayıt düğmesiyle ana çıkışı kaydet, sonra durdurup WAV veya MP3 olarak indir.

| Sınır          | Değer                                                   |
| :------------- | :------------------------------------------------------ |
| Parça uzunluğu | 8 dakika                                                |
| Parça boyutu   | 128 MiB (çözülmüş hâli 192 MiB)                          |
| Kayıt          | 15 dakika veya 128 MiB, hangisi önce dolarsa            |
| Kayıtlı oturum | 256 MiB                                                 |

BPM ve ton birer tahmindir; gerekirse elle düzelt. Tarayıcı depolaması temizlenebilir, önemli kayıtlarını indir.

## Geliştirme

Node.js `24+` veya `22.13+` ve npm `10+` gerekir.

```bash
git clone https://github.com/ardacankyaa/rimvo.git
cd rimvo
npm ci
npm run dev
```

Ardından tarayıcıda **http://localhost:5173** adresini aç. Windows'ta `start.bat` da kullanabilirsin. Katkı ve kontroller için [CONTRIBUTING.md](CONTRIBUTING.md) (İngilizce).

## Gizlilik

RIMVO müziğini ve kayıtlarını cihazında işler, hiçbir yere yüklemez. İzleme veya telemetri içermez ve mikrofon erişimi istemez.

## Lisans

Projenin kendi kodu [MIT lisansı](LICENSE) ile lisanslanmıştır; telif hakkı 2026 Arda Çankaya ve RIMVO katkıda bulunanları. Demo parçalar ve görseller [CC0 1.0](public/demo-tracks/LICENSE.txt) ile kamu malıdır. Bağımlılıklar kendi lisanslarını korur; MP3 kodlayıcının LGPL-3.0 bildirimi dahil ayrıntılar [dağıtım bildirimlerinde](public/THIRD_PARTY_LICENSES.txt).
