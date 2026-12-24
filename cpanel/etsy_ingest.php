<?php
/**
 * Podsy Pro — cPanel PostgreSQL 10.23 Ingest Endpoint (PHP 8.0+ with pdo_pgsql)
 *
 * Upload to your cPanel server (e.g. public_html/api/etsy_ingest.php)
 * after running cpanel/postgres_schema_upgrade.sql against database podsypro_v03
 * (schema: podsypro_v03serkan).
 *
 * Configure credentials strictly OUTSIDE public_html in /home/USER/podsy_config.php
 * (never commit real passwords). Discrete keys are recommended when the password
 * contains special URI characters (e.g. *, -, (, )).
 *
 *   <?php
 *   return [
 *     'DB_HOST'       => 'localhost',
 *     'DB_PORT'       => 5432,
 *     'DB_NAME'       => 'podsypro_v03',
 *     'DB_USER'       => 'YOUR_DB_USER',
 *     'DB_PASS'       => 'YOUR_DB_PASSWORD',
 *     'DB_SCHEMA'     => 'podsypro_v03serkan',
 *     'INGEST_SECRET' => 'same-long-random-secret-as-vercel-CPANEL_INGEST_SECRET',
 *   ];
 *
 * DATABASE_URL is also supported if the password is properly URL-encoded.
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method Not Allowed']);
    exit;
}

// Load config from private file outside web root (supports both /sub/etsy_ingest.php and /sub/api/etsy_ingest.php)
$cfg = [];
foreach ([dirname(__DIR__, 2) . '/podsy_config.php', dirname(__DIR__) . '/podsy_config.php'] as $candidate) {
    if (is_file($candidate)) {
        $loaded = require $candidate;
        if (is_array($loaded)) {
            $cfg = $loaded;
            break;
        }
    }
}

$databaseUrl = trim((string)($cfg['DATABASE_URL'] ?? getenv('DATABASE_URL') ?: ''));
$dbHost = (string)($cfg['DB_HOST'] ?? getenv('DB_HOST') ?: 'localhost');
$dbPort = (int)($cfg['DB_PORT'] ?? getenv('DB_PORT') ?: 5432);
$dbName = (string)($cfg['DB_NAME'] ?? getenv('DB_NAME') ?: '');
$dbUser = (string)($cfg['DB_USER'] ?? getenv('DB_USER') ?: '');
$dbPass = (string)($cfg['DB_PASS'] ?? getenv('DB_PASS') ?: '');
$dbSchema = (string)($cfg['DB_SCHEMA'] ?? getenv('DB_SCHEMA') ?: 'podsypro_v03serkan');
$secret = (string)($cfg['INGEST_SECRET'] ?? getenv('CPANEL_INGEST_SECRET') ?: '');

if ($databaseUrl !== '') {
    $parsed = parse_url($databaseUrl);
    if (is_array($parsed)) {
        if (!empty($parsed['host'])) $dbHost = (string)$parsed['host'];
        if (!empty($parsed['port'])) $dbPort = (int)$parsed['port'];
        if (!empty($parsed['path'])) $dbName = ltrim((string)$parsed['path'], '/');
        if (isset($parsed['user'])) $dbUser = rawurldecode((string)$parsed['user']);
        if (isset($parsed['pass'])) $dbPass = rawurldecode((string)$parsed['pass']);
        if (!empty($parsed['query'])) {
            parse_str((string)$parsed['query'], $qParams);
            if (!empty($qParams['schema'])) $dbSchema = (string)$qParams['schema'];
        }
    }
}

// Strictly validate schema identifier before interpolating into SET search_path
if (!preg_match('/^[a-zA-Z_][a-zA-Z0-9_]{0,62}$/', $dbSchema)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Invalid database schema identifier']);
    exit;
}

if ($secret === '' || $dbName === '' || $dbUser === '') {
    http_response_code(503);
    echo json_encode(['ok' => false, 'error' => 'Ingest server not configured']);
    exit;
}

// Timing-safe Bearer secret check
$authHeader = (string)($_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
$expectedHeader = 'Bearer ' . $secret;
if (!hash_equals($expectedHeader, $authHeader)) {
    http_response_code(401);
    echo json_encode(['ok' => false, 'error' => 'Unauthorized']);
    exit;
}

// Limit request body to 8 MB
$maxBytes = 8 * 1024 * 1024;
$rawBody = file_get_contents('php://input', false, null, 0, $maxBytes + 1);
if ($rawBody === false || strlen($rawBody) > $maxBytes) {
    http_response_code(413);
    echo json_encode(['ok' => false, 'error' => 'Payload too large']);
    exit;
}

$envelope = json_decode($rawBody, true);
if (!is_array($envelope) || empty($envelope['kind']) || !array_key_exists('payload', $envelope)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Invalid JSON envelope']);
    exit;
}

try {
    $dsn = sprintf('pgsql:host=%s;port=%d;dbname=%s', $dbHost, $dbPort, $dbName);
    $pdo = new PDO(
        $dsn,
        $dbUser,
        $dbPass,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );
    $pdo->exec('SET search_path TO "' . $dbSchema . '", public');
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'PostgreSQL connection failed']);
    exit;
}

$kind = (string)$envelope['kind'];
$payload = $envelope['payload'];

function podsy_uuid_v4(): string {
    $data = random_bytes(16);
    $data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
    $data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
}

function jsonStr($val, string $fallback = '{}'): string {
    if ($val === null) return $fallback;
    $encoded = json_encode($val, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    return $encoded === false ? $fallback : $encoded;
}

function isoOrNull($val): ?string {
    if ($val === null || $val === '') return null;
    if (is_int($val) || is_float($val) || ctype_digit((string)$val)) {
        $n = (int)$val;
        return $n > 0 ? gmdate('c', $n) : null;
    }
    $ts = strtotime((string)$val);
    return $ts === false ? null : gmdate('c', $ts);
}

/**
 * Ensures a shop row exists in podsypro_v03serkan.shops and returns its UUID id.
 */
function ensureShopUuid(PDO $pdo, int $etsyShopId, ?string $shopName = null): string {
    $sel = $pdo->prepare('SELECT id FROM shops WHERE etsy_shop_id = ? LIMIT 1');
    $sel->execute([$etsyShopId]);
    $found = $sel->fetchColumn();
    if ($found) return (string)$found;

    $newId = podsy_uuid_v4();
    $ins = $pdo->prepare(
        'INSERT INTO shops (id, etsy_shop_id, shop_name, is_own_shop, etsy_connection_status)
         VALUES (?, ?, ?, FALSE, \'CONNECTED\')
         ON CONFLICT (etsy_shop_id) DO UPDATE SET updated_at = now()
         RETURNING id'
    );
    $ins->execute([$newId, $etsyShopId, substr($shopName ?: ('shop_' . $etsyShopId), 0, 160)]);
    return (string)$ins->fetchColumn();
}

/**
 * Ensures a receipt row exists and returns its UUID id.
 */
function ensureReceiptUuid(PDO $pdo, int $etsyReceiptId, string $shopUuid, int $etsyShopId): string {
    $sel = $pdo->prepare('SELECT id FROM receipts WHERE etsy_receipt_id = ? LIMIT 1');
    $sel->execute([$etsyReceiptId]);
    $found = $sel->fetchColumn();
    if ($found) return (string)$found;

    $newId = podsy_uuid_v4();
    $ins = $pdo->prepare(
        'INSERT INTO receipts (id, etsy_receipt_id, shop_id, etsy_shop_id)
         VALUES (?, ?, ?, ?)
         ON CONFLICT (etsy_receipt_id) DO UPDATE SET last_synced_at = now()
         RETURNING id'
    );
    $ins->execute([$newId, $etsyReceiptId, $shopUuid, $etsyShopId]);
    return (string)$ins->fetchColumn();
}

function boolPg($v): string {
    return !empty($v) ? 'true' : 'false';
}

try {
    switch ($kind) {
        case 'analysis':
            if (!is_array($payload)) break;
            $stmt = $pdo->prepare(
                'INSERT INTO etsy_analyses
                  (id, supabase_analysis_id, user_id, analysis_type, query_text, normalized_query,
                   total_count, results_count, source, filters_json, summary_json, shop_json,
                   results_json, raw_payload)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?::jsonb, ?::jsonb, ?::jsonb, ?::jsonb)
                 ON CONFLICT (supabase_analysis_id) DO UPDATE SET
                   total_count = EXCLUDED.total_count,
                   results_count = EXCLUDED.results_count,
                   summary_json = EXCLUDED.summary_json,
                   shop_json = EXCLUDED.shop_json,
                   results_json = EXCLUDED.results_json,
                   raw_payload = EXCLUDED.raw_payload'
            );
            $supaId = !empty($payload['id']) ? (string)$payload['id'] : null;
            $stmt->execute([
                podsy_uuid_v4(),
                $supaId,
                (string)($payload['user_id'] ?? ''),
                substr((string)($payload['analysis_type'] ?? 'keyword'), 0, 32),
                substr((string)($payload['query'] ?? ''), 0, 255),
                substr((string)($payload['normalized_query'] ?? ''), 0, 255),
                (int)($payload['total_count'] ?? 0),
                (int)($payload['results_count'] ?? 0),
                substr((string)($payload['source'] ?? 'etsy_api'), 0, 32),
                jsonStr($payload['filters'] ?? [], '{}'),
                jsonStr($payload['summary'] ?? [], '{}'),
                isset($payload['shop']) ? jsonStr($payload['shop'], 'null') : null,
                jsonStr($payload['listings'] ?? [], '[]'),
                jsonStr($payload['raw_payload'] ?? $payload, '{}'),
            ]);
            break;

        case 'shop':
            if (!is_array($payload) || empty($payload['shop_id'])) break;
            $etsyShopId = (int)$payload['shop_id'];
            $stmt = $pdo->prepare(
                'INSERT INTO shops
                  (id, etsy_shop_id, shop_name, title, url, icon_url, currency_code,
                   transaction_sold_count, listing_active_count, digital_listing_count,
                   review_count, review_average, num_favorers, city, country_iso,
                   languages, announcement, sale_message, digital_sale_message,
                   policy_welcome, policy_payment, policy_shipping, policy_refunds,
                   policy_additional, policy_privacy, is_vacation, vacation_message,
                   accepts_custom_requests, is_shop_us_based, raw_json, seen_count, last_seen_at)
                 VALUES
                  (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?::jsonb,?,?,?,?,?,?,?,?,?,?,?,?,?,?::jsonb,1,now())
                 ON CONFLICT (etsy_shop_id) DO UPDATE SET
                   shop_name = EXCLUDED.shop_name,
                   title = COALESCE(EXCLUDED.title, shops.title),
                   url = COALESCE(EXCLUDED.url, shops.url),
                   icon_url = COALESCE(EXCLUDED.icon_url, shops.icon_url),
                   transaction_sold_count = EXCLUDED.transaction_sold_count,
                   listing_active_count = EXCLUDED.listing_active_count,
                   digital_listing_count = EXCLUDED.digital_listing_count,
                   review_count = EXCLUDED.review_count,
                   review_average = EXCLUDED.review_average,
                   num_favorers = EXCLUDED.num_favorers,
                   city = COALESCE(EXCLUDED.city, shops.city),
                   country_iso = COALESCE(EXCLUDED.country_iso, shops.country_iso),
                   languages = EXCLUDED.languages,
                   announcement = COALESCE(EXCLUDED.announcement, shops.announcement),
                   sale_message = COALESCE(EXCLUDED.sale_message, shops.sale_message),
                   digital_sale_message = COALESCE(EXCLUDED.digital_sale_message, shops.digital_sale_message),
                   policy_welcome = COALESCE(EXCLUDED.policy_welcome, shops.policy_welcome),
                   policy_payment = COALESCE(EXCLUDED.policy_payment, shops.policy_payment),
                   policy_shipping = COALESCE(EXCLUDED.policy_shipping, shops.policy_shipping),
                   policy_refunds = COALESCE(EXCLUDED.policy_refunds, shops.policy_refunds),
                   policy_additional = COALESCE(EXCLUDED.policy_additional, shops.policy_additional),
                   policy_privacy = COALESCE(EXCLUDED.policy_privacy, shops.policy_privacy),
                   is_vacation = EXCLUDED.is_vacation,
                   vacation_message = COALESCE(EXCLUDED.vacation_message, shops.vacation_message),
                   accepts_custom_requests = EXCLUDED.accepts_custom_requests,
                   is_shop_us_based = EXCLUDED.is_shop_us_based,
                   raw_json = EXCLUDED.raw_json,
                   seen_count = COALESCE(shops.seen_count, 0) + 1,
                   last_seen_at = now(),
                   updated_at = now()'
            );
            $stmt->execute([
                podsy_uuid_v4(),
                $etsyShopId,
                substr((string)($payload['shop_name'] ?? ('shop_' . $etsyShopId)), 0, 160),
                $payload['title'] ?? null,
                $payload['url'] ?? null,
                $payload['icon_url'] ?? null,
                substr((string)($payload['currency_code'] ?? 'USD'), 0, 12),
                (int)($payload['transaction_sold_count'] ?? 0),
                (int)($payload['listing_active_count'] ?? 0),
                (int)($payload['digital_listing_count'] ?? 0),
                (int)($payload['review_count'] ?? 0),
                (float)($payload['review_average'] ?? 0),
                (int)($payload['num_favorers'] ?? 0),
                $payload['city'] ?? null,
                $payload['country_iso'] ?? null,
                jsonStr($payload['languages'] ?? [], '[]'),
                $payload['announcement'] ?? null,
                $payload['sale_message'] ?? null,
                $payload['digital_sale_message'] ?? null,
                $payload['policy_welcome'] ?? null,
                $payload['policy_payment'] ?? null,
                $payload['policy_shipping'] ?? null,
                $payload['policy_refunds'] ?? null,
                $payload['policy_additional'] ?? null,
                $payload['policy_privacy'] ?? null,
                boolPg($payload['is_vacation'] ?? false),
                $payload['vacation_message'] ?? null,
                boolPg($payload['accepts_custom_requests'] ?? false),
                boolPg($payload['is_shop_us_based'] ?? false),
                jsonStr($payload, '{}'),
            ]);
            break;

        case 'listing':
            if (!is_array($payload)) break;
            $items = isset($payload[0]) ? $payload : [$payload];
            $stmt = $pdo->prepare(
                'INSERT INTO listings
                  (id, etsy_listing_id, shop_id, etsy_shop_id, shop_name, title, description,
                   price_amount, price_currency, state, taxonomy_id, tags, materials, views,
                   num_favorers, quantity, listing_type, is_digital, who_made, when_made,
                   is_customizable, is_personalizable, has_variations, should_auto_renew,
                   is_supply, processing_min, processing_max, featured_rank, shop_section_id,
                   shipping_profile_id, return_policy_id, language, url, image_url,
                   images_json, videos_json, properties_json, variation_images_json,
                   translations_json, creation_timestamp, last_modified_timestamp,
                   ending_timestamp, raw_json, seen_count, last_seen_at, last_synced_at)
                 VALUES
                  (?,?,?,?,?,?,?,?,?,?,?,?::jsonb,?::jsonb,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?::jsonb,?::jsonb,?::jsonb,?::jsonb,?::jsonb,?,?,?,?::jsonb,1,now(),now())
                 ON CONFLICT (etsy_listing_id) DO UPDATE SET
                   title = EXCLUDED.title,
                   description = COALESCE(NULLIF(EXCLUDED.description, \'\'), listings.description),
                   price_amount = EXCLUDED.price_amount,
                   price_currency = EXCLUDED.price_currency,
                   state = EXCLUDED.state,
                   taxonomy_id = COALESCE(EXCLUDED.taxonomy_id, listings.taxonomy_id),
                   tags = EXCLUDED.tags,
                   materials = EXCLUDED.materials,
                   views = EXCLUDED.views,
                   num_favorers = EXCLUDED.num_favorers,
                   quantity = EXCLUDED.quantity,
                   listing_type = EXCLUDED.listing_type,
                   is_digital = EXCLUDED.is_digital,
                   url = COALESCE(EXCLUDED.url, listings.url),
                   image_url = COALESCE(EXCLUDED.image_url, listings.image_url),
                   images_json = EXCLUDED.images_json,
                   videos_json = EXCLUDED.videos_json,
                   properties_json = EXCLUDED.properties_json,
                   variation_images_json = EXCLUDED.variation_images_json,
                   translations_json = EXCLUDED.translations_json,
                   raw_json = EXCLUDED.raw_json,
                   seen_count = COALESCE(listings.seen_count, 0) + 1,
                   last_seen_at = now(),
                   last_synced_at = now(),
                   updated_at = now()'
            );
            $allowedStates = ['active','inactive','draft','expired','sold_out','edit','removed','vacation','unavailable'];
            foreach ($items as $l) {
                $lid = (int)($l['listing_id'] ?? 0);
                if ($lid <= 0) continue;
                $sid = (int)($l['shop_id'] ?? 0);
                if ($sid <= 0) continue;
                $shopUuid = ensureShopUuid($pdo, $sid, isset($l['shop_name']) ? (string)$l['shop_name'] : null);
                $state = strtolower((string)($l['state'] ?? 'active'));
                if (!in_array($state, $allowedStates, true)) $state = 'active';
                $stmt->execute([
                    podsy_uuid_v4(),
                    $lid,
                    $shopUuid,
                    $sid,
                    isset($l['shop_name']) ? substr((string)$l['shop_name'], 0, 160) : null,
                    substr((string)($l['title'] ?? ''), 0, 512),
                    $l['description'] ?? null,
                    (float)($l['price'] ?? 0),
                    substr((string)($l['currency_code'] ?? 'USD'), 0, 12),
                    $state,
                    isset($l['taxonomy_id']) ? (int)$l['taxonomy_id'] : null,
                    jsonStr($l['tags'] ?? [], '[]'),
                    jsonStr($l['materials'] ?? [], '[]'),
                    (int)($l['views'] ?? 0),
                    (int)($l['num_favorers'] ?? 0),
                    (int)($l['quantity'] ?? 0),
                    substr((string)($l['listing_type'] ?? 'physical'), 0, 32),
                    boolPg($l['is_digital'] ?? false),
                    $l['who_made'] ?? null,
                    $l['when_made'] ?? null,
                    boolPg($l['is_customizable'] ?? false),
                    boolPg($l['is_personalizable'] ?? false),
                    boolPg($l['has_variations'] ?? false),
                    boolPg($l['should_auto_renew'] ?? false),
                    boolPg($l['is_supply'] ?? false),
                    isset($l['processing_min']) ? (int)$l['processing_min'] : null,
                    isset($l['processing_max']) ? (int)$l['processing_max'] : null,
                    isset($l['featured_rank']) ? (int)$l['featured_rank'] : null,
                    isset($l['shop_section_id']) ? (int)$l['shop_section_id'] : null,
                    isset($l['shipping_profile_id']) ? (int)$l['shipping_profile_id'] : null,
                    isset($l['return_policy_id']) ? (int)$l['return_policy_id'] : null,
                    $l['language'] ?? null,
                    $l['url'] ?? null,
                    $l['image_url'] ?? null,
                    jsonStr($l['images'] ?? [], '[]'),
                    jsonStr($l['videos'] ?? [], '[]'),
                    jsonStr($l['properties'] ?? [], '[]'),
                    jsonStr($l['variation_images'] ?? [], '[]'),
                    jsonStr($l['translations'] ?? [], '[]'),
                    isoOrNull($l['creation_timestamp'] ?? null),
                    isoOrNull($l['last_modified_timestamp'] ?? null),
                    isoOrNull($l['ending_timestamp'] ?? null),
                    jsonStr($l, '{}'),
                ]);
            }
            break;

        case 'shop_snapshot':
            if (!is_array($payload) || empty($payload['etsy_connection_id']) || empty($payload['snapshot_date'])) break;
            $stmt = $pdo->prepare(
                'INSERT INTO etsy_shop_daily_snapshots
                  (id, etsy_connection_id, etsy_shop_id, user_id, snapshot_date, currency_code,
                   transaction_sold_count, listing_active_count, digital_listing_count,
                   inactive_listing_count, draft_listing_count, sold_out_listing_count,
                   expired_listing_count, num_favorers, review_count, review_average,
                   receipts_count_window, gross_revenue_usd, shipping_revenue_usd,
                   discount_total_usd, tax_total_usd, ledger_entry_count, ledger_net_amount,
                   ledger_fees_amount, delta_sales, delta_reviews, delta_favorers,
                   delta_active_listings, delta_revenue_usd, sections_json, policies_json,
                   shipping_profiles_json, return_policies_json, production_partners_json,
                   readiness_profiles_json, holiday_prefs_json, ledger_summary_json,
                   reviews_summary_json, endpoint_status_json, raw_shop_json,
                   raw_shipping_profiles_json, raw_return_policies_json,
                   raw_production_partners_json, raw_readiness_profiles_json, payload_json)
                 VALUES
                  (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?::jsonb,?::jsonb,?::jsonb,?::jsonb,?::jsonb,?::jsonb,?::jsonb,?::jsonb,?::jsonb,?::jsonb,?::jsonb,?::jsonb,?::jsonb,?::jsonb,?::jsonb,?::jsonb)
                 ON CONFLICT (etsy_connection_id, snapshot_date) DO UPDATE SET
                   transaction_sold_count = EXCLUDED.transaction_sold_count,
                   listing_active_count = EXCLUDED.listing_active_count,
                   digital_listing_count = EXCLUDED.digital_listing_count,
                   inactive_listing_count = EXCLUDED.inactive_listing_count,
                   draft_listing_count = EXCLUDED.draft_listing_count,
                   sold_out_listing_count = EXCLUDED.sold_out_listing_count,
                   expired_listing_count = EXCLUDED.expired_listing_count,
                   num_favorers = EXCLUDED.num_favorers,
                   review_count = EXCLUDED.review_count,
                   review_average = EXCLUDED.review_average,
                   receipts_count_window = EXCLUDED.receipts_count_window,
                   gross_revenue_usd = EXCLUDED.gross_revenue_usd,
                   shipping_revenue_usd = EXCLUDED.shipping_revenue_usd,
                   discount_total_usd = EXCLUDED.discount_total_usd,
                   tax_total_usd = EXCLUDED.tax_total_usd,
                   ledger_entry_count = EXCLUDED.ledger_entry_count,
                   ledger_net_amount = EXCLUDED.ledger_net_amount,
                   ledger_fees_amount = EXCLUDED.ledger_fees_amount,
                   delta_sales = EXCLUDED.delta_sales,
                   delta_reviews = EXCLUDED.delta_reviews,
                   delta_favorers = EXCLUDED.delta_favorers,
                   delta_active_listings = EXCLUDED.delta_active_listings,
                   delta_revenue_usd = EXCLUDED.delta_revenue_usd,
                   sections_json = EXCLUDED.sections_json,
                   policies_json = EXCLUDED.policies_json,
                   shipping_profiles_json = EXCLUDED.shipping_profiles_json,
                   return_policies_json = EXCLUDED.return_policies_json,
                   production_partners_json = EXCLUDED.production_partners_json,
                   readiness_profiles_json = EXCLUDED.readiness_profiles_json,
                   holiday_prefs_json = EXCLUDED.holiday_prefs_json,
                   ledger_summary_json = EXCLUDED.ledger_summary_json,
                   reviews_summary_json = EXCLUDED.reviews_summary_json,
                   endpoint_status_json = EXCLUDED.endpoint_status_json,
                   raw_shop_json = EXCLUDED.raw_shop_json,
                   raw_shipping_profiles_json = EXCLUDED.raw_shipping_profiles_json,
                   raw_return_policies_json = EXCLUDED.raw_return_policies_json,
                   raw_production_partners_json = EXCLUDED.raw_production_partners_json,
                   raw_readiness_profiles_json = EXCLUDED.raw_readiness_profiles_json,
                   payload_json = EXCLUDED.payload_json,
                   updated_at = now()'
            );
            $stmt->execute([
                podsy_uuid_v4(),
                substr((string)$payload['etsy_connection_id'], 0, 64),
                (int)($payload['etsy_shop_id'] ?? 0),
                (string)($payload['user_id'] ?? ''),
                substr((string)$payload['snapshot_date'], 0, 10),
                substr((string)($payload['currency_code'] ?? 'USD'), 0, 12),
                (int)($payload['transaction_sold_count'] ?? 0),
                (int)($payload['listing_active_count'] ?? 0),
                (int)($payload['digital_listing_count'] ?? 0),
                (int)($payload['inactive_listing_count'] ?? 0),
                (int)($payload['draft_listing_count'] ?? 0),
                (int)($payload['sold_out_listing_count'] ?? 0),
                (int)($payload['expired_listing_count'] ?? 0),
                (int)($payload['num_favorers'] ?? 0),
                (int)($payload['review_count'] ?? 0),
                (float)($payload['review_average'] ?? 0),
                (int)($payload['receipts_count_window'] ?? 0),
                (float)($payload['gross_revenue_usd'] ?? 0),
                (float)($payload['shipping_revenue_usd'] ?? 0),
                (float)($payload['discount_total_usd'] ?? 0),
                (float)($payload['tax_total_usd'] ?? 0),
                (int)($payload['ledger_entry_count'] ?? 0),
                (float)($payload['ledger_net_amount'] ?? 0),
                (float)($payload['ledger_fees_amount'] ?? 0),
                (int)($payload['delta_sales'] ?? 0),
                (int)($payload['delta_reviews'] ?? 0),
                (int)($payload['delta_favorers'] ?? 0),
                (int)($payload['delta_active_listings'] ?? 0),
                (float)($payload['delta_revenue_usd'] ?? 0),
                jsonStr($payload['sections_json'] ?? [], '[]'),
                jsonStr($payload['policies_json'] ?? [], '{}'),
                jsonStr($payload['shipping_profiles_json'] ?? [], '[]'),
                jsonStr($payload['return_policies_json'] ?? [], '[]'),
                jsonStr($payload['production_partners_json'] ?? [], '[]'),
                jsonStr($payload['readiness_profiles_json'] ?? [], '[]'),
                jsonStr($payload['holiday_prefs_json'] ?? [], '[]'),
                jsonStr($payload['ledger_summary_json'] ?? [], '{}'),
                jsonStr($payload['reviews_summary_json'] ?? [], '{}'),
                jsonStr($payload['endpoint_status_json'] ?? [], '{}'),
                jsonStr($payload['raw_shop_json'] ?? [], '{}'),
                jsonStr($payload['raw_shipping_profiles_json'] ?? [], '[]'),
                jsonStr($payload['raw_return_policies_json'] ?? [], '[]'),
                jsonStr($payload['raw_production_partners_json'] ?? [], '[]'),
                jsonStr($payload['raw_readiness_profiles_json'] ?? [], '[]'),
                jsonStr($payload, '{}'),
            ]);
            break;

        case 'listing_snapshots':
            if (!is_array($payload)) break;
            $stmt = $pdo->prepare(
                'INSERT INTO etsy_listing_daily_snapshots
                  (id, listing_id, shop_id, user_id, snapshot_date, state, price, currency_code,
                   views, num_favorers, quantity, is_digital, has_variations, has_video,
                   delta_views, delta_favs, delta_quantity, inventory_summary_json,
                   files_count, raw_listing_json, raw_inventory_json, raw_files_json)
                 VALUES
                  (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?::jsonb,?,?::jsonb,?::jsonb,?::jsonb)
                 ON CONFLICT (listing_id, snapshot_date) DO UPDATE SET
                   state = EXCLUDED.state,
                   price = EXCLUDED.price,
                   views = EXCLUDED.views,
                   num_favorers = EXCLUDED.num_favorers,
                   quantity = EXCLUDED.quantity,
                   delta_views = EXCLUDED.delta_views,
                   delta_favs = EXCLUDED.delta_favs,
                   delta_quantity = EXCLUDED.delta_quantity,
                   inventory_summary_json = EXCLUDED.inventory_summary_json,
                   files_count = EXCLUDED.files_count,
                   raw_listing_json = EXCLUDED.raw_listing_json,
                   raw_inventory_json = EXCLUDED.raw_inventory_json,
                   raw_files_json = EXCLUDED.raw_files_json'
            );
            foreach ($payload as $s) {
                if (empty($s['listing_id']) || empty($s['snapshot_date'])) continue;
                $stmt->execute([
                    podsy_uuid_v4(),
                    (int)$s['listing_id'],
                    isset($s['shop_id']) ? (int)$s['shop_id'] : null,
                    $s['user_id'] ?? null,
                    substr((string)$s['snapshot_date'], 0, 10),
                    substr((string)($s['state'] ?? 'active'), 0, 32),
                    (float)($s['price'] ?? 0),
                    substr((string)($s['currency_code'] ?? 'USD'), 0, 12),
                    (int)($s['views'] ?? 0),
                    (int)($s['num_favorers'] ?? 0),
                    (int)($s['quantity'] ?? 0),
                    boolPg($s['is_digital'] ?? false),
                    boolPg($s['has_variations'] ?? false),
                    boolPg($s['has_video'] ?? false),
                    (int)($s['delta_views'] ?? 0),
                    (int)($s['delta_favs'] ?? 0),
                    (int)($s['delta_quantity'] ?? 0),
                    jsonStr($s['inventory_summary_json'] ?? [], '{}'),
                    (int)($s['files_count'] ?? 0),
                    jsonStr($s['raw_listing_json'] ?? [], '{}'),
                    jsonStr($s['raw_inventory_json'] ?? [], '{}'),
                    jsonStr($s['raw_files_json'] ?? [], '[]'),
                ]);
            }
            break;

        case 'reviews':
            if (!is_array($payload)) break;
            $stmt = $pdo->prepare(
                'INSERT INTO reviews
                  (id, review_key, etsy_review_id, shop_id, etsy_shop_id, etsy_listing_id,
                   transaction_id, buyer_user_id, rating, review_text, language,
                   image_url_fullxfull, create_timestamp, review_updated_at, raw_json, synced_at)
                 VALUES
                  (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?::jsonb,now())
                 ON CONFLICT (review_key) WHERE review_key IS NOT NULL DO UPDATE SET
                   review_text = EXCLUDED.review_text,
                   image_url_fullxfull = EXCLUDED.image_url_fullxfull,
                   review_updated_at = EXCLUDED.review_updated_at,
                   raw_json = EXCLUDED.raw_json,
                   synced_at = now()'
            );
            foreach ($payload as $r) {
                $sid = (int)($r['shop_id'] ?? $r['etsy_shop_id'] ?? 0);
                if ($sid <= 0) continue;
                $shopUuid = ensureShopUuid($pdo, $sid);
                $txId = isset($r['transaction_id']) ? (int)$r['transaction_id'] : null;
                $listId = isset($r['listing_id']) ? (int)$r['listing_id'] : null;
                $createdTs = (int)($r['created_timestamp'] ?? $r['create_timestamp'] ?? 0);
                $key = hash('sha256', $sid . ':' . ($txId ?: $listId ?: '') . ':' . $createdTs . ':' . ($r['rating'] ?? ''));
                $stmt->execute([
                    podsy_uuid_v4(),
                    $key,
                    isset($r['review_id']) ? (int)$r['review_id'] : null,
                    $shopUuid,
                    $sid,
                    $listId,
                    $txId,
                    isset($r['buyer_user_id']) ? (int)$r['buyer_user_id'] : null,
                    max(1, min(5, (int)($r['rating'] ?? 5))),
                    $r['review'] ?? $r['review_text'] ?? null,
                    isset($r['language']) ? substr((string)$r['language'], 0, 16) : null,
                    isset($r['image_url_fullxfull']) ? substr((string)$r['image_url_fullxfull'], 0, 512) : null,
                    isoOrNull($createdTs ?: ($r['review_created_at'] ?? null)),
                    isoOrNull($r['updated_timestamp'] ?? $r['review_updated_at'] ?? null),
                    jsonStr($r, '{}'),
                ]);
            }
            break;

        case 'receipts_full':
            if (!is_array($payload)) break;
            $stmt = $pdo->prepare(
                'INSERT INTO receipts
                  (id, etsy_receipt_id, shop_id, etsy_shop_id, etsy_connection_id, supabase_user_id,
                   receipt_type, seller_user_id, seller_email, buyer_user_id, buyer_name,
                   buyer_email, first_line, second_line, city, state, zip, country_iso,
                   formatted_address, status, payment_method, payment_email, is_paid, is_shipped,
                   is_gift, gift_message, gift_sender, gift_wrap_price, message_from_buyer,
                   message_from_seller, message_from_payment, currency, grandtotal_amount,
                   subtotal_amount, total_price_amount, total_shipping_cost, total_tax_cost,
                   total_vat_cost, discount_amount, shipments_json, refunds_json,
                   transactions_json, create_timestamp, receipt_updated_at, raw_receipt_json,
                   last_synced_at)
                 VALUES
                  (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?::jsonb,?::jsonb,?::jsonb,?,?,?::jsonb,now())
                 ON CONFLICT (etsy_receipt_id) DO UPDATE SET
                   buyer_name = COALESCE(EXCLUDED.buyer_name, receipts.buyer_name),
                   buyer_email = COALESCE(EXCLUDED.buyer_email, receipts.buyer_email),
                   seller_email = COALESCE(EXCLUDED.seller_email, receipts.seller_email),
                   first_line = COALESCE(EXCLUDED.first_line, receipts.first_line),
                   second_line = COALESCE(EXCLUDED.second_line, receipts.second_line),
                   city = COALESCE(EXCLUDED.city, receipts.city),
                   state = COALESCE(EXCLUDED.state, receipts.state),
                   zip = COALESCE(EXCLUDED.zip, receipts.zip),
                   country_iso = COALESCE(EXCLUDED.country_iso, receipts.country_iso),
                   formatted_address = COALESCE(EXCLUDED.formatted_address, receipts.formatted_address),
                   status = EXCLUDED.status,
                   is_paid = EXCLUDED.is_paid,
                   is_shipped = EXCLUDED.is_shipped,
                   shipments_json = EXCLUDED.shipments_json,
                   refunds_json = EXCLUDED.refunds_json,
                   transactions_json = EXCLUDED.transactions_json,
                   receipt_updated_at = EXCLUDED.receipt_updated_at,
                   raw_receipt_json = EXCLUDED.raw_receipt_json,
                   last_synced_at = now()'
            );
            foreach ($payload as $r) {
                $rid = (int)($r['etsy_receipt_id'] ?? $r['receipt_id'] ?? 0);
                $sid = (int)($r['etsy_shop_id'] ?? 0);
                if ($rid <= 0 || $sid <= 0) continue;
                $shopUuid = ensureShopUuid($pdo, $sid);
                $stmt->execute([
                    podsy_uuid_v4(),
                    $rid,
                    $shopUuid,
                    $sid,
                    $r['etsy_connection_id'] ?? null,
                    $r['user_id'] ?? null,
                    isset($r['receipt_type']) ? (int)$r['receipt_type'] : null,
                    isset($r['seller_user_id']) ? (int)$r['seller_user_id'] : null,
                    $r['seller_email'] ?? null,
                    isset($r['buyer_user_id']) ? (int)$r['buyer_user_id'] : null,
                    $r['buyer_name'] ?? null,
                    $r['buyer_email'] ?? null,
                    $r['first_line'] ?? null,
                    $r['second_line'] ?? null,
                    $r['city'] ?? null,
                    $r['state'] ?? null,
                    $r['zip'] ?? null,
                    $r['buyer_country_iso'] ?? $r['country_iso'] ?? null,
                    $r['formatted_address'] ?? null,
                    $r['status'] ?? null,
                    $r['payment_method'] ?? null,
                    $r['payment_email'] ?? null,
                    boolPg($r['is_paid'] ?? true),
                    boolPg($r['is_shipped'] ?? false),
                    boolPg($r['is_gift'] ?? false),
                    $r['gift_message'] ?? null,
                    $r['gift_sender'] ?? null,
                    (float)($r['gift_wrap_price'] ?? 0),
                    $r['message_from_buyer'] ?? null,
                    $r['message_from_seller'] ?? null,
                    $r['message_from_payment'] ?? null,
                    substr((string)($r['currency'] ?? 'USD'), 0, 12),
                    (float)($r['grandtotal_amount'] ?? 0),
                    (float)($r['subtotal_amount'] ?? 0),
                    (float)($r['total_price_amount'] ?? 0),
                    (float)($r['total_shipping_cost'] ?? 0),
                    (float)($r['total_tax_cost'] ?? 0),
                    (float)($r['total_vat_cost'] ?? 0),
                    (float)($r['discount_amount'] ?? 0),
                    jsonStr($r['shipments_json'] ?? [], '[]'),
                    jsonStr($r['refunds_json'] ?? [], '[]'),
                    jsonStr($r['transactions_json'] ?? [], '[]'),
                    isoOrNull($r['receipt_created_at'] ?? null),
                    isoOrNull($r['receipt_updated_at'] ?? null),
                    jsonStr($r['raw_receipt_json'] ?? $r, '{}'),
                ]);
            }
            break;

        case 'transactions_full':
            if (!is_array($payload)) break;
            $stmt = $pdo->prepare(
                'INSERT INTO transactions
                  (id, etsy_transaction_id, receipt_id, etsy_receipt_id, etsy_shop_id,
                   etsy_connection_id, etsy_listing_id, product_id, buyer_user_id,
                   seller_user_id, title, description, transaction_type, sku, quantity,
                   price_amount, shipping_cost_amount, currency, is_digital, file_data,
                   variations, product_data_json, shipping_method, shipping_upgrade,
                   expected_ship_date, buyer_coupon, shop_coupon, paid_at, shipped_at,
                   tx_created_at, raw_json, synced_at)
                 VALUES
                  (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?::jsonb,?::jsonb,?,?,?,?,?,?,?,?,?::jsonb,now())
                 ON CONFLICT (etsy_transaction_id) DO UPDATE SET
                   variations = EXCLUDED.variations,
                   product_data_json = EXCLUDED.product_data_json,
                   sku = COALESCE(EXCLUDED.sku, transactions.sku),
                   paid_at = COALESCE(EXCLUDED.paid_at, transactions.paid_at),
                   shipped_at = COALESCE(EXCLUDED.shipped_at, transactions.shipped_at),
                   raw_json = EXCLUDED.raw_json,
                   synced_at = now()'
            );
            foreach ($payload as $t) {
                $tid = (int)($t['transaction_id'] ?? 0);
                $sid = (int)($t['etsy_shop_id'] ?? 0);
                $rid = (int)($t['receipt_id'] ?? 0);
                if ($tid <= 0 || $sid <= 0 || $rid <= 0) continue;
                $shopUuid = ensureShopUuid($pdo, $sid);
                $receiptUuid = ensureReceiptUuid($pdo, $rid, $shopUuid, $sid);
                $stmt->execute([
                    podsy_uuid_v4(),
                    $tid,
                    $receiptUuid,
                    $rid,
                    $sid,
                    $t['etsy_connection_id'] ?? null,
                    isset($t['listing_id']) ? (int)$t['listing_id'] : null,
                    isset($t['product_id']) ? (int)$t['product_id'] : null,
                    isset($t['buyer_user_id']) ? (int)$t['buyer_user_id'] : null,
                    isset($t['seller_user_id']) ? (int)$t['seller_user_id'] : null,
                    $t['title'] ?? null,
                    $t['description'] ?? null,
                    $t['transaction_type'] ?? null,
                    $t['sku'] ?? null,
                    max(1, (int)($t['quantity'] ?? 1)),
                    (float)($t['price_amount'] ?? 0),
                    (float)($t['shipping_cost_amount'] ?? 0),
                    substr((string)($t['currency'] ?? 'USD'), 0, 12),
                    boolPg($t['is_digital'] ?? false),
                    $t['file_data'] ?? null,
                    jsonStr($t['variations_json'] ?? [], '[]'),
                    jsonStr($t['product_data_json'] ?? [], '[]'),
                    $t['shipping_method'] ?? null,
                    $t['shipping_upgrade'] ?? null,
                    isoOrNull($t['expected_ship_date'] ?? null),
                    (float)($t['buyer_coupon'] ?? 0),
                    (float)($t['shop_coupon'] ?? 0),
                    isoOrNull($t['paid_at'] ?? null),
                    isoOrNull($t['shipped_at'] ?? null),
                    isoOrNull($t['tx_created_at'] ?? null),
                    jsonStr($t['raw_json'] ?? $t, '{}'),
                ]);
            }
            break;

        case 'ledger_full':
            if (!is_array($payload)) break;
            $stmt = $pdo->prepare(
                'INSERT INTO ledger_entries
                  (id, shop_id, etsy_shop_id, etsy_connection_id, entry_id, ledger_id,
                   sequence_number, ledger_type, reference_type, reference_id, description,
                   amount, balance, currency, payment_adjustments_json, create_timestamp,
                   raw_json, synced_at)
                 VALUES
                  (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?::jsonb,?,?::jsonb,now())
                 ON CONFLICT (etsy_shop_id, entry_id) WHERE etsy_shop_id IS NOT NULL AND entry_id IS NOT NULL DO UPDATE SET
                   payment_adjustments_json = EXCLUDED.payment_adjustments_json,
                   raw_json = EXCLUDED.raw_json,
                   synced_at = now()'
            );
            foreach ($payload as $e) {
                $eid = (int)($e['entry_id'] ?? 0);
                $sid = (int)($e['etsy_shop_id'] ?? 0);
                if ($eid <= 0 || $sid <= 0) continue;
                $shopUuid = ensureShopUuid($pdo, $sid);
                $stmt->execute([
                    podsy_uuid_v4(),
                    $shopUuid,
                    $sid,
                    $e['etsy_connection_id'] ?? null,
                    $eid,
                    isset($e['ledger_id']) ? (int)$e['ledger_id'] : null,
                    isset($e['sequence_number']) ? (int)$e['sequence_number'] : null,
                    $e['ledger_type'] ?? null,
                    $e['reference_type'] ?? null,
                    isset($e['reference_id']) ? (string)$e['reference_id'] : null,
                    $e['description'] ?? null,
                    (float)($e['amount'] ?? 0),
                    (float)($e['balance'] ?? 0),
                    substr((string)($e['currency'] ?? 'USD'), 0, 12),
                    jsonStr($e['payment_adjustments_json'] ?? [], '[]'),
                    isoOrNull($e['entry_created_at'] ?? null),
                    jsonStr($e['raw_json'] ?? $e, '{}'),
                ]);
            }
            break;

        case 'payments_full':
            if (!is_array($payload)) break;
            $stmt = $pdo->prepare(
                'INSERT INTO etsy_payments
                  (id, etsy_connection_id, etsy_shop_id, user_id, payment_id, receipt_id,
                   buyer_user_id, status, currency, amount_gross, amount_fees, amount_net,
                   adjusted_gross, adjusted_fees, adjusted_net, payment_adjustments_json,
                   payment_created_at, raw_json, synced_at)
                 VALUES
                  (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?::jsonb,?,?::jsonb,now())
                 ON CONFLICT (etsy_connection_id, payment_id) DO UPDATE SET
                   status = EXCLUDED.status,
                   adjusted_gross = EXCLUDED.adjusted_gross,
                   adjusted_fees = EXCLUDED.adjusted_fees,
                   adjusted_net = EXCLUDED.adjusted_net,
                   payment_adjustments_json = EXCLUDED.payment_adjustments_json,
                   raw_json = EXCLUDED.raw_json,
                   synced_at = now()'
            );
            foreach ($payload as $p) {
                $pid = (int)($p['payment_id'] ?? 0);
                if ($pid <= 0 || empty($p['etsy_connection_id'])) continue;
                $stmt->execute([
                    podsy_uuid_v4(),
                    substr((string)$p['etsy_connection_id'], 0, 64),
                    (int)($p['etsy_shop_id'] ?? 0),
                    $p['user_id'] ?? null,
                    $pid,
                    isset($p['receipt_id']) ? (int)$p['receipt_id'] : null,
                    isset($p['buyer_user_id']) ? (int)$p['buyer_user_id'] : null,
                    $p['status'] ?? null,
                    substr((string)($p['currency'] ?? 'USD'), 0, 12),
                    (float)($p['amount_gross'] ?? 0),
                    (float)($p['amount_fees'] ?? 0),
                    (float)($p['amount_net'] ?? 0),
                    (float)($p['adjusted_gross'] ?? 0),
                    (float)($p['adjusted_fees'] ?? 0),
                    (float)($p['adjusted_net'] ?? 0),
                    jsonStr($p['payment_adjustments_json'] ?? [], '[]'),
                    isoOrNull($p['payment_created_at'] ?? null),
                    jsonStr($p['raw_json'] ?? $p, '{}'),
                ]);
            }
            break;

        case 'user_design':
            if (!is_array($payload) || empty($payload['id']) || empty($payload['user_id'])) break;
            $stmt = $pdo->prepare(
                'INSERT INTO user_designs
                  (id, user_id, title, niche, tool_slug, source, status, listing_type,
                   description, tags_json, price_usd, quantity, design_image_url,
                   mockup_image_url, design_state_json, ai_prompt, ai_result_json,
                   etsy_listing_id, etsy_listing_url, admin_note, revision_count,
                   created_at, updated_at)
                 VALUES
                  (?,?,?,?,?,?,?,?,?,?::jsonb,?,?,?,?,?::jsonb,?,?::jsonb,?,?,?,?,?,?)
                 ON CONFLICT (id) DO UPDATE SET
                   title = EXCLUDED.title,
                   niche = EXCLUDED.niche,
                   tool_slug = EXCLUDED.tool_slug,
                   source = EXCLUDED.source,
                   status = EXCLUDED.status,
                   listing_type = EXCLUDED.listing_type,
                   description = EXCLUDED.description,
                   tags_json = EXCLUDED.tags_json,
                   price_usd = EXCLUDED.price_usd,
                   quantity = EXCLUDED.quantity,
                   design_image_url = EXCLUDED.design_image_url,
                   mockup_image_url = EXCLUDED.mockup_image_url,
                   design_state_json = EXCLUDED.design_state_json,
                   ai_prompt = EXCLUDED.ai_prompt,
                   ai_result_json = EXCLUDED.ai_result_json,
                   etsy_listing_id = EXCLUDED.etsy_listing_id,
                   etsy_listing_url = EXCLUDED.etsy_listing_url,
                   admin_note = EXCLUDED.admin_note,
                   revision_count = EXCLUDED.revision_count,
                   updated_at = EXCLUDED.updated_at'
            );
            $stmt->execute([
                substr((string)$payload['id'], 0, 64),
                substr((string)$payload['user_id'], 0, 64),
                substr((string)($payload['title'] ?? ''), 0, 512),
                $payload['niche'] ?? null,
                $payload['tool_slug'] ?? null,
                substr((string)($payload['source'] ?? 'studio'), 0, 32),
                substr((string)($payload['status'] ?? 'draft'), 0, 32),
                substr((string)($payload['listing_type'] ?? 'download'), 0, 32),
                isset($payload['description']) ? (string)$payload['description'] : '',
                jsonStr($payload['tags'] ?? [], '[]'),
                (float)($payload['price_usd'] ?? 0),
                (int)($payload['quantity'] ?? 999),
                $payload['design_image_url'] ?? null,
                $payload['mockup_image_url'] ?? null,
                jsonStr($payload['design_state_json'] ?? [], '{}'),
                $payload['ai_prompt'] ?? null,
                jsonStr($payload['ai_result_json'] ?? [], '{}'),
                isset($payload['etsy_listing_id']) && $payload['etsy_listing_id'] !== null ? (int)$payload['etsy_listing_id'] : null,
                $payload['etsy_listing_url'] ?? null,
                $payload['admin_note'] ?? null,
                max(1, (int)($payload['revision_count'] ?? 1)),
                isoOrNull($payload['created_at'] ?? null) ?: gmdate('c'),
                isoOrNull($payload['updated_at'] ?? null) ?: gmdate('c'),
            ]);
            break;

        case 'keyword_snapshot':
            if (!is_array($payload) || empty($payload['normalized_keyword']) || empty($payload['snapshot_date'])) break;
            $kwStmt = $pdo->prepare(
                'INSERT INTO etsy_keyword_daily_snapshots
                  (id, keyword, normalized_keyword, snapshot_date, etsy_total_count, fetched_count,
                   qualified_count, skipped_low_signal, avg_price, median_price, total_views,
                   total_favorites, avg_views, avg_favorers, digital_ratio, delta_total_count,
                   delta_avg_views, delta_avg_favorers, related_tags_json,
                   taxonomy_distribution_json, top_shops_json)
                 VALUES
                  (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?::jsonb,?::jsonb,?::jsonb)
                 ON CONFLICT (normalized_keyword, snapshot_date) DO UPDATE SET
                   etsy_total_count = EXCLUDED.etsy_total_count,
                   fetched_count = EXCLUDED.fetched_count,
                   qualified_count = EXCLUDED.qualified_count,
                   skipped_low_signal = EXCLUDED.skipped_low_signal,
                   avg_price = EXCLUDED.avg_price,
                   median_price = EXCLUDED.median_price,
                   total_views = EXCLUDED.total_views,
                   total_favorites = EXCLUDED.total_favorites,
                   avg_views = EXCLUDED.avg_views,
                   avg_favorers = EXCLUDED.avg_favorers,
                   digital_ratio = EXCLUDED.digital_ratio,
                   delta_total_count = EXCLUDED.delta_total_count,
                   delta_avg_views = EXCLUDED.delta_avg_views,
                   delta_avg_favorers = EXCLUDED.delta_avg_favorers,
                   related_tags_json = EXCLUDED.related_tags_json,
                   taxonomy_distribution_json = EXCLUDED.taxonomy_distribution_json,
                   top_shops_json = EXCLUDED.top_shops_json'
            );
            $kwStmt->execute([
                podsy_uuid_v4(),
                substr((string)($payload['keyword'] ?? $payload['normalized_keyword']), 0, 255),
                substr((string)$payload['normalized_keyword'], 0, 255),
                substr((string)$payload['snapshot_date'], 0, 10),
                (int)($payload['etsy_total_count'] ?? 0),
                (int)($payload['fetched_count'] ?? 0),
                (int)($payload['qualified_count'] ?? 0),
                (int)($payload['skipped_low_signal'] ?? 0),
                (float)($payload['avg_price'] ?? 0),
                (float)($payload['median_price'] ?? 0),
                (int)($payload['total_views'] ?? 0),
                (int)($payload['total_favorites'] ?? 0),
                (int)($payload['avg_views'] ?? 0),
                (int)($payload['avg_favorers'] ?? 0),
                (float)($payload['digital_ratio'] ?? 0),
                (int)($payload['delta_total_count'] ?? 0),
                (int)($payload['delta_avg_views'] ?? 0),
                (int)($payload['delta_avg_favorers'] ?? 0),
                jsonStr($payload['related_tags_json'] ?? [], '[]'),
                jsonStr($payload['taxonomy_distribution_json'] ?? [], '[]'),
                jsonStr($payload['top_shops_json'] ?? [], '[]'),
            ]);
            $tagStmt = $pdo->prepare(
                'INSERT INTO tag_snapshots
                  (id, tag, snapshot_date, avg_price, total_favorites, listing_count,
                   related_tags, taxonomy_distribution)
                 VALUES (?,?,?,?,?,?,?::jsonb,?::jsonb)
                 ON CONFLICT (tag, snapshot_date) DO UPDATE SET
                   avg_price = EXCLUDED.avg_price,
                   total_favorites = EXCLUDED.total_favorites,
                   listing_count = EXCLUDED.listing_count,
                   related_tags = EXCLUDED.related_tags,
                   taxonomy_distribution = EXCLUDED.taxonomy_distribution'
            );
            $tagStmt->execute([
                podsy_uuid_v4(),
                substr((string)$payload['normalized_keyword'], 0, 255),
                substr((string)$payload['snapshot_date'], 0, 10),
                (float)($payload['avg_price'] ?? 0),
                (int)($payload['total_favorites'] ?? 0),
                (int)($payload['etsy_total_count'] ?? 0),
                jsonStr($payload['related_tags_json'] ?? [], '[]'),
                jsonStr($payload['taxonomy_distribution_json'] ?? [], '[]'),
            ]);
            break;

        case 'competitor_snapshot':
            if (!is_array($payload) || empty($payload['shop_id']) || empty($payload['snapshot_date'])) break;
            $compStmt = $pdo->prepare(
                'INSERT INTO etsy_competitor_daily_snapshots
                  (id, shop_id, shop_name, snapshot_date, transaction_sold_count,
                   listing_active_count, review_count, review_average, num_favorers,
                   delta_sales, delta_reviews, delta_listings, qualified_listings_synced)
                 VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
                 ON CONFLICT (shop_id, snapshot_date) DO UPDATE SET
                   shop_name = EXCLUDED.shop_name,
                   transaction_sold_count = EXCLUDED.transaction_sold_count,
                   listing_active_count = EXCLUDED.listing_active_count,
                   review_count = EXCLUDED.review_count,
                   review_average = EXCLUDED.review_average,
                   num_favorers = EXCLUDED.num_favorers,
                   delta_sales = EXCLUDED.delta_sales,
                   delta_reviews = EXCLUDED.delta_reviews,
                   delta_listings = EXCLUDED.delta_listings,
                   qualified_listings_synced = EXCLUDED.qualified_listings_synced'
            );
            $compStmt->execute([
                podsy_uuid_v4(),
                (int)$payload['shop_id'],
                substr((string)($payload['shop_name'] ?? ('shop_' . $payload['shop_id'])), 0, 160),
                substr((string)$payload['snapshot_date'], 0, 10),
                (int)($payload['transaction_sold_count'] ?? 0),
                (int)($payload['listing_active_count'] ?? 0),
                (int)($payload['review_count'] ?? 0),
                (float)($payload['review_average'] ?? 0),
                (int)($payload['num_favorers'] ?? 0),
                (int)($payload['delta_sales'] ?? 0),
                (int)($payload['delta_reviews'] ?? 0),
                (int)($payload['delta_listings'] ?? 0),
                (int)($payload['qualified_listings_synced'] ?? 0),
            ]);
            break;

        case 'tracked_listings':
            if (!is_array($payload)) break;
            $tlStmt = $pdo->prepare(
                'INSERT INTO etsy_tracked_listings
                  (listing_id, shop_id, shop_name, source_keyword, title, price, currency_code,
                   views, num_favorers, quantity, state, last_delta_views, last_delta_favs,
                   stale_days, is_active, first_seen_date, last_checked_date, last_checked_at, updated_at)
                 VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,now())
                 ON CONFLICT (listing_id) DO UPDATE SET
                   shop_id = COALESCE(EXCLUDED.shop_id, etsy_tracked_listings.shop_id),
                   shop_name = COALESCE(EXCLUDED.shop_name, etsy_tracked_listings.shop_name),
                   title = EXCLUDED.title,
                   price = EXCLUDED.price,
                   views = EXCLUDED.views,
                   num_favorers = EXCLUDED.num_favorers,
                   quantity = EXCLUDED.quantity,
                   state = EXCLUDED.state,
                   last_delta_views = EXCLUDED.last_delta_views,
                   last_delta_favs = EXCLUDED.last_delta_favs,
                   stale_days = EXCLUDED.stale_days,
                   is_active = EXCLUDED.is_active,
                   last_checked_date = EXCLUDED.last_checked_date,
                   last_checked_at = EXCLUDED.last_checked_at,
                   updated_at = now()'
            );
            foreach ($payload as $tl) {
                $lid = (int)($tl['listing_id'] ?? 0);
                if ($lid <= 0) continue;
                $tlStmt->execute([
                    $lid,
                    isset($tl['shop_id']) ? (int)$tl['shop_id'] : null,
                    $tl['shop_name'] ?? null,
                    $tl['source_keyword'] ?? null,
                    substr((string)($tl['title'] ?? ''), 0, 512),
                    (float)($tl['price'] ?? 0),
                    substr((string)($tl['currency_code'] ?? 'USD'), 0, 12),
                    (int)($tl['views'] ?? 0),
                    (int)($tl['num_favorers'] ?? 0),
                    (int)($tl['quantity'] ?? 0),
                    substr((string)($tl['state'] ?? 'active'), 0, 32),
                    (int)($tl['last_delta_views'] ?? 0),
                    (int)($tl['last_delta_favs'] ?? 0),
                    (int)($tl['stale_days'] ?? 0),
                    boolPg($tl['is_active'] ?? true),
                    substr((string)($tl['first_seen_date'] ?? gmdate('Y-m-d')), 0, 10),
                    !empty($tl['last_checked_date']) ? substr((string)$tl['last_checked_date'], 0, 10) : null,
                    isoOrNull($tl['last_checked_at'] ?? null),
                ]);
            }
            break;

        case 'tracked_shops':
            if (!is_array($payload)) break;
            $tsStmt = $pdo->prepare(
                'INSERT INTO etsy_tracked_shops
                  (shop_id, shop_name, source_keyword, transaction_sold_count, listing_active_count,
                   review_count, review_average, num_favorers, last_delta_sales, last_delta_reviews,
                   is_active, first_seen_date, last_synced_date, last_synced_at, updated_at)
                 VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,now())
                 ON CONFLICT (shop_id) DO UPDATE SET
                   shop_name = EXCLUDED.shop_name,
                   transaction_sold_count = EXCLUDED.transaction_sold_count,
                   listing_active_count = EXCLUDED.listing_active_count,
                   review_count = EXCLUDED.review_count,
                   review_average = EXCLUDED.review_average,
                   num_favorers = EXCLUDED.num_favorers,
                   last_delta_sales = EXCLUDED.last_delta_sales,
                   last_delta_reviews = EXCLUDED.last_delta_reviews,
                   is_active = EXCLUDED.is_active,
                   last_synced_date = EXCLUDED.last_synced_date,
                   last_synced_at = EXCLUDED.last_synced_at,
                   updated_at = now()'
            );
            foreach ($payload as $ts) {
                $sid = (int)($ts['shop_id'] ?? 0);
                if ($sid <= 0) continue;
                $tsStmt->execute([
                    $sid,
                    substr((string)($ts['shop_name'] ?? ('shop_' . $sid)), 0, 160),
                    $ts['source_keyword'] ?? null,
                    (int)($ts['transaction_sold_count'] ?? 0),
                    (int)($ts['listing_active_count'] ?? 0),
                    (int)($ts['review_count'] ?? 0),
                    (float)($ts['review_average'] ?? 0),
                    (int)($ts['num_favorers'] ?? 0),
                    (int)($ts['last_delta_sales'] ?? 0),
                    (int)($ts['last_delta_reviews'] ?? 0),
                    boolPg($ts['is_active'] ?? true),
                    substr((string)($ts['first_seen_date'] ?? gmdate('Y-m-d')), 0, 10),
                    !empty($ts['last_synced_date']) ? substr((string)$ts['last_synced_date'], 0, 10) : null,
                    isoOrNull($ts['last_synced_at'] ?? null),
                ]);
            }
            break;

        case 'extension_scrape':
            if (!is_array($payload)) break;
            $rawAction = strtoupper((string)($payload['action_type'] ?? 'OTHER'));
            $allowedPgActions = ['SALES_SCRAPE', 'ADS_SCRAPE', 'LISTING_EDIT', 'LISTING_DELETE', 'LISTING_CREATE', 'TRACKING_ENTRY', 'OTHER'];
            $pgAction = in_array($rawAction, $allowedPgActions, true) ? $rawAction : 'OTHER';
            $sid = (int)($payload['etsy_shop_id'] ?? 0);
            $shopUuid = null;
            if ($sid > 0) {
                $shopUuid = ensureShopUuid($pdo, $sid);
            } elseif (!empty($payload['shop_name'])) {
                $findShopStmt = $pdo->prepare('SELECT id, etsy_shop_id FROM shops WHERE LOWER(shop_name) = LOWER(?) LIMIT 1');
                $findShopStmt->execute([substr((string)$payload['shop_name'], 0, 160)]);
                $foundShop = $findShopStmt->fetch(PDO::FETCH_ASSOC);
                if (is_array($foundShop) && !empty($foundShop['id'])) {
                    $shopUuid = (string)$foundShop['id'];
                    if ($sid <= 0 && !empty($foundShop['etsy_shop_id'])) {
                        $sid = (int)$foundShop['etsy_shop_id'];
                    }
                }
            }

            if ($shopUuid !== null) {
                $extLogStmt = $pdo->prepare(
                    'INSERT INTO extension_action_log
                      (id, shop_id, user_id, action_type, target_listing_id, payload, status, created_at, processed_at)
                     VALUES (?,?,?,?,?,?::jsonb,\'PROCESSED\',now(),now())'
                );
                $extLogStmt->execute([
                    podsy_uuid_v4(),
                    $shopUuid,
                    null,
                    $pgAction,
                    null,
                    jsonStr($payload, '{}'),
                ]);

                if ($rawAction === 'ADS_SCRAPE' && is_array($payload['ads'] ?? null)) {
                    $ads = $payload['ads'];
                    $snapDate = substr((string)($ads['snapshot_date'] ?? gmdate('Y-m-d')), 0, 10);
                    $adsStmt = $pdo->prepare(
                        'INSERT INTO ads_snapshots
                          (id, shop_id, listing_id, snapshot_date, spend, clicks, views,
                           orders_from_ads, revenue_from_ads, roas, source, captured_at)
                         VALUES (?,?,NULL,?,?,?,?,?,?,?,\'extension_scrape\',now())'
                    );
                    $adsStmt->execute([
                        podsy_uuid_v4(),
                        $shopUuid,
                        $snapDate,
                        (float)($ads['spend'] ?? 0),
                        (int)($ads['clicks'] ?? 0),
                        (int)($ads['views'] ?? 0),
                        (int)($ads['orders_from_ads'] ?? 0),
                        (float)($ads['revenue_from_ads'] ?? 0),
                        (float)($ads['roas'] ?? 0),
                    ]);
                }
            }
            break;

        case 'admin_analytics_query':
            $analytics = [
                'warehouse_counts' => [],
                'variations' => [],
                'repeat_buyers' => [],
                'buyer_summary' => ['unique_buyers' => 0, 'repeat_buyers' => 0, 'total_orders' => 0],
                'country_profit' => [],
                'seo_issues' => [],
                'seo_summary' => ['total_listings' => 0, 'missing_video' => 0, 'low_tags' => 0, 'short_title' => 0, 'short_desc' => 0, 'low_stock' => 0],
            ];

            try {
                $cntStmt = $pdo->query(
                    'SELECT
                       (SELECT COUNT(*) FROM listings)::int AS listings_count,
                       (SELECT COUNT(*) FROM shops)::int AS shops_count,
                       (SELECT COUNT(*) FROM receipts)::int AS receipts_count,
                       (SELECT COUNT(*) FROM transactions)::int AS transactions_count,
                       (SELECT COUNT(*) FROM etsy_payments)::int AS payments_count,
                       (SELECT COUNT(*) FROM reviews)::int AS reviews_count,
                       (SELECT COUNT(*) FROM etsy_analyses)::int AS analyses_count,
                       (SELECT COUNT(*) FROM etsy_keyword_daily_snapshots)::int AS keyword_snapshots_count,
                       (SELECT COUNT(*) FROM etsy_listing_daily_snapshots)::int AS listing_snapshots_count'
                );
                $cntRow = $cntStmt ? $cntStmt->fetch(PDO::FETCH_ASSOC) : null;
                if (is_array($cntRow)) $analytics['warehouse_counts'] = $cntRow;
            } catch (Throwable $e) {
                // Keep defaults
            }

            try {
                $varStmt = $pdo->query(
                    "SELECT
                       COALESCE(NULLIF(TRIM(v->>'formatted_name'), ''), NULLIF(TRIM(v->>'property_name'), ''), 'Varyasyon') AS property_name,
                       COALESCE(NULLIF(TRIM(v->>'formatted_value'), ''), NULLIF(TRIM(v->>'value'), ''), 'Standart') AS value_name,
                       COUNT(*)::int AS orders_count,
                       COALESCE(SUM(t.quantity), 0)::int AS units_sold,
                       ROUND(COALESCE(SUM(t.price_amount * GREATEST(1, t.quantity)), 0)::numeric, 2) AS revenue
                     FROM transactions t
                     CROSS JOIN LATERAL jsonb_array_elements(
                       CASE WHEN jsonb_typeof(t.variations) = 'array' THEN t.variations ELSE '[]'::jsonb END
                     ) AS v
                     GROUP BY 1, 2
                     ORDER BY units_sold DESC, revenue DESC
                     LIMIT 25"
                );
                if ($varStmt) $analytics['variations'] = $varStmt->fetchAll(PDO::FETCH_ASSOC) ?: [];
            } catch (Throwable $e) {
                // Keep empty
            }

            try {
                $sumStmt = $pdo->query(
                    "SELECT
                       COUNT(*)::int AS total_orders,
                       COUNT(DISTINCT COALESCE(buyer_user_id::text, LOWER(NULLIF(TRIM(buyer_email), '')), NULLIF(TRIM(buyer_name), '')))::int AS unique_buyers
                     FROM receipts"
                );
                $sumRow = $sumStmt ? $sumStmt->fetch(PDO::FETCH_ASSOC) : null;

                $repStmt = $pdo->query(
                    "SELECT
                       COALESCE(buyer_user_id::text, LOWER(NULLIF(TRIM(buyer_email), '')), NULLIF(TRIM(buyer_name), '')) AS buyer_key,
                       MAX(buyer_name) AS buyer_name,
                       MAX(buyer_email) AS buyer_email,
                       MAX(country_iso) AS country_iso,
                       COUNT(*)::int AS order_count,
                       ROUND(COALESCE(SUM(grandtotal_amount), 0)::numeric, 2) AS total_spent,
                       MAX(currency) AS currency,
                       MAX(create_timestamp) AS last_order_at
                     FROM receipts
                     WHERE COALESCE(buyer_user_id::text, NULLIF(TRIM(buyer_email), ''), NULLIF(TRIM(buyer_name), '')) IS NOT NULL
                     GROUP BY 1
                     HAVING COUNT(*) >= 2
                     ORDER BY total_spent DESC, order_count DESC
                     LIMIT 25"
                );
                $repRows = $repStmt ? ($repStmt->fetchAll(PDO::FETCH_ASSOC) ?: []) : [];
                $analytics['repeat_buyers'] = $repRows;

                $repCountStmt = $pdo->query(
                    "SELECT COUNT(*)::int AS c FROM (
                       SELECT 1 FROM receipts
                       WHERE COALESCE(buyer_user_id::text, NULLIF(TRIM(buyer_email), ''), NULLIF(TRIM(buyer_name), '')) IS NOT NULL
                       GROUP BY COALESCE(buyer_user_id::text, LOWER(NULLIF(TRIM(buyer_email), '')), NULLIF(TRIM(buyer_name), ''))
                       HAVING COUNT(*) >= 2
                     ) sub"
                );
                $repCount = $repCountStmt ? (int)$repCountStmt->fetchColumn() : count($repRows);
                $analytics['buyer_summary'] = [
                    'total_orders' => (int)($sumRow['total_orders'] ?? 0),
                    'unique_buyers' => (int)($sumRow['unique_buyers'] ?? 0),
                    'repeat_buyers' => $repCount,
                ];
            } catch (Throwable $e) {
                // Keep empty
            }

            try {
                $cpStmt = $pdo->query(
                    "SELECT
                       COALESCE(NULLIF(UPPER(TRIM(r.country_iso)), ''), 'UNKNOWN') AS country_iso,
                       COUNT(*)::int AS orders_count,
                       ROUND(COALESCE(SUM(r.grandtotal_amount), 0)::numeric, 2) AS gross_revenue,
                       ROUND(COALESCE(SUM(r.total_shipping_cost), 0)::numeric, 2) AS shipping_total,
                       ROUND(COALESCE(SUM(r.total_tax_cost + r.total_vat_cost), 0)::numeric, 2) AS tax_total,
                       ROUND(COALESCE(SUM(r.discount_amount), 0)::numeric, 2) AS discount_total,
                       ROUND(COALESCE(SUM(COALESCE(p.adjusted_fees, p.amount_fees, 0)), 0)::numeric, 2) AS fees_total,
                       ROUND(COALESCE(SUM(COALESCE(p.adjusted_net, p.amount_net, r.subtotal_amount)), 0)::numeric, 2) AS net_total
                     FROM receipts r
                     LEFT JOIN etsy_payments p ON p.receipt_id = r.etsy_receipt_id
                     GROUP BY 1
                     ORDER BY gross_revenue DESC
                     LIMIT 25"
                );
                if ($cpStmt) $analytics['country_profit'] = $cpStmt->fetchAll(PDO::FETCH_ASSOC) ?: [];
            } catch (Throwable $e) {
                // Keep empty
            }

            try {
                $seoSumStmt = $pdo->query(
                    "SELECT
                       COUNT(*)::int AS total_listings,
                       COUNT(*) FILTER (WHERE jsonb_typeof(videos_json) <> 'array' OR jsonb_array_length(videos_json) = 0)::int AS missing_video,
                       COUNT(*) FILTER (WHERE jsonb_typeof(tags) <> 'array' OR jsonb_array_length(tags) < 13)::int AS low_tags,
                       COUNT(*) FILTER (WHERE LENGTH(COALESCE(title, '')) < 60)::int AS short_title,
                       COUNT(*) FILTER (WHERE LENGTH(COALESCE(description, '')) < 250)::int AS short_desc,
                       COUNT(*) FILTER (WHERE COALESCE(quantity, 0) <= 3)::int AS low_stock
                     FROM listings
                     WHERE state = 'active'"
                );
                $seoSumRow = $seoSumStmt ? $seoSumStmt->fetch(PDO::FETCH_ASSOC) : null;
                if (is_array($seoSumRow)) $analytics['seo_summary'] = $seoSumRow;

                $seoIssStmt = $pdo->query(
                    "SELECT
                       etsy_listing_id AS listing_id,
                       shop_name,
                       title,
                       price_amount AS price,
                       price_currency AS currency_code,
                       COALESCE(views, 0)::int AS views,
                       COALESCE(num_favorers, 0)::int AS num_favorers,
                       COALESCE(quantity, 0)::int AS quantity,
                       CASE WHEN jsonb_typeof(tags) = 'array' THEN jsonb_array_length(tags) ELSE 0 END AS tag_count,
                       CASE WHEN jsonb_typeof(videos_json) = 'array' THEN jsonb_array_length(videos_json) ELSE 0 END AS video_count,
                       LENGTH(COALESCE(title, ''))::int AS title_len,
                       LENGTH(COALESCE(description, ''))::int AS desc_len,
                       url,
                       image_url
                     FROM listings
                     WHERE state = 'active'
                       AND (
                         (jsonb_typeof(videos_json) <> 'array' OR jsonb_array_length(videos_json) = 0)
                         OR (jsonb_typeof(tags) <> 'array' OR jsonb_array_length(tags) < 13)
                         OR LENGTH(COALESCE(title, '')) < 60
                         OR LENGTH(COALESCE(description, '')) < 250
                         OR COALESCE(quantity, 0) <= 3
                       )
                     ORDER BY COALESCE(num_favorers, 0) DESC, COALESCE(views, 0) DESC
                     LIMIT 40"
                );
                if ($seoIssStmt) $analytics['seo_issues'] = $seoIssStmt->fetchAll(PDO::FETCH_ASSOC) ?: [];
            } catch (Throwable $e) {
                // Keep empty
            }

            echo json_encode(['ok' => true, 'kind' => $kind, 'data' => $analytics]);
            exit;

        default:
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Unsupported kind']);
            exit;
    }

    echo json_encode(['ok' => true, 'kind' => $kind]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Ingest write failed']);
}
