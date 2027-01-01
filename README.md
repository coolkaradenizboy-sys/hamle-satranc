# Hamle Satranç

Ücretsiz, Türkçe satranç maç analizi: https://coolkaradenizboy-sys.github.io/hamle-satranc/

- `index.html`, `uygulama.js`, `motor.js`, `tasarim.js`, `acilis.js`: analiz uygulaması
- `oku.js`, `oku.bin`: ekran görüntüsünden hamle okuma
- `hesap.js`, `ayar.js`: kayıt, giriş ve sunucu bağlantısı. `ayar.js` içindeki anahtar herkese açık olmak üzere tasarlanmıştır, gizli değildir.
- `sunucu/`: Supabase tabloları (`kurulum.sql`, sonra `002-sure-puan.sql`), kayıt işlevi (`hesap.js`), eski online maçlardan kalan puan işlevi (`puan.js`, `motor.mjs`)

Kullanılan açık kaynaklar:

- `sf/`: [Stockfish.js](https://github.com/nmrugg/stockfish.js), GPL-3 (`sf/LICENSE.txt`)
- `tasarim.js` içindeki "Ahşap" takımın çizgileri: Merida, Armando Hernandez Marroquin, GPL-2 ya da sonrası, [Lichess](https://github.com/lichess-org/lila) üzerinden. Renk, gölge, damar ve piyon burada çizildi.
- `acilis.js`: [chess-openings](https://github.com/lichess-org/chess-openings), CC0. Türkçe adlar burada yazıldı.
