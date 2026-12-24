# cPanel PostgreSQL 10.23 Kurulumu (`podsypro_v03` / `podsypro_v03serkan`)

## 1. Şemayı Güncelle
`cpanel/postgres_schema_upgrade.sql` dosyasını cPanel → phpPgAdmin veya `psql` ile çalıştırın:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f cpanel/postgres_schema_upgrade.sql
```

Bu script mevcut verilerinizi silmez; `transactions.variations` içindeki çift-kodlanmış JSON verilerini onarır, IDR gibi yüksek tutarlar için `numeric(10,2)` alanlarını `numeric(14,2)` yapar, eksik Etsy API v3 sütunlarını ekler ve eksik arşiv/snapshot/`user_designs` tablolarını oluşturur.

## 2. Config Dosyasını `public_html` Dışına Koy
`/home/CPANEL_USER/podsy_config.php` dosyasını oluşturun (gerçek parolanızı burada saklayın, repoya yazmayın):

```php
<?php
return [
    'DB_HOST'       => 'localhost',
    'DB_PORT'       => 5432,
    'DB_NAME'       => 'podsypro_v03',
    'DB_USER'       => 'DB_USER',
    'DB_PASS'       => 'DB_PASS',
    'DB_SCHEMA'     => 'podsypro_v03serkan',
    'INGEST_SECRET' => 'VERCEL_ILE_AYNI_UZUN_RASTGELE_ANAHTAR',
];
```

> Not: Parolada `*`, `(`, `-` gibi özel karakterler bulunduğunda `DATABASE_URL` ayrıştırmasında sorun çıkmaması için yukarıdaki ayrı anahtarları (`DB_HOST`, `DB_USER`, `DB_PASS` vb.) kullanmanız önerilir. `DATABASE_URL` kullanacaksanız parolayı URL-encode edin.

## 3. PHP Ingest Endpointini Yükle
`cpanel/etsy_ingest.php` dosyasını `public_html/api/etsy_ingest.php` konumuna yükleyin (`pdo_pgsql` eklentisi aktif olmalıdır).

## 4. Vercel Ortam Değişkenleri
- `CPANEL_INGEST_URL=https://yourdomain.com/api/etsy_ingest.php`
- `CPANEL_INGEST_SECRET=<podsy_config.php ile aynı uzun rastgele anahtar>`

> Not: `cpanel/schema.sql` yalnızca eski MySQL kurulumları için tutulmuştur. Aktif PostgreSQL veritabanınız için **`cpanel/postgres_schema_upgrade.sql`** dosyasını kullanın.
