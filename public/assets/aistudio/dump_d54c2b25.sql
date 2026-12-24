--
-- PostgreSQL database dump
--

-- Dumped from database version 10.23
-- Dumped by pg_dump version 10.23

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: podsypro_v03serkan; Type: SCHEMA; Schema: -; Owner: podsypro_v03serkan
--

CREATE SCHEMA podsypro_v03serkan;


ALTER SCHEMA podsypro_v03serkan OWNER TO podsypro_v03serkan;

--
-- Name: set_updated_at(); Type: FUNCTION; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE FUNCTION podsypro_v03serkan.set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


ALTER FUNCTION podsypro_v03serkan.set_updated_at() OWNER TO podsypro_v03serkan;

SET default_tablespace = '';

SET default_with_oids = false;

--
-- Name: ads_snapshots; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.ads_snapshots (
    id uuid NOT NULL,
    shop_id uuid NOT NULL,
    listing_id uuid,
    snapshot_date date NOT NULL,
    spend numeric(10,2),
    clicks integer,
    views integer,
    orders_from_ads integer,
    revenue_from_ads numeric(10,2),
    roas numeric(6,2),
    source text DEFAULT 'extension_scrape'::text NOT NULL,
    captured_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE podsypro_v03serkan.ads_snapshots OWNER TO podsypro_v03serkan;

--
-- Name: competitor_sales_activity; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.competitor_sales_activity (
    id uuid NOT NULL,
    listing_id uuid NOT NULL,
    shop_id uuid NOT NULL,
    sold_signal_type text DEFAULT 'RECENT_SALES_COUNT'::text NOT NULL,
    sold_quantity integer,
    raw_text text,
    source text DEFAULT 'extension_scrape'::text NOT NULL,
    captured_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE podsypro_v03serkan.competitor_sales_activity OWNER TO podsypro_v03serkan;

--
-- Name: competitor_snapshots; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.competitor_snapshots (
    id uuid NOT NULL,
    shop_id uuid NOT NULL,
    snapshot_date date NOT NULL,
    listing_active_count integer,
    review_count integer,
    transaction_sold_count integer
);


ALTER TABLE podsypro_v03serkan.competitor_snapshots OWNER TO podsypro_v03serkan;

--
-- Name: competitor_watchlist; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.competitor_watchlist (
    id uuid NOT NULL,
    owner_shop_id uuid NOT NULL,
    competitor_shop_id uuid NOT NULL,
    added_at timestamp with time zone DEFAULT now() NOT NULL,
    is_active boolean DEFAULT true NOT NULL
);


ALTER TABLE podsypro_v03serkan.competitor_watchlist OWNER TO podsypro_v03serkan;

--
-- Name: extension_action_log; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.extension_action_log (
    id uuid NOT NULL,
    shop_id uuid NOT NULL,
    user_id uuid,
    action_type text NOT NULL,
    target_listing_id uuid,
    payload jsonb NOT NULL,
    status text DEFAULT 'RECEIVED'::text NOT NULL,
    error_message text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    processed_at timestamp with time zone,
    CONSTRAINT extension_action_log_action_type_check CHECK ((action_type = ANY (ARRAY['SALES_SCRAPE'::text, 'ADS_SCRAPE'::text, 'LISTING_EDIT'::text, 'LISTING_DELETE'::text, 'LISTING_CREATE'::text, 'TRACKING_ENTRY'::text, 'OTHER'::text]))),
    CONSTRAINT extension_action_log_status_check CHECK ((status = ANY (ARRAY['RECEIVED'::text, 'PROCESSED'::text, 'FAILED'::text])))
);


ALTER TABLE podsypro_v03serkan.extension_action_log OWNER TO podsypro_v03serkan;

--
-- Name: fulfillment_orders; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.fulfillment_orders (
    id uuid NOT NULL,
    receipt_id uuid NOT NULL,
    provider_id uuid NOT NULL,
    provider_order_id text,
    status text DEFAULT 'SENT'::text NOT NULL,
    tracking_number text,
    tracking_carrier text,
    tracking_url text,
    error_message text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT fulfillment_orders_status_check CHECK ((status = ANY (ARRAY['SENT'::text, 'IN_PRODUCTION'::text, 'SHIPPED'::text, 'FAILED'::text])))
);


ALTER TABLE podsypro_v03serkan.fulfillment_orders OWNER TO podsypro_v03serkan;

--
-- Name: ledger_entries; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.ledger_entries (
    id uuid NOT NULL,
    shop_id uuid NOT NULL,
    amount numeric(10,2),
    currency text,
    description text,
    balance numeric(10,2),
    create_timestamp timestamp with time zone
);


ALTER TABLE podsypro_v03serkan.ledger_entries OWNER TO podsypro_v03serkan;

--
-- Name: listing_inventory; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.listing_inventory (
    id uuid NOT NULL,
    listing_id uuid NOT NULL,
    etsy_product_id bigint,
    sku text,
    property_values jsonb,
    offerings jsonb,
    last_synced_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE podsypro_v03serkan.listing_inventory OWNER TO podsypro_v03serkan;

--
-- Name: listing_provider_mapping; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.listing_provider_mapping (
    id uuid NOT NULL,
    listing_id uuid NOT NULL,
    provider_id uuid NOT NULL,
    blueprint_id uuid NOT NULL,
    provider_product_id text,
    variant_mapping jsonb
);


ALTER TABLE podsypro_v03serkan.listing_provider_mapping OWNER TO podsypro_v03serkan;

--
-- Name: listings; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.listings (
    id uuid NOT NULL,
    etsy_listing_id bigint NOT NULL,
    shop_id uuid NOT NULL,
    title text,
    description text,
    price_amount numeric(10,2),
    price_currency text,
    state text,
    taxonomy_id bigint,
    tags jsonb,
    materials jsonb,
    num_favorers integer,
    shipping_profile_id bigint,
    return_policy_id bigint,
    shop_section_id bigint,
    last_synced_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT listings_state_check CHECK ((state = ANY (ARRAY['active'::text, 'inactive'::text, 'draft'::text, 'expired'::text, 'sold_out'::text])))
);


ALTER TABLE podsypro_v03serkan.listings OWNER TO podsypro_v03serkan;

--
-- Name: market_snapshots; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.market_snapshots (
    id uuid NOT NULL,
    taxonomy_id bigint NOT NULL,
    snapshot_date date NOT NULL,
    sample_size integer,
    price_histogram jsonb,
    unique_seller_count integer,
    opportunity_score numeric(5,2)
);


ALTER TABLE podsypro_v03serkan.market_snapshots OWNER TO podsypro_v03serkan;

--
-- Name: news_feed_items; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.news_feed_items (
    id uuid NOT NULL,
    source text DEFAULT 'twitter'::text NOT NULL,
    source_account text,
    content_summary text NOT NULL,
    original_url text,
    published_at timestamp with time zone,
    category text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT news_feed_items_category_check CHECK ((category = ANY (ARRAY['etsy_policy'::text, 'pod_provider'::text, 'genel'::text])))
);


ALTER TABLE podsypro_v03serkan.news_feed_items OWNER TO podsypro_v03serkan;

--
-- Name: pinterest_snapshots; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.pinterest_snapshots (
    id uuid NOT NULL,
    keyword_or_tag text NOT NULL,
    snapshot_date date NOT NULL,
    pin_count integer,
    engagement_score numeric(10,2)
);


ALTER TABLE podsypro_v03serkan.pinterest_snapshots OWNER TO podsypro_v03serkan;

--
-- Name: plan_limits; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.plan_limits (
    id uuid NOT NULL,
    tier text NOT NULL,
    competitor_tracking_limit integer NOT NULL,
    listing_analysis_daily_limit integer NOT NULL,
    clone_studio_monthly_limit integer NOT NULL,
    market_analysis_access boolean DEFAULT false NOT NULL,
    CONSTRAINT plan_limits_tier_check CHECK ((tier = ANY (ARRAY['FREE'::text, 'PRO'::text, 'AGENCY'::text])))
);


ALTER TABLE podsypro_v03serkan.plan_limits OWNER TO podsypro_v03serkan;

--
-- Name: pod_providers; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.pod_providers (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    provider text NOT NULL,
    api_key text NOT NULL,
    connected_at timestamp with time zone DEFAULT now() NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    CONSTRAINT pod_providers_provider_check CHECK ((provider = ANY (ARRAY['printify'::text, 'printful'::text, 'gooten'::text])))
);


ALTER TABLE podsypro_v03serkan.pod_providers OWNER TO podsypro_v03serkan;

--
-- Name: pricing_config; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.pricing_config (
    id uuid NOT NULL,
    key text NOT NULL,
    value numeric(10,4) NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE podsypro_v03serkan.pricing_config OWNER TO podsypro_v03serkan;

--
-- Name: product_blueprints; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.product_blueprints (
    id uuid NOT NULL,
    provider_id uuid NOT NULL,
    provider_blueprint_id text NOT NULL,
    name text NOT NULL,
    print_areas jsonb,
    variant_options jsonb,
    base_cost jsonb,
    last_synced_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE podsypro_v03serkan.product_blueprints OWNER TO podsypro_v03serkan;

--
-- Name: publish_jobs; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.publish_jobs (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    shop_id uuid NOT NULL,
    source_listing_id bigint,
    status text DEFAULT 'PENDING'::text NOT NULL,
    etsy_listing_id bigint,
    error_message text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT publish_jobs_status_check CHECK ((status = ANY (ARRAY['PENDING'::text, 'DRAFT_CREATED'::text, 'INVENTORY_SET'::text, 'IMAGES_UPLOADED'::text, 'ACTIVATED'::text, 'FAILED_AT_DRAFT'::text, 'FAILED_AT_INVENTORY'::text, 'FAILED_AT_IMAGES'::text, 'FAILED_AT_ACTIVATION'::text])))
);


ALTER TABLE podsypro_v03serkan.publish_jobs OWNER TO podsypro_v03serkan;

--
-- Name: receipts; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.receipts (
    id uuid NOT NULL,
    etsy_receipt_id bigint NOT NULL,
    shop_id uuid NOT NULL,
    status text,
    grandtotal_amount numeric(10,2),
    currency text,
    create_timestamp timestamp with time zone,
    is_paid boolean,
    is_shipped boolean,
    last_synced_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE podsypro_v03serkan.receipts OWNER TO podsypro_v03serkan;

--
-- Name: reviews; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.reviews (
    id uuid NOT NULL,
    etsy_review_id bigint NOT NULL,
    shop_id uuid NOT NULL,
    listing_id uuid,
    rating smallint,
    review_text text,
    create_timestamp timestamp with time zone
);


ALTER TABLE podsypro_v03serkan.reviews OWNER TO podsypro_v03serkan;

--
-- Name: seasonal_events; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.seasonal_events (
    id uuid NOT NULL,
    name text NOT NULL,
    date_rule text NOT NULL,
    relevant_taxonomy_ids jsonb,
    relevant_tags jsonb,
    lead_time_days integer DEFAULT 21 NOT NULL
);


ALTER TABLE podsypro_v03serkan.seasonal_events OWNER TO podsypro_v03serkan;

--
-- Name: shops; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.shops (
    id uuid NOT NULL,
    user_id uuid,
    etsy_shop_id bigint NOT NULL,
    etsy_user_id text,
    shop_name text NOT NULL,
    is_own_shop boolean DEFAULT false NOT NULL,
    listing_active_count integer,
    review_count integer,
    review_average numeric(3,2),
    transaction_sold_count integer,
    create_date timestamp with time zone,
    subscription_tier text DEFAULT 'NONE'::text NOT NULL,
    subscription_expires_at timestamp with time zone,
    subscription_source text,
    quota_overrides jsonb,
    etsy_connection_status text DEFAULT 'CONNECTED'::text NOT NULL,
    last_synced_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    access_token text,
    refresh_token text,
    CONSTRAINT shops_etsy_connection_status_check CHECK ((etsy_connection_status = ANY (ARRAY['CONNECTED'::text, 'NEEDS_REAUTH'::text]))),
    CONSTRAINT shops_subscription_source_check CHECK ((subscription_source = ANY (ARRAY['MANUAL_TRANSFER'::text, 'MANUAL_OTHER'::text]))),
    CONSTRAINT shops_subscription_tier_check CHECK ((subscription_tier = ANY (ARRAY['NONE'::text, 'FREE'::text, 'PRO'::text, 'AGENCY'::text])))
);


ALTER TABLE podsypro_v03serkan.shops OWNER TO podsypro_v03serkan;

--
-- Name: subscription_requests; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.subscription_requests (
    id uuid NOT NULL,
    shop_id uuid NOT NULL,
    user_email text NOT NULL,
    requested_at timestamp with time zone DEFAULT now() NOT NULL,
    plan_requested text NOT NULL,
    amount numeric(10,2),
    currency text,
    status text DEFAULT 'PENDING'::text NOT NULL,
    admin_note text,
    approved_by text,
    approved_at timestamp with time zone,
    CONSTRAINT subscription_requests_plan_requested_check CHECK ((plan_requested = ANY (ARRAY['FREE'::text, 'PRO'::text, 'AGENCY'::text]))),
    CONSTRAINT subscription_requests_status_check CHECK ((status = ANY (ARRAY['PENDING'::text, 'APPROVED'::text, 'REJECTED'::text])))
);


ALTER TABLE podsypro_v03serkan.subscription_requests OWNER TO podsypro_v03serkan;

--
-- Name: tag_snapshots; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.tag_snapshots (
    id uuid NOT NULL,
    tag text NOT NULL,
    snapshot_date date NOT NULL,
    avg_price numeric(10,2),
    total_favorites integer,
    listing_count integer,
    related_tags jsonb,
    taxonomy_distribution jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE podsypro_v03serkan.tag_snapshots OWNER TO podsypro_v03serkan;

--
-- Name: taxonomy_cache; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.taxonomy_cache (
    id uuid NOT NULL,
    etsy_taxonomy_id bigint NOT NULL,
    level integer,
    name text NOT NULL,
    parent_id bigint,
    full_path jsonb,
    last_synced_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE podsypro_v03serkan.taxonomy_cache OWNER TO podsypro_v03serkan;

--
-- Name: transactions; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.transactions (
    id uuid NOT NULL,
    etsy_transaction_id bigint NOT NULL,
    receipt_id uuid NOT NULL,
    listing_id uuid,
    quantity integer,
    price_amount numeric(10,2),
    sku text,
    variations jsonb
);


ALTER TABLE podsypro_v03serkan.transactions OWNER TO podsypro_v03serkan;

--
-- Name: trend_google_snapshots; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.trend_google_snapshots (
    id uuid NOT NULL,
    keyword text NOT NULL,
    snapshot_date date NOT NULL,
    interest_score smallint,
    related_queries jsonb
);


ALTER TABLE podsypro_v03serkan.trend_google_snapshots OWNER TO podsypro_v03serkan;

--
-- Name: trend_snapshots; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.trend_snapshots (
    id uuid NOT NULL,
    tag_or_taxonomy_id text NOT NULL,
    snapshot_date date NOT NULL,
    avg_price numeric(10,2),
    total_favorites integer,
    listing_count integer
);


ALTER TABLE podsypro_v03serkan.trend_snapshots OWNER TO podsypro_v03serkan;

--
-- Name: users; Type: TABLE; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TABLE podsypro_v03serkan.users (
    id uuid NOT NULL,
    etsy_user_id text NOT NULL,
    email text,
    name text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    last_login_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE podsypro_v03serkan.users OWNER TO podsypro_v03serkan;

--
-- Data for Name: ads_snapshots; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.ads_snapshots (id, shop_id, listing_id, snapshot_date, spend, clicks, views, orders_from_ads, revenue_from_ads, roas, source, captured_at) FROM stdin;
\.


--
-- Data for Name: competitor_sales_activity; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.competitor_sales_activity (id, listing_id, shop_id, sold_signal_type, sold_quantity, raw_text, source, captured_at) FROM stdin;
\.


--
-- Data for Name: competitor_snapshots; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.competitor_snapshots (id, shop_id, snapshot_date, listing_active_count, review_count, transaction_sold_count) FROM stdin;
\.


--
-- Data for Name: competitor_watchlist; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.competitor_watchlist (id, owner_shop_id, competitor_shop_id, added_at, is_active) FROM stdin;
\.


--
-- Data for Name: extension_action_log; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.extension_action_log (id, shop_id, user_id, action_type, target_listing_id, payload, status, error_message, created_at, processed_at) FROM stdin;
\.


--
-- Data for Name: fulfillment_orders; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.fulfillment_orders (id, receipt_id, provider_id, provider_order_id, status, tracking_number, tracking_carrier, tracking_url, error_message, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: ledger_entries; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.ledger_entries (id, shop_id, amount, currency, description, balance, create_timestamp) FROM stdin;
\.


--
-- Data for Name: listing_inventory; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.listing_inventory (id, listing_id, etsy_product_id, sku, property_values, offerings, last_synced_at) FROM stdin;
\.


--
-- Data for Name: listing_provider_mapping; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.listing_provider_mapping (id, listing_id, provider_id, blueprint_id, provider_product_id, variant_mapping) FROM stdin;
\.


--
-- Data for Name: listings; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.listings (id, etsy_listing_id, shop_id, title, description, price_amount, price_currency, state, taxonomy_id, tags, materials, num_favorers, shipping_profile_id, return_policy_id, shop_section_id, last_synced_at, created_at, updated_at) FROM stdin;
3d701a06-62ff-4500-b6ed-b8e135327eec	4311809116	7fd57058-6a4a-401f-9959-20fa60f14e38	Custom Vintage Movie Ticket Stub Poster, Personalised Film Lover, Gift film fans, Date Night, Blockbuster Kids Decor, Birthday Anniversary	\N	21.99	GBP	active	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-14 18:07:00.293-04	2026-10-14 18:07:00.293-04
5eaa1032-b3c2-4bf5-a997-31b154c9b576	1889176765	7fd57058-6a4a-401f-9959-20fa60f14e38	Custom Luggage Tag Poster, Vintage Airport Tag Wall Art Print, Birthday Anniversary Gift, Travel lover Present, Traveller City Personalized	\N	21.99	GBP	active	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-15 07:19:38.548-04	2026-10-15 07:19:38.548-04
ee24b738-976a-4d5a-9f2e-0f02974631c0	4521085769	754221c4-4481-4d7f-877a-ab393a8d5916	Olivia Rodrigo Inspired Album Poster Bundle, Sour, Guts, Printable Wall Art, Minimalist Music Decor	\N	15.73	USD	active	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-15 07:20:34.091-04	2026-10-15 07:20:34.091-04
0ac075ce-986d-49e7-ade1-86f05d97d463	4528123011	754221c4-4481-4d7f-877a-ab393a8d5916	Heated Rivalry Mega Poster Pack: 40 Digital Poster Ilya Rozanov, Shane Hollander - Connor & Hudson	\N	15.73	USD	active	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-15 07:21:19.775-04	2026-10-15 07:21:19.775-04
524803c2-53c3-42f0-86b0-ebb34044038e	4572617943	998ac1a7-dde5-45c5-b6d7-31ecbe0de732	Heated Rivalry Printable Poster | Lucky, The Luckiest Wall Art | JPG & PDF	\N	450.00	INR	active	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-15 07:21:57.745-04	2026-10-15 03:22:14.876211-04
de58e00b-382e-44d5-ab44-758e4026b58c	4444618169	6e324d48-bc87-44c0-8968-2f45cc6106c6	5x7 Ilya Rosanov Art Print	\N	11.25	USD	active	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-15 07:22:24.1-04	2026-10-15 07:22:24.1-04
8bbf5585-b6b2-41cb-897c-3fe59aa67aba	4454865385	9c3340f8-88b9-4f64-9c0e-5952000d00d7	HEATED RIVALRY - Connor Storrie and Hudson Williams Poster	\N	14.99	USD	active	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-15 07:22:49.285-04	2026-10-15 07:22:49.285-04
f26e8d4b-450f-4af2-9334-b594d31a0fcb	4473495858	cceb21be-78b8-4544-8f7b-fc51958ad6f0	Shower Karaoke VIP Access Print, Retro Blue Green Striped Ticket Decor	\N	13.00	EUR	active	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-16 13:57:40.038-04	2026-10-16 13:57:40.038-04
87d9ad42-f254-417e-9d0f-d2155f75c068	4562970949	a2265ba9-ce90-473f-b6a7-4e7b4cae4392	Heated Rivalry 2027 Calender - Ilya Rozanov & Shane Hollander Calendar- Hockey Romance Calendar	\N	27.99	USD	active	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-15 07:23:10.819-04	2026-10-16 10:05:17.824787-04
e643141c-395e-4e7c-98a7-09cfa7bee5ee	4539454008	f91a3304-a817-42d4-bfd0-f17882fa869d	Personalized Social Media Award Plaque | Custom Gamer Gift for YouTuber, Streamer, Influencer, Content Creator	\N	23.90	EUR	active	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-16 16:40:05.166-04	2026-10-16 12:50:32.467171-04
7c364084-991e-40bc-90b4-105d89e27fc5	4528865810	324b6b42-e768-47af-9792-8b079ec89a5c	Custom Dog Reading in Bed Painting, Personalized Pet Portrait From Photo	\N	12.50	EUR	active	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-19 19:28:33.568-04	2026-10-19 19:28:33.568-04
2ab0a884-2db1-4d46-82b0-8dc616d629a2	1724114981	8e4d9d9d-54ed-471c-b30d-fdd646b2922b	Custom Pet Portrait Painting Canvas, Renaissance Dog Portrait from Photo, Royal Pet King Portrait Painting Digital Art, Portrait Art Design	\N	21.84	EUR	active	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-19 19:29:08.349-04	2026-10-19 19:29:08.349-04
2d7fe1e1-019b-43e8-a0a7-2127262afb46	712584394	4f298112-5e01-4d23-8b67-806229203b67	Custom Pet Portrait | Dog Portrait | Cat Portrait | Portrait from Photo | Peekaboo Pet | Pet Memorial Gift | Pet Art | Pet Art Print	\N	54.99	USD	active	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-19 19:31:58.869-04	2026-10-19 19:31:58.869-04
74ba2795-682d-4461-bc0e-273b33241d74	4581900428	7e1ad2be-b9ec-4e25-987a-5ed627048c4b	Custom 2D Cartoon Video | Personalized Animated Story (Up to 20 Seconds)	\N	425.00	CAD	active	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-29 16:27:45.175-04	2026-10-29 12:36:18.423854-04
d9687fab-e181-4d00-bdb2-c249b389e745	4569470811	ad312430-ad53-4926-8214-6aaa0052e016	AI Short Film Factory PRO | Video Prompts & 12-Step Workflow | Seedance, Kling, Veo | Digital Download	\N	4.50	EUR	active	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-29 19:16:02.651-04	2026-10-29 19:16:02.651-04
efdedba9-a909-41d6-92f0-1e2943b68aa8	4555233885	8e7749b5-c81f-4701-976e-27fbc19643e2	AI Video Prompts, AI Video Creation Prompts, AI Video Generator, Content Creator Prompts, Social Media Video Ideas, Digital Download	\N	9.96	USD	active	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-29 19:16:10.256-04	2026-10-29 19:16:10.256-04
87b4e68f-2722-49b6-a7cf-942f2b8051d8	4541190013	7eb6be5f-b63f-4051-a8da-b997e8fdafa7	2100+ AI Fruits Drama Reels Bundle | Story Videos, Social Media Content | Instant Digital Download	\N	7.38	USD	active	\N	\N	\N	\N	\N	\N	\N	\N	2026-10-29 19:16:19.035-04	2026-10-29 19:16:19.035-04
\.


--
-- Data for Name: market_snapshots; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.market_snapshots (id, taxonomy_id, snapshot_date, sample_size, price_histogram, unique_seller_count, opportunity_score) FROM stdin;
\.


--
-- Data for Name: news_feed_items; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.news_feed_items (id, source, source_account, content_summary, original_url, published_at, category, created_at) FROM stdin;
\.


--
-- Data for Name: pinterest_snapshots; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.pinterest_snapshots (id, keyword_or_tag, snapshot_date, pin_count, engagement_score) FROM stdin;
\.


--
-- Data for Name: plan_limits; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.plan_limits (id, tier, competitor_tracking_limit, listing_analysis_daily_limit, clone_studio_monthly_limit, market_analysis_access) FROM stdin;
\.


--
-- Data for Name: pod_providers; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.pod_providers (id, user_id, provider, api_key, connected_at, is_active) FROM stdin;
\.


--
-- Data for Name: pricing_config; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.pricing_config (id, key, value, updated_at) FROM stdin;
11111111-1111-1111-1111-111111111111	etsy_transaction_fee_pct	0.0650	2026-07-25 02:04:50.955991-04
22222222-2222-2222-2222-222222222222	etsy_listing_fee_usd	0.2000	2026-07-25 02:04:50.955991-04
33333333-3333-3333-3333-333333333333	payment_processing_pct	0.0300	2026-07-25 02:04:50.955991-04
44444444-4444-4444-4444-444444444444	payment_processing_fixed_usd	0.2500	2026-07-25 02:04:50.955991-04
55555555-5555-5555-5555-555555555555	offsite_ads_threshold_usd	10000.0000	2026-07-25 02:04:50.955991-04
66666666-6666-6666-6666-666666666666	offsite_ads_pct	0.1500	2026-07-25 02:04:50.955991-04
\.


--
-- Data for Name: product_blueprints; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.product_blueprints (id, provider_id, provider_blueprint_id, name, print_areas, variant_options, base_cost, last_synced_at) FROM stdin;
\.


--
-- Data for Name: publish_jobs; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.publish_jobs (id, user_id, shop_id, source_listing_id, status, etsy_listing_id, error_message, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: receipts; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.receipts (id, etsy_receipt_id, shop_id, status, grandtotal_amount, currency, create_timestamp, is_paid, is_shipped, last_synced_at) FROM stdin;
95e38985-2bdc-427c-b96d-8157f284fb1b	4141873241	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	9.99	USD	2026-08-11 03:59:03-04	t	t	2026-10-14 17:45:39.116-04
037dea53-844a-467f-9116-20e833dec908	4141269126	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	60.10	USD	2026-08-11 00:22:03-04	t	t	2026-10-14 17:45:39.124-04
ea934fdc-3e90-47bf-93e2-ff6b956ba099	4140677618	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	11.89	USD	2026-08-10 13:28:03-04	t	t	2026-10-14 17:45:39.132-04
1a15f262-1450-48cc-9ae1-4e5d10bad500	4133517153	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	221.58	USD	2026-08-02 13:07:19-04	t	t	2026-10-14 17:45:39.137-04
dc4d3c7c-3b62-484a-87a3-2b01590c0258	4131393988	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	4.88	USD	2026-07-31 17:08:48-04	t	t	2026-10-14 17:45:39.145-04
8dc70aaf-85a9-4cd2-8665-3d76c7a7478d	4131005666	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	29.99	USD	2026-07-31 06:20:36-04	t	t	2026-10-14 17:45:39.154-04
0fbac0ef-a180-4e67-99ee-00e2ccb1a4f0	4130759415	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	2.00	USD	2026-07-30 10:34:01-04	t	t	2026-10-14 17:45:39.166-04
1ab5386c-72ba-4a82-94d6-a57670446cfb	4130471489	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	36.24	USD	2026-07-30 00:02:55-04	t	t	2026-10-14 17:45:39.17-04
b326d1ce-fb3e-47ee-9876-32e371d75d5b	4130064221	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	39.75	USD	2026-07-29 16:10:54-04	t	t	2026-10-14 17:45:39.181-04
3835e6ad-5630-4d30-ba62-5f87835d8ce4	4128345570	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	36.90	USD	2026-07-28 13:37:37-04	t	t	2026-10-14 17:45:39.189-04
eaf7fb60-c938-4cf4-9b94-c92b89ec0a23	4127659484	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	58.92	USD	2026-07-27 18:51:06-04	t	t	2026-10-14 17:45:39.196-04
4119af8d-d451-4f01-8409-8fc0a291761c	4127942537	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	7.19	USD	2026-07-27 06:33:30-04	t	t	2026-10-14 17:45:39.209-04
f7e612b6-d9d2-404a-8888-642b2e225ff0	4126862864	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	57.39	USD	2026-07-26 21:55:09-04	t	t	2026-10-14 17:45:39.216-04
9dc0ca4d-3228-4561-b477-1944219eab59	4125976716	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	38.33	USD	2026-07-25 22:14:31-04	t	t	2026-10-14 17:45:39.222-04
35ff8aeb-2dac-42f7-a62c-fa25de2c6575	4125780854	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	4.79	USD	2026-07-25 18:33:24-04	t	t	2026-10-14 17:45:39.229-04
0a759eba-266c-485c-874b-59295dfcfeb8	4125757422	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	4.79	USD	2026-07-25 18:07:36-04	t	t	2026-10-14 17:45:39.236-04
2309b707-2e4c-4d3b-95f6-bac2f5f9792c	4122939460	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	5.99	USD	2026-07-22 17:32:25-04	t	t	2026-10-14 17:45:39.242-04
2b9c3ae8-bb57-4769-bdc3-99601f769e1b	4118889185	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	2.65	USD	2026-07-16 20:56:17-04	t	t	2026-10-14 17:45:39.249-04
e7ed1827-025a-4be5-a93e-6949cf4e2a16	4117087878	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	47303.00	IDR	2026-07-16 10:17:49-04	t	t	2026-10-14 17:45:39.254-04
bff45c76-7091-4a1b-b9c2-ed92bdd203ea	4116924340	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	634066.00	IDR	2026-07-16 02:41:11-04	t	t	2026-10-14 17:45:39.261-04
69d5577e-a4cc-4f54-88d2-540db97f8dd8	4117357927	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	54725.00	IDR	2026-07-15 04:50:49-04	t	t	2026-10-14 17:45:39.27-04
2a0fe07b-ebc1-406e-83fa-c7f3330428ea	4115578858	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	39750.00	IDR	2026-07-14 16:53:52-04	t	t	2026-10-14 17:45:39.277-04
a1d31818-3ee2-476c-82eb-ee7d9e92601d	4106708024	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	986062.00	IDR	2026-07-04 23:26:04-04	t	t	2026-10-14 17:45:39.283-04
1964e54f-ceb9-4388-b5c5-443cfd045b18	4105350869	754221c4-4481-4d7f-877a-ab393a8d5916	Partially Refunded	620585.00	IDR	2026-07-01 10:25:44-04	t	t	2026-10-14 17:45:39.289-04
73e3a1b8-4187-4048-be5e-3876218f289f	4200752916	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	38.37	USD	2026-10-12 00:25:50-04	t	t	2026-10-14 17:45:38.738-04
60e1dfa3-35c7-415d-8cc0-aefc512b8b22	4194881787	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	17.30	USD	2026-10-08 10:26:57-04	t	t	2026-10-14 17:45:38.777-04
013851ea-2b99-4266-8d26-b87001428831	4193324470	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	9.34	USD	2026-10-04 14:00:01-04	t	t	2026-10-14 17:45:38.806-04
1ccb4763-3b45-4d58-bef8-ef380114fd10	4188414447	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	25.95	USD	2026-10-01 03:35:47-04	t	t	2026-10-14 17:45:38.825-04
02a5e974-883e-481e-be62-d2c87fc2d446	4183052704	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	7.86	USD	2026-09-23 15:40:40-04	t	t	2026-10-14 17:45:38.847-04
738657a0-1171-4443-b3aa-4b9ac5dca55d	4181623566	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	7.86	USD	2026-09-21 23:09:36-04	t	t	2026-10-14 17:45:38.854-04
2ac80ace-2ecb-498b-a44b-1e133902d34c	4178126837	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	8.33	USD	2026-09-19 23:26:06-04	t	t	2026-10-14 17:45:38.86-04
2d7f1730-2caa-461d-9ceb-6518d5ac1377	4177433261	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	226.76	USD	2026-09-19 05:55:07-04	t	t	2026-10-14 17:45:38.866-04
31aeb134-dae3-4d34-a8c9-c58d3dabce6b	4178804838	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	44.00	USD	2026-09-18 23:27:52-04	t	t	2026-10-14 17:45:38.904-04
843e429e-e54e-4f9b-9705-b7e288e7f48b	4177959844	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	36.54	USD	2026-09-18 01:05:45-04	t	t	2026-10-14 17:45:38.916-04
24b8b320-bccf-4700-8dbc-c089477266a5	4175098617	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	9.03	USD	2026-09-16 16:30:19-04	t	t	2026-10-14 17:45:38.926-04
518ca106-8af4-4bb1-9a9e-b45f74193412	4176314756	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	8.65	USD	2026-09-16 06:37:33-04	t	t	2026-10-14 17:45:38.934-04
e31212fe-6df3-4be3-8fd5-28768112a43f	4174658073	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	40.20	USD	2026-09-16 01:41:05-04	t	t	2026-10-14 17:45:38.941-04
af2572ea-b584-43e3-b74f-192ec00b4176	4172472726	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	9.35	USD	2026-09-12 11:59:17-04	t	t	2026-10-14 17:45:38.949-04
ee59de6b-cf52-420e-97f8-c811c27bd6b3	4169302703	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	7.86	USD	2026-09-10 03:14:18-04	t	t	2026-10-14 17:45:38.956-04
5c842834-1a1a-48a2-8476-6148430374c1	4168355308	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	2.65	USD	2026-09-08 00:19:36-04	t	t	2026-10-14 17:45:38.961-04
5fae346a-b531-490d-9c2b-76e51e882b36	4167147859	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	2.50	USD	2026-09-07 20:15:03-04	t	t	2026-10-14 17:45:38.968-04
d5c0a9dc-e149-4b89-b425-da479bdab69d	4166625544	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	2.00	USD	2026-09-06 12:30:19-04	t	t	2026-10-14 17:45:38.974-04
8bae3cb0-f979-4208-898f-3e0e43b2bdb4	4165771927	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	2.50	USD	2026-09-06 10:52:35-04	t	t	2026-10-14 17:45:38.982-04
0b1e877b-2019-4ab3-b3e8-a21c0d21ee53	4164036173	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	4.99	USD	2026-09-04 12:53:37-04	t	t	2026-10-14 17:45:38.986-04
986befaa-fad6-4deb-bea8-187899e84545	4163741270	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	6.04	USD	2026-09-03 12:28:36-04	t	t	2026-10-14 17:45:38.992-04
c14f2fde-4f99-4a51-8f71-6222fbfc7069	4161776109	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	7.72	USD	2026-09-01 22:00:37-04	t	t	2026-10-14 17:45:39.001-04
d2f5e7fd-1b5e-41e7-b0f8-0be9a6765f8c	4158293405	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	42.61	USD	2026-08-29 10:24:14-04	t	t	2026-10-14 17:45:39.031-04
2f5d2063-7fb7-4309-8ea0-37caccc6abce	4157042775	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	6.49	USD	2026-08-27 23:17:11-04	t	t	2026-10-14 17:45:39.046-04
f095c5d2-304e-4c11-bf30-afdb2b0bd29c	4156400824	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	8.32	USD	2026-08-26 18:42:32-04	t	t	2026-10-14 17:45:39.055-04
669a0d91-3378-4f54-b87a-cb7ede7d845c	4153586211	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	8.32	USD	2026-08-24 05:50:34-04	t	t	2026-10-14 17:45:39.062-04
ce4c5724-09df-4374-9984-28f74ab894d2	4151259899	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	38.14	USD	2026-08-21 16:13:38-04	t	t	2026-10-14 17:45:39.066-04
bb704fb1-9964-48fc-aba0-36e2b69e160a	4149802435	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	11.19	USD	2026-08-19 22:34:47-04	t	t	2026-10-14 17:45:39.076-04
abfa3ef2-092e-405c-8fac-65e84248a372	4149467589	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	8.39	USD	2026-08-19 16:19:15-04	t	t	2026-10-14 17:45:39.088-04
1dca7617-ea48-4ceb-8c00-bdf8957c7532	4148523890	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	42.19	USD	2026-08-18 14:59:25-04	t	t	2026-10-14 17:45:39.093-04
4263651c-7f5c-4cfe-b1cb-00d072920dc9	4148268224	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	39.87	USD	2026-08-18 05:49:29-04	t	t	2026-10-14 17:45:39.103-04
a23d56a4-b942-41ff-b385-39c619996da3	4146981367	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	7.99	USD	2026-08-16 21:26:04-04	t	t	2026-10-14 17:45:39.11-04
78a7e572-e689-4223-8073-a81eda9d12c0	4101150340	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	679539.00	IDR	2026-06-28 22:15:17-04	t	t	2026-10-14 17:45:39.295-04
19e849ca-18ae-400f-895c-13c11a5d3a8e	4099693724	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	1009012.00	IDR	2026-06-27 08:26:02-04	t	t	2026-10-14 17:45:39.303-04
1766b56e-2a89-49e4-b130-b34213cf3cc9	4101850055	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	698772.00	IDR	2026-06-27 06:41:08-04	t	t	2026-10-14 17:45:39.311-04
f40cceed-1760-41c7-83a2-eb8dd4e17ef1	4099063714	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	88953.00	IDR	2026-06-26 15:20:39-04	t	t	2026-10-14 17:45:39.32-04
8a862716-e9f8-4583-841d-96c1cdc78922	4098924922	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	60198.00	IDR	2026-06-26 11:54:02-04	t	t	2026-10-14 17:45:39.338-04
ac0ec2ec-3617-4d01-b9dc-f56ba0f8c375	4100547765	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	29700.00	IDR	2026-06-25 16:51:56-04	t	t	2026-10-14 17:45:39.346-04
88759de7-f864-498d-9cd3-cdbc0a57ffcb	4097928000	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	29453.00	IDR	2026-06-25 04:23:33-04	t	t	2026-10-14 17:45:39.356-04
26a3668a-1e5c-41f7-a5d3-1beebbc22afc	4099026489	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	29700.00	IDR	2026-06-23 18:40:30-04	t	t	2026-10-14 17:45:39.364-04
e44b27dd-b7b1-4d27-aea6-959b84f6a4fb	4095289558	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	138000.00	IDR	2026-06-22 03:24:28-04	t	t	2026-10-14 17:45:39.372-04
5bf07748-3888-49b1-8846-85a07775aa76	4090452720	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	682888.00	IDR	2026-06-16 21:44:12-04	t	t	2026-10-14 17:45:39.378-04
6f3c2154-721f-48be-9a84-942c2d9742dc	4089663102	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	661281.00	IDR	2026-06-16 02:35:56-04	t	t	2026-10-14 17:45:39.384-04
e1bcf540-c5c9-4dda-ab14-107aad1df8fd	4090074919	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	1038423.00	IDR	2026-06-13 14:02:29-04	t	t	2026-10-14 17:45:39.389-04
19e06c07-df0e-4199-b528-53f436302f92	4089042291	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	1145247.00	IDR	2026-06-12 08:43:19-04	t	t	2026-10-14 17:45:39.395-04
601d0db9-8017-4e9e-9f76-3c88f730a8a2	4080319366	754221c4-4481-4d7f-877a-ab393a8d5916	Completed	3.99	USD	2026-06-07 00:10:04-04	t	t	2026-10-14 17:45:39.407-04
\.


--
-- Data for Name: reviews; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.reviews (id, etsy_review_id, shop_id, listing_id, rating, review_text, create_timestamp) FROM stdin;
85a189eb-3e64-47d6-886e-16fda0b5f7fd	5219367264	754221c4-4481-4d7f-877a-ab393a8d5916	\N	5	These posters were perfect for my Heated Rivalry cottage weekend with my loon friends! The download process was smooth and the images were great quality, looked amazing when printed.	2026-09-29 18:06:18-04
e4ceb7c4-5996-4058-8123-31fb6a9292b8	5163626509	754221c4-4481-4d7f-877a-ab393a8d5916	\N	5	Great pics to add to my office wall!	2026-09-27 17:13:59-04
d5aaf72b-6c0c-407a-8478-5d3b80f687a5	5131648911	754221c4-4481-4d7f-877a-ab393a8d5916	\N	4	Very nice, customer service was excellent.	2026-09-27 17:12:49-04
cd91aa67-1a94-4713-abf6-459882cd6d0d	5187297727	754221c4-4481-4d7f-877a-ab393a8d5916	\N	5	Great article ! The download was easy, and the images are perfect ! 👌🏽	2026-09-08 19:00:10-04
ae7d8b9a-f6fb-4f3b-abf2-865c09a6cb6d	5208329188	754221c4-4481-4d7f-877a-ab393a8d5916	\N	5	nice quality and good defnition ,	2026-09-07 21:48:20-04
d338941d-a61a-45bf-9722-03ae49331f5e	5155976542	754221c4-4481-4d7f-877a-ab393a8d5916	\N	5	I&#39;m super satisfied with the final product. The customer service was very professional and diligent.	2026-08-12 18:55:05-04
13bdd804-fe0b-4e5c-b7dc-17a6d16b9ee3	5158294776	754221c4-4481-4d7f-877a-ab393a8d5916	\N	5	The poster came just as described and the craft was amazing! I was very impressed and excited by the quality of this item. I would definitely recommend buying items from this seller!	2026-08-09 02:45:36-04
f4d4d03e-66c5-4492-bc93-d04b2813cae5	5159736803	754221c4-4481-4d7f-877a-ab393a8d5916	\N	5	Leider ist es durch Mr. Trumps Zoll für mich sehr teuer geworden. Ich liebe dieses Poster 💖 Vielen Dank und beste Grüße	2026-08-05 12:41:55-04
917c0cbd-ffb4-4aa4-be96-f6134616eede	5165123775	754221c4-4481-4d7f-877a-ab393a8d5916	\N	5	Easy to download, great print! Thank you!	2026-08-01 16:21:11-04
c7868830-5081-46ef-9600-6ca2a6ccce70	5165123777	754221c4-4481-4d7f-877a-ab393a8d5916	\N	5	Always love having some Harry Styles are on my wall! Easy to download, thanks!	2026-08-01 16:16:03-04
ff573e89-c6c1-4b17-951c-a2f493a3377b	5101638734	754221c4-4481-4d7f-877a-ab393a8d5916	\N	5	The poster looks great and is of good quality!	2026-07-14 07:31:26-04
\.


--
-- Data for Name: seasonal_events; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.seasonal_events (id, name, date_rule, relevant_taxonomy_ids, relevant_tags, lead_time_days) FROM stdin;
\.


--
-- Data for Name: shops; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.shops (id, user_id, etsy_shop_id, etsy_user_id, shop_name, is_own_shop, listing_active_count, review_count, review_average, transaction_sold_count, create_date, subscription_tier, subscription_expires_at, subscription_source, quota_overrides, etsy_connection_status, last_synced_at, created_at, updated_at, access_token, refresh_token) FROM stdin;
998ac1a7-dde5-45c5-b6d7-31ecbe0de732	5469b7d4-ecd3-4edc-bfad-dfa70db90e93	66840061	\N	cawpcore	f	\N	\N	\N	\N	\N	NONE	\N	\N	\N	CONNECTED	\N	2026-10-15 07:21:57.74-04	2026-10-15 03:22:14.872666-04	\N	\N
6e324d48-bc87-44c0-8968-2f45cc6106c6	5469b7d4-ecd3-4edc-bfad-dfa70db90e93	28618294	\N	Ashokanspring	f	\N	\N	\N	\N	\N	NONE	\N	\N	\N	CONNECTED	\N	2026-10-15 07:22:24.096-04	2026-10-15 07:22:24.096-04	\N	\N
9c3340f8-88b9-4f64-9c0e-5952000d00d7	5469b7d4-ecd3-4edc-bfad-dfa70db90e93	62208120	\N	ThaNascimentoStore	f	\N	\N	\N	\N	\N	NONE	\N	\N	\N	CONNECTED	\N	2026-10-15 07:22:49.281-04	2026-10-15 07:22:49.281-04	\N	\N
7fd57058-6a4a-401f-9959-20fa60f14e38	5469b7d4-ecd3-4edc-bfad-dfa70db90e93	40205066	\N	SubtlyPrints	f	\N	\N	\N	\N	\N	NONE	\N	\N	\N	CONNECTED	\N	2026-10-14 18:07:00.289-04	2026-10-15 03:19:38.531672-04	\N	\N
cceb21be-78b8-4544-8f7b-fc51958ad6f0	5469b7d4-ecd3-4edc-bfad-dfa70db90e93	27194634	\N	VoxFeline	f	\N	\N	\N	\N	\N	NONE	\N	\N	\N	CONNECTED	\N	2026-10-16 13:57:40.03-04	2026-10-16 13:57:40.03-04	\N	\N
754221c4-4481-4d7f-877a-ab393a8d5916	5469b7d4-ecd3-4edc-bfad-dfa70db90e93	66221782	1217723709	CustomWallArtPoster	t	48	11	4.90	75	2026-05-31 16:34:45-04	NONE	\N	\N	\N	CONNECTED	2026-10-14 17:45:34.121-04	2026-10-14 17:45:33.899-04	2026-10-15 03:21:19.772078-04	1217723709.prncLhoD8YSnfKiauK8oxmUEAPJgZuE2wOoQVDmtKRqSAYMucUYlYNiKFcfh3g-vEeUvnCixYaBDFBMMdNFQFSGkn	1217723709.nMOY1PLRzjsgO-eI5dJ0iIrTxIA-UxMFL91pV0VI0ekXoGUino5s_sHqpXWHAENEOkOYv2XOqQiIjeKr1yIRhzjzk
a2265ba9-ce90-473f-b6a7-4e7b4cae4392	5469b7d4-ecd3-4edc-bfad-dfa70db90e93	41138133	\N	RetroDigitalStudio	f	\N	\N	\N	\N	\N	NONE	\N	\N	\N	CONNECTED	\N	2026-10-15 07:23:10.815-04	2026-10-16 10:05:17.821341-04	\N	\N
f91a3304-a817-42d4-bfd0-f17882fa869d	5469b7d4-ecd3-4edc-bfad-dfa70db90e93	28164210	\N	PRINTnDECOR	f	\N	\N	\N	\N	\N	NONE	\N	\N	\N	CONNECTED	\N	2026-10-16 16:40:05.156-04	2026-10-16 12:50:32.4631-04	\N	\N
324b6b42-e768-47af-9792-8b079ec89a5c	5469b7d4-ecd3-4edc-bfad-dfa70db90e93	65309700	\N	StudioElanora	f	\N	\N	\N	\N	\N	NONE	\N	\N	\N	CONNECTED	\N	2026-10-19 19:28:33.558-04	2026-10-19 19:28:33.558-04	\N	\N
8e4d9d9d-54ed-471c-b30d-fdd646b2922b	5469b7d4-ecd3-4edc-bfad-dfa70db90e93	33303477	\N	PethelangeloCo	f	\N	\N	\N	\N	\N	NONE	\N	\N	\N	CONNECTED	\N	2026-10-19 19:29:08.343-04	2026-10-19 19:29:08.343-04	\N	\N
4f298112-5e01-4d23-8b67-806229203b67	5469b7d4-ecd3-4edc-bfad-dfa70db90e93	7974117	\N	JustArtinAround	f	\N	\N	\N	\N	\N	NONE	\N	\N	\N	CONNECTED	\N	2026-10-19 19:31:58.863-04	2026-10-19 19:31:58.863-04	\N	\N
7e1ad2be-b9ec-4e25-987a-5ed627048c4b	5469b7d4-ecd3-4edc-bfad-dfa70db90e93	23238605	\N	KATCHDesignKlub	f	\N	\N	\N	\N	\N	NONE	\N	\N	\N	CONNECTED	\N	2026-10-29 16:27:45.164-04	2026-10-29 12:36:18.419784-04	\N	\N
ad312430-ad53-4926-8214-6aaa0052e016	5469b7d4-ecd3-4edc-bfad-dfa70db90e93	67873069	\N	NeuralHaus	f	\N	\N	\N	\N	\N	NONE	\N	\N	\N	CONNECTED	\N	2026-10-29 19:16:02.642-04	2026-10-29 19:16:02.642-04	\N	\N
8e7749b5-c81f-4701-976e-27fbc19643e2	5469b7d4-ecd3-4edc-bfad-dfa70db90e93	60727084	\N	RaiqaBee	f	\N	\N	\N	\N	\N	NONE	\N	\N	\N	CONNECTED	\N	2026-10-29 19:16:10.251-04	2026-10-29 19:16:10.251-04	\N	\N
7eb6be5f-b63f-4051-a8da-b997e8fdafa7	5469b7d4-ecd3-4edc-bfad-dfa70db90e93	66507143	\N	ClassDigitalStudio	f	\N	\N	\N	\N	\N	NONE	\N	\N	\N	CONNECTED	\N	2026-10-29 19:16:19.029-04	2026-10-29 19:16:19.029-04	\N	\N
\.


--
-- Data for Name: subscription_requests; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.subscription_requests (id, shop_id, user_email, requested_at, plan_requested, amount, currency, status, admin_note, approved_by, approved_at) FROM stdin;
\.


--
-- Data for Name: tag_snapshots; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.tag_snapshots (id, tag, snapshot_date, avg_price, total_favorites, listing_count, related_tags, taxonomy_distribution, created_at) FROM stdin;
\.


--
-- Data for Name: taxonomy_cache; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.taxonomy_cache (id, etsy_taxonomy_id, level, name, parent_id, full_path, last_synced_at) FROM stdin;
\.


--
-- Data for Name: transactions; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.transactions (id, etsy_transaction_id, receipt_id, listing_id, quantity, price_amount, sku, variations) FROM stdin;
6cac2d37-1c66-46ec-9aa4-3e49abe991bd	5248753201	73e3a1b8-4187-4048-be5e-3876218f289f	\N	1	50.89	\N	"[{\\"property_id\\":513,\\"value_id\\":1427288796544,\\"formatted_name\\":\\"Harry Styles Album Poster Size\\",\\"formatted_value\\":\\"8&quot; × 10&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":514,\\"value_id\\":1492084082519,\\"formatted_name\\":\\"Harry Styles Poster Design\\",\\"formatted_value\\":\\"Fine Line Light\\",\\"question_id\\":null,\\"mime_type\\":null}]"
6a3bbfc4-af12-4607-a7f1-870cbde226bb	5244487627	60e1dfa3-35c7-415d-8cc0-aefc512b8b22	\N	1	15.73	\N	"[]"
1123c943-bae4-4379-b680-2d09837a1f9f	5241052900	013851ea-2b99-4266-8d26-b87001428831	\N	1	15.73	\N	"[]"
ed2d1002-cb3a-48bd-be34-a3636c8459e4	5236832338	1ccb4763-3b45-4d58-bef8-ef380114fd10	\N	1	15.73	\N	"[{\\"property_id\\":54,\\"value_id\\":1463057242462,\\"formatted_name\\":\\"Custom Album Cover Poster Theme Option\\",\\"formatted_value\\":\\"Clean\\",\\"question_id\\":1463056273951,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"The Weeknd-House of Balloons (no track list)\\",\\"question_id\\":1463057242458,\\"mime_type\\":null}]"
d5baae91-2b9e-4695-9461-8bacf853f71e	5236265987	1ccb4763-3b45-4d58-bef8-ef380114fd10	\N	1	15.73	\N	"[{\\"property_id\\":54,\\"value_id\\":1463057242462,\\"formatted_name\\":\\"Custom Album Cover Poster Theme Option\\",\\"formatted_value\\":\\"Clean\\",\\"question_id\\":1463056273951,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"Mac Miller -The Divine Feminine (no track list)\\",\\"question_id\\":1463057242458,\\"mime_type\\":null}]"
9eaac7e9-1095-44be-b20b-867019a1cfbc	5236265985	1ccb4763-3b45-4d58-bef8-ef380114fd10	\N	1	15.73	\N	"[{\\"property_id\\":54,\\"value_id\\":1463057242462,\\"formatted_name\\":\\"Custom Album Cover Poster Theme Option\\",\\"formatted_value\\":\\"Clean\\",\\"question_id\\":1463056273951,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"Olivia Dean -The Art of Loving (Vinyl-the album cover with hues of pink on the right side, no track list)\\",\\"question_id\\":1463057242458,\\"mime_type\\":null}]"
23138299-6704-4d62-be70-077a8ec3b24f	5227444851	02a5e974-883e-481e-be62-d2c87fc2d446	\N	1	15.73	\N	"[]"
d39ade0b-97d1-482a-b875-e6eca31c8ab5	5225667005	738657a0-1171-4443-b3aa-4b9ac5dca55d	\N	1	15.73	\N	"[{\\"property_id\\":54,\\"value_id\\":1463055058374,\\"formatted_name\\":\\"Heated Rivalry Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Colorful\\",\\"question_id\\":1463055058368,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"01\\",\\"question_id\\":1463055072536,\\"mime_type\\":null}]"
d185a845-11a1-4c49-b4e9-5acd9c0223f6	5223297111	2ac80ace-2ecb-498b-a44b-1e133902d34c	\N	1	15.73	\N	"[]"
cf154e89-c750-4c36-ad43-8a569e4f5cd4	5222429263	2d7f1730-2caa-461d-9ceb-6518d5ac1377	\N	4	50.89	\N	"[{\\"property_id\\":513,\\"value_id\\":1427288796544,\\"formatted_name\\":\\"Heated Rivalry Merch Product\\",\\"formatted_value\\":\\"8&quot; × 10&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463055042298,\\"formatted_name\\":\\"Heated Rivalry Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Colorful\\",\\"question_id\\":1463055042294,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"+41 78 827 23 46\\",\\"question_id\\":1463055072734,\\"mime_type\\":null}]"
5bb52376-ae1a-430f-bab3-938aa8202b25	5222194098	31aeb134-dae3-4d34-a8c9-c58d3dabce6b	\N	1	59.75	\N	"[{\\"property_id\\":513,\\"value_id\\":1491300195533,\\"formatted_name\\":\\"Heated Rivalry Merch Product\\",\\"formatted_value\\":\\"20&quot; × 30&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463055042298,\\"formatted_name\\":\\"Heated Rivalry Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Colorful\\",\\"question_id\\":1463055042294,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"1\\",\\"question_id\\":1463055072734,\\"mime_type\\":null}]"
a4f65344-4c67-42e1-8b90-cb675ad248e0	5221121879	843e429e-e54e-4f9b-9705-b7e288e7f48b	\N	1	48.68	\N	"[{\\"property_id\\":513,\\"value_id\\":1091334597905,\\"formatted_name\\":\\"Harry Styles Album Poster Size\\",\\"formatted_value\\":\\"11&quot; × 14&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":514,\\"value_id\\":1490913391032,\\"formatted_name\\":\\"Harry Styles Poster Design\\",\\"formatted_value\\":\\"Harry Styles Light 1\\",\\"question_id\\":null,\\"mime_type\\":null}]"
24f989d6-b7b3-4130-b076-b0307c16a961	5219367264	24b8b320-bccf-4700-8dbc-c089477266a5	\N	1	15.73	\N	"[]"
ad58e99f-189c-43cb-b038-0d30483c366c	5219097123	518ca106-8af4-4bb1-9a9e-b45f74193412	\N	1	15.73	\N	"[]"
d6e8be5e-73ea-4e4f-83e1-c7981394b14e	5218922301	e31212fe-6df3-4be3-8fd5-28768112a43f	\N	1	48.68	\N	"[{\\"property_id\\":513,\\"value_id\\":1091334597905,\\"formatted_name\\":\\"Olivia Rodrigo Poster\\",\\"formatted_value\\":\\"11&quot; × 14&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463063257906,\\"formatted_name\\":\\"Olivia Rodrigo Album Cover Poster Album\\",\\"formatted_value\\":\\"You Seem Pretty ...\\",\\"question_id\\":1463063257898,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Olivia Rodrigo Album Cover Poster No\\",\\"formatted_value\\":\\"48\\",\\"question_id\\":1463061669419,\\"mime_type\\":null}]"
069e832e-a1c4-4beb-bd44-9ec374b07ac6	5214601031	af2572ea-b584-43e3-b74f-192ec00b4176	\N	1	15.73	\N	"[]"
e6f97dd5-775f-489b-a894-919bbf66c762	5212205179	ee59de6b-cf52-420e-97f8-c811c27bd6b3	\N	1	15.73	\N	"[]"
c4acbb23-79fb-4fbc-87bb-5d966f1733aa	5209760261	5c842834-1a1a-48a2-8476-6148430374c1	\N	1	9.99	\N	"[]"
352dc241-74eb-41df-90bc-d99183f6e00d	5208329188	5fae346a-b531-490d-9c2b-76e51e882b36	\N	1	9.99	\N	"[]"
31491a79-7dfd-4f37-95d7-ac060e0d5fae	5206404214	d5c0a9dc-e149-4b89-b425-da479bdab69d	\N	1	7.99	\N	"[]"
9d4e72fa-27d5-488a-a5d4-68a79a9dfac8	5206344904	8bae3cb0-f979-4208-898f-3e0e43b2bdb4	\N	1	9.99	\N	"[]"
3e998d22-ab9d-448a-a157-207baffedaca	5203936450	0b1e877b-2019-4ab3-b3e8-a21c0d21ee53	\N	1	9.99	\N	"[]"
7659f0ed-c4f2-4a6a-8ab6-62cc683da363	5202646512	986befaa-fad6-4deb-bea8-187899e84545	\N	1	9.99	\N	"[]"
9240de9a-6a04-4802-aabe-929eb3d221f0	5200824332	c14f2fde-4f99-4a51-8f71-6222fbfc7069	\N	1	9.99	\N	"[]"
3db9dfd6-05b5-4b03-b5be-c8a749c49179	5196129882	d2f5e7fd-1b5e-41e7-b0f8-0be9a6765f8c	\N	1	48.68	\N	"[{\\"property_id\\":513,\\"value_id\\":1091334597905,\\"formatted_name\\":\\"Harry Styles Album Poster Size\\",\\"formatted_value\\":\\"11&quot; × 14&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":514,\\"value_id\\":1490913391498,\\"formatted_name\\":\\"Harry Styles Poster Design\\",\\"formatted_value\\":\\"Harry Styles Color 3\\",\\"question_id\\":null,\\"mime_type\\":null}]"
f32ff272-ee7e-4835-a773-f2d288bbac65	5196763333	2f5d2063-7fb7-4309-8ea0-37caccc6abce	\N	1	9.99	\N	"[]"
04475a6d-9a70-41bb-bf6a-2b24780b833d	5195277375	f095c5d2-304e-4c11-bf30-afdb2b0bd29c	\N	1	9.99	\N	"[]"
2573bf30-2c0a-4d39-8455-ad80f4ac1cc6	5190051954	669a0d91-3378-4f54-b87a-cb7ede7d845c	\N	1	9.99	\N	"[]"
67b31ba5-9833-43f8-a74c-f0bd9872a151	5186654708	ce4c5724-09df-4374-9984-28f74ab894d2	\N	1	50.89	\N	"[{\\"property_id\\":513,\\"value_id\\":1427288796544,\\"formatted_name\\":\\"Harry Styles Album Poster Size\\",\\"formatted_value\\":\\"8&quot; × 10&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":514,\\"value_id\\":1490913391032,\\"formatted_name\\":\\"Harry Styles Poster Design\\",\\"formatted_value\\":\\"Harry Styles Light 1\\",\\"question_id\\":null,\\"mime_type\\":null}]"
f9fdea2e-ff23-4250-809f-55a8685277b1	5187716949	bb704fb1-9964-48fc-aba0-36e2b69e160a	\N	1	7.99	\N	"[{\\"property_id\\":54,\\"value_id\\":1463055058374,\\"formatted_name\\":\\"Heated Rivalry Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Colorful\\",\\"question_id\\":1463055058368,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"01\\",\\"question_id\\":1463055072536,\\"mime_type\\":null}]"
90feaa92-1166-4d66-af05-00af43f27cc5	5184634124	bb704fb1-9964-48fc-aba0-36e2b69e160a	\N	1	7.99	\N	"[{\\"property_id\\":54,\\"value_id\\":1463055058374,\\"formatted_name\\":\\"Heated Rivalry Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Colorful\\",\\"question_id\\":1463055058368,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"33\\",\\"question_id\\":1463055072536,\\"mime_type\\":null}]"
c12a3402-5005-4ece-a17c-3d90b774ba02	5187297727	abfa3ef2-092e-405c-8fac-65e84248a372	\N	1	9.99	\N	"[]"
b18d0a85-d8af-486c-8862-f620601a808d	5186048251	1dca7617-ea48-4ceb-8c00-bdf8957c7532	\N	1	53.11	\N	"[{\\"property_id\\":513,\\"value_id\\":1427288796950,\\"formatted_name\\":\\"Olivia Rodrigo Poster\\",\\"formatted_value\\":\\"18&quot; × 24&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463061669425,\\"formatted_name\\":\\"Olivia Rodrigo Album Cover Poster Album\\",\\"formatted_value\\":\\"Guts (Spilled)\\",\\"question_id\\":1463063257898,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Olivia Rodrigo Album Cover Poster No\\",\\"formatted_value\\":\\"43\\",\\"question_id\\":1463061669419,\\"mime_type\\":null}]"
b881c51b-a8d0-4c49-bf3d-a2304148f4a6	5182541362	4263651c-7f5c-4cfe-b1cb-00d072920dc9	\N	1	48.68	\N	"[{\\"property_id\\":513,\\"value_id\\":1091334597905,\\"formatted_name\\":\\"Harry Styles Album Poster Size\\",\\"formatted_value\\":\\"11&quot; × 14&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":514,\\"value_id\\":1490913391380,\\"formatted_name\\":\\"Harry Styles Poster Design\\",\\"formatted_value\\":\\"Harry Styles Color 1\\",\\"question_id\\":null,\\"mime_type\\":null}]"
efb3815f-6401-4507-a6a6-9ea38fbb2afd	5184167347	a23d56a4-b942-41ff-b385-39c619996da3	\N	1	9.99	\N	"[]"
5687c740-d58c-48a3-88c2-5bf628f8ad15	5173781806	95e38985-2bdc-427c-b96d-8157f284fb1b	\N	1	9.99	\N	"[]"
be719777-0fda-4ca7-8d81-b30e9b88dd62	5173584822	037dea53-844a-467f-9116-20e833dec908	\N	1	50.89	\N	"[{\\"property_id\\":513,\\"value_id\\":1427288796544,\\"formatted_name\\":\\"Harry Styles Album Poster Size\\",\\"formatted_value\\":\\"8&quot; × 10&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":514,\\"value_id\\":1492078440209,\\"formatted_name\\":\\"Harry Styles Poster Design\\",\\"formatted_value\\":\\"Harry Styles Light 2\\",\\"question_id\\":null,\\"mime_type\\":null}]"
6319cd89-97f7-4616-8073-972cdbead7d6	5172847992	ea934fdc-3e90-47bf-93e2-ff6b956ba099	\N	1	9.99	\N	"[]"
cb5d3a6e-100f-4f89-a924-9b8100cf46fc	5163012612	1a15f262-1450-48cc-9ae1-4e5d10bad500	\N	1	203.58	\N	"[{\\"property_id\\":513,\\"value_id\\":1427288796544,\\"formatted_name\\":\\"Custom City Stamp Poster\\",\\"formatted_value\\":\\"8&quot; × 10&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":514,\\"value_id\\":52070099279,\\"formatted_name\\":\\"SET OF TRAVEL CITY STAMP ART\\",\\"formatted_value\\":\\"5\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463067233215,\\"formatted_name\\":\\"City Stamp Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Colorful\\",\\"question_id\\":1463069426170,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"Paris, London, Prague, Berlin, Budapest\\",\\"question_id\\":1463067233209,\\"mime_type\\":null}]"
a4f7115e-f798-47db-bc94-606bcbdbdb71	5165123777	dc4d3c7c-3b62-484a-87a3-2b01590c0258	\N	1	7.99	\N	"[]"
edf35ebb-a3b1-44b9-8414-d9ec1a2930fa	5165123775	dc4d3c7c-3b62-484a-87a3-2b01590c0258	\N	1	9.99	\N	"[]"
582b1713-94a7-4dc4-a6af-a828c6332f11	5164660715	8dc70aaf-85a9-4cd2-8665-3d76c7a7478d	\N	1	8.85	\N	"[{\\"property_id\\":513,\\"value_id\\":1012005373748,\\"formatted_name\\":\\"Heated Rivalry Merch Product\\",\\"formatted_value\\":\\"2&quot; x 2&quot; Sticker\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463055042298,\\"formatted_name\\":\\"Heated Rivalry Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Colorful\\",\\"question_id\\":1463055042294,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"1\\",\\"question_id\\":1463055072734,\\"mime_type\\":null}]"
61bec595-5116-4655-81d9-e9d61dbf5c00	5164660713	8dc70aaf-85a9-4cd2-8665-3d76c7a7478d	\N	1	8.85	\N	"[{\\"property_id\\":513,\\"value_id\\":1012005373748,\\"formatted_name\\":\\"Heated Rivalry Merch Product\\",\\"formatted_value\\":\\"2&quot; x 2&quot; Sticker\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463055042298,\\"formatted_name\\":\\"Heated Rivalry Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Colorful\\",\\"question_id\\":1463055042294,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"25\\",\\"question_id\\":1463055072734,\\"mime_type\\":null}]"
4a5f1987-0b6f-4783-ad93-43d3f3606892	5163626509	0fbac0ef-a180-4e67-99ee-00e2ccb1a4f0	\N	1	7.99	\N	"[]"
ed571f22-13ff-48d0-8908-b6aea04ab5e5	5163260891	1ab5386c-72ba-4a82-94d6-a57670446cfb	\N	1	48.68	\N	"[{\\"property_id\\":513,\\"value_id\\":1091334597905,\\"formatted_name\\":\\"Olivia Rodrigo Poster\\",\\"formatted_value\\":\\"11&quot; × 14&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463061669423,\\"formatted_name\\":\\"Olivia Rodrigo Album Cover Poster Album\\",\\"formatted_value\\":\\"Sour\\",\\"question_id\\":1463063257898,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Olivia Rodrigo Album Cover Poster No\\",\\"formatted_value\\":\\"02\\",\\"question_id\\":1463061669419,\\"mime_type\\":null}]"
0ac01071-bfe5-47e8-9557-e9cabc69cfdc	5158294776	b326d1ce-fb3e-47ee-9876-32e371d75d5b	\N	1	53.11	\N	"[{\\"property_id\\":513,\\"value_id\\":1427288796950,\\"formatted_name\\":\\"Olivia Rodrigo Poster\\",\\"formatted_value\\":\\"18&quot; × 24&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463063257906,\\"formatted_name\\":\\"Olivia Rodrigo Album Cover Poster Album\\",\\"formatted_value\\":\\"You Seem Pretty ...\\",\\"question_id\\":1463063257898,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Olivia Rodrigo Album Cover Poster No\\",\\"formatted_value\\":\\"08\\",\\"question_id\\":1463061669419,\\"mime_type\\":null}]"
ef92f4bb-7cb4-440a-9207-f91ad50f9f5a	5156873584	3835e6ad-5630-4d30-ba62-5f87835d8ce4	\N	1	48.68	\N	"[{\\"property_id\\":513,\\"value_id\\":1091334597905,\\"formatted_name\\":\\"Olivia Rodrigo Poster\\",\\"formatted_value\\":\\"11&quot; × 14&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463061669423,\\"formatted_name\\":\\"Olivia Rodrigo Album Cover Poster Album\\",\\"formatted_value\\":\\"Sour\\",\\"question_id\\":1463063257898,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Olivia Rodrigo Album Cover Poster No\\",\\"formatted_value\\":\\"2\\",\\"question_id\\":1463061669419,\\"mime_type\\":null}]"
f1016b7f-3946-413c-8bec-0531aaa90ca5	5155976542	eaf7fb60-c938-4cf4-9b94-c92b89ec0a23	\N	1	82.98	\N	"[{\\"property_id\\":513,\\"value_id\\":1491300195687,\\"formatted_name\\":\\"Custom City Stamp Poster\\",\\"formatted_value\\":\\"24&quot; × 36&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":514,\\"value_id\\":51995096557,\\"formatted_name\\":\\"SET OF TRAVEL CITY STAMP ART\\",\\"formatted_value\\":\\"1\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463067233215,\\"formatted_name\\":\\"City Stamp Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Colorful\\",\\"question_id\\":1463069426170,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"Munich\\",\\"question_id\\":1463067233209,\\"mime_type\\":null}]"
801ecce5-4448-42f4-823a-a8b25498617c	5160146709	4119af8d-d451-4f01-8409-8fc0a291761c	\N	1	9.99	\N	"[]"
a5fde3ea-86e4-44be-9b61-6cf3d11c5f3c	5159736803	f7e612b6-d9d2-404a-8888-642b2e225ff0	\N	1	50.89	\N	"[{\\"property_id\\":513,\\"value_id\\":1427288796544,\\"formatted_name\\":\\"Harry Styles Album Poster Size\\",\\"formatted_value\\":\\"8&quot; × 10&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":514,\\"value_id\\":1490913391032,\\"formatted_name\\":\\"Harry Styles Poster Design\\",\\"formatted_value\\":\\"Harry Styles Light 1\\",\\"question_id\\":null,\\"mime_type\\":null}]"
929094f0-3852-4955-b810-9befb7870e9b	5158652485	9dc0ca4d-3228-4561-b477-1944219eab59	\N	1	50.89	\N	"[{\\"property_id\\":513,\\"value_id\\":1427288796544,\\"formatted_name\\":\\"Olivia Rodrigo Poster\\",\\"formatted_value\\":\\"8&quot; × 10&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463061669423,\\"formatted_name\\":\\"Olivia Rodrigo Album Cover Poster Album\\",\\"formatted_value\\":\\"Sour\\",\\"question_id\\":1463063257898,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Olivia Rodrigo Album Cover Poster No\\",\\"formatted_value\\":\\"06\\",\\"question_id\\":1463061669419,\\"mime_type\\":null}]"
17ef0ad2-b275-44d7-beb5-ccf5a68ae37b	5153505786	35ff8aeb-2dac-42f7-a62c-fa25de2c6575	\N	1	7.99	\N	"[{\\"property_id\\":54,\\"value_id\\":1463055058374,\\"formatted_name\\":\\"Heated Rivalry Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Colorful\\",\\"question_id\\":1463055058368,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"07\\",\\"question_id\\":1463055072536,\\"mime_type\\":null}]"
f64e8fba-a016-48f0-981c-223c23c6f561	5153475044	0a759eba-266c-485c-874b-59295dfcfeb8	\N	1	7.99	\N	"[{\\"property_id\\":54,\\"value_id\\":1463055058374,\\"formatted_name\\":\\"Heated Rivalry Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Colorful\\",\\"question_id\\":1463055058368,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"11\\",\\"question_id\\":1463055072536,\\"mime_type\\":null}]"
4363d34e-621b-4b8e-ba38-07f2ac65d81e	5155138427	2309b707-2e4c-4d3b-95f6-bac2f5f9792c	\N	1	9.99	\N	"[]"
a31a4bef-a626-4373-a4f6-c9690fcf0a63	5148655813	2b9c3ae8-bb57-4769-bdc3-99601f769e1b	\N	1	9.99	\N	"[]"
9cebe7e8-8d19-4086-9284-239f03c939c5	5142332740	e7ed1827-025a-4be5-a93e-6949cf4e2a16	\N	1	159000.00	\N	"[{\\"property_id\\":54,\\"value_id\\":1463055058374,\\"formatted_name\\":\\"Heated Rivalry Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Colorful\\",\\"question_id\\":1463055058368,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"10\\",\\"question_id\\":1463055072536,\\"mime_type\\":null}]"
9226cadb-aad9-47dd-8d8f-46f47d19fbd1	5147825021	bff45c76-7091-4a1b-b9c2-ed92bdd203ea	\N	1	912548.00	\N	"[{\\"property_id\\":513,\\"value_id\\":1427288796950,\\"formatted_name\\":\\"Heated Rivalry Merch Product\\",\\"formatted_value\\":\\"18&quot; × 24&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463055042298,\\"formatted_name\\":\\"Heated Rivalry Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Colorful\\",\\"question_id\\":1463055042294,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"45\\",\\"question_id\\":1463055072734,\\"mime_type\\":null}]"
a622923f-ebb1-47f4-aa9a-1f6fe632980f	5146718601	69d5577e-a4cc-4f54-88d2-540db97f8dd8	\N	1	199000.00	\N	"[]"
bfad62b2-81bc-4ea4-93df-5a8090560308	5146012891	2a0fe07b-ebc1-406e-83fa-c7f3330428ea	\N	1	159000.00	\N	"[{\\"property_id\\":54,\\"value_id\\":1463055058374,\\"formatted_name\\":\\"Heated Rivalry Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Colorful\\",\\"question_id\\":1463055058368,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"1\\",\\"question_id\\":1463055072536,\\"mime_type\\":null}]"
7ac5d327-9d71-4d9d-b8b1-96f773a68d94	5135466055	a1d31818-3ee2-476c-82eb-ee7d9e92601d	\N	1	836502.00	\N	"[{\\"property_id\\":513,\\"value_id\\":1091334597905,\\"formatted_name\\":\\"Heated Rivalry Merch Product\\",\\"formatted_value\\":\\"11&quot; × 14&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463055042298,\\"formatted_name\\":\\"Heated Rivalry Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Colorful\\",\\"question_id\\":1463055042294,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"1\\",\\"question_id\\":1463055072734,\\"mime_type\\":null}]"
1897cab4-c043-413b-add0-2d98bbae4a5c	5131648911	1964e54f-ceb9-4388-b5c5-443cfd045b18	\N	1	836502.00	\N	"[{\\"property_id\\":513,\\"value_id\\":1491300195079,\\"formatted_name\\":\\"Harry Styles Album Poster Size\\",\\"formatted_value\\":\\"5&quot; × 7&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":514,\\"value_id\\":1492078440209,\\"formatted_name\\":\\"Harry Styles Poster Design\\",\\"formatted_value\\":\\"Harry Styles Light 2\\",\\"question_id\\":null,\\"mime_type\\":null}]"
f493c36a-1e5c-495f-b632-168e92896378	5128996215	78a7e572-e689-4223-8073-a81eda9d12c0	\N	1	836502.00	\N	"[{\\"property_id\\":513,\\"value_id\\":1091334597905,\\"formatted_name\\":\\"Heated Rivalry Merch Product\\",\\"formatted_value\\":\\"11&quot; × 14&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463054286619,\\"formatted_name\\":\\"Heated Rivalry Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Black and White\\",\\"question_id\\":1463055042294,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"1\\",\\"question_id\\":1463055072734,\\"mime_type\\":null}]"
ad98c137-140e-465a-ac5a-d2ac95272209	5119645148	19e849ca-18ae-400f-895c-13c11a5d3a8e	\N	1	836502.00	\N	"[{\\"property_id\\":513,\\"value_id\\":1491300195079,\\"formatted_name\\":\\"Custom Music Album Cover Poter\\",\\"formatted_value\\":\\"5&quot; × 7&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463056269569,\\"formatted_name\\":\\"Custom Album Cover Poster Theme Option\\",\\"formatted_value\\":\\"Clean\\",\\"question_id\\":1463057237992,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"Hurry up tomorrow - the weeknd\\",\\"question_id\\":1463057237994,\\"mime_type\\":null}]"
960f70a8-8986-403a-b270-e5724560726c	5119607118	1766b56e-2a89-49e4-b130-b34213cf3cc9	\N	1	874525.00	\N	"[{\\"property_id\\":513,\\"value_id\\":1427288796544,\\"formatted_name\\":\\"Heated Rivalry Merch Product\\",\\"formatted_value\\":\\"8&quot; × 10&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463055042298,\\"formatted_name\\":\\"Heated Rivalry Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Colorful\\",\\"question_id\\":1463055042294,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"05\\",\\"question_id\\":1463055072734,\\"mime_type\\":null}]"
25fa6606-a237-41fc-87ef-b5bc117f4137	5118812730	f40cceed-1760-41c7-83a2-eb8dd4e17ef1	\N	1	299000.00	\N	"[]"
6708e61f-72c4-4f5b-9cab-9e3941bbf471	5118630300	8a862716-e9f8-4583-841d-96c1cdc78922	\N	1	199000.00	\N	"[]"
ccd6c54b-425f-43f1-bf99-c78aba4dea46	5125656021	ac0ec2ec-3617-4d01-b9dc-f56ba0f8c375	\N	1	99000.00	\N	"[{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Your Channel Name:\\",\\"formatted_value\\":\\"Tommy Carr\\",\\"question_id\\":1463054997557,\\"mime_type\\":null}]"
45c09cbc-da82-4622-9055-5c1c8765ffc0	5125242629	88759de7-f864-498d-9cd3-cdbc0a57ffcb	\N	1	99000.00	\N	"[{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Your Channel Name:\\",\\"formatted_value\\":\\"Fearless_ezz \\\\n10.000 Abonnenten\\",\\"question_id\\":1463054997557,\\"mime_type\\":null}]"
a9c1298c-7b2a-4ec7-8b46-a424ef53caf3	5123768209	26a3668a-1e5c-41f7-a5d3-1beebbc22afc	\N	1	99000.00	\N	"[{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Your Channel Name:\\",\\"formatted_value\\":\\"FENERBAHCE\\",\\"question_id\\":1463054997557,\\"mime_type\\":null}]"
00adda3d-8d90-4378-a96e-89b073c481d8	5113824074	e44b27dd-b7b1-4d27-aea6-959b84f6a4fb	\N	1	230000.00	\N	"[{\\"property_id\\":54,\\"value_id\\":1463068858692,\\"formatted_name\\":\\"Custom Album Cover Poster Theme Option\\",\\"formatted_value\\":\\"Clean\\",\\"question_id\\":1463066758177,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"harry styles\\",\\"question_id\\":1463068858684,\\"mime_type\\":null}]"
ebca81fd-2178-42d8-87a7-4e3bde0ea536	5116609785	5bf07748-3888-49b1-8846-85a07775aa76	\N	1	912548.00	\N	"[{\\"property_id\\":513,\\"value_id\\":1427288796950,\\"formatted_name\\":\\"Harry Styles Album Poster Size\\",\\"formatted_value\\":\\"18&quot; × 24&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":514,\\"value_id\\":1492078440271,\\"formatted_name\\":\\"Harry Styles Poster Design\\",\\"formatted_value\\":\\"Harry Styles Dark 1\\",\\"question_id\\":null,\\"mime_type\\":null}]"
c0310aa2-20c0-4f70-8831-4e513207bc6b	5115732761	6f3c2154-721f-48be-9a84-942c2d9742dc	\N	1	893536.00	\N	"[{\\"property_id\\":513,\\"value_id\\":1490133818126,\\"formatted_name\\":\\"Heated Rivalry Merch Product\\",\\"formatted_value\\":\\"16&quot; × 20&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463055042298,\\"formatted_name\\":\\"Heated Rivalry Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Colorful\\",\\"question_id\\":1463055042294,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"1\\",\\"question_id\\":1463055072734,\\"mime_type\\":null}]"
afe9b98f-8ac9-4233-bd0f-cee6c8c6534a	5112610387	e1bcf540-c5c9-4dda-ab14-107aad1df8fd	\N	1	874525.00	\N	"[{\\"property_id\\":513,\\"value_id\\":1427288796544,\\"formatted_name\\":\\"Harry Styles Album Poster Size\\",\\"formatted_value\\":\\"8&quot; × 10&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":514,\\"value_id\\":1492078440209,\\"formatted_name\\":\\"Harry Styles Poster Design\\",\\"formatted_value\\":\\"Harry Styles Light 2\\",\\"question_id\\":null,\\"mime_type\\":null}]"
cfdcfd3b-84e8-419b-8c87-a983915f90ea	5101638734	19e06c07-df0e-4199-b528-53f436302f92	\N	1	912548.00	\N	"[{\\"property_id\\":513,\\"value_id\\":1427288796950,\\"formatted_name\\":\\"Heated Rivalry Merch Product\\",\\"formatted_value\\":\\"18&quot; × 24&quot; Poster\\",\\"question_id\\":null,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":1463054286619,\\"formatted_name\\":\\"Heated Rivalry Poster Wall Art Color Option\\",\\"formatted_value\\":\\"Black and White\\",\\"question_id\\":1463055042294,\\"mime_type\\":null},{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Personalization\\",\\"formatted_value\\":\\"01\\",\\"question_id\\":1463055072734,\\"mime_type\\":null}]"
a46b2c55-fa51-4d28-b4c0-5808abfb068e	5105102219	601d0db9-8017-4e9e-9f76-3c88f730a8a2	\N	1	7.99	\N	"[{\\"property_id\\":54,\\"value_id\\":null,\\"formatted_name\\":\\"Your Channel Name:\\",\\"formatted_value\\":\\"Joshua 100,000\\",\\"question_id\\":1463054997557,\\"mime_type\\":null}]"
\.


--
-- Data for Name: trend_google_snapshots; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.trend_google_snapshots (id, keyword, snapshot_date, interest_score, related_queries) FROM stdin;
\.


--
-- Data for Name: trend_snapshots; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.trend_snapshots (id, tag_or_taxonomy_id, snapshot_date, avg_price, total_favorites, listing_count) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

COPY podsypro_v03serkan.users (id, etsy_user_id, email, name, created_at, last_login_at) FROM stdin;
5469b7d4-ecd3-4edc-bfad-dfa70db90e93	1217723709	dinirofiyanti@gmail.com	Maya Sterling	2026-10-14 17:45:33.881-04	2026-10-14 17:45:33.881-04
\.


--
-- Name: ads_snapshots ads_snapshots_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.ads_snapshots
    ADD CONSTRAINT ads_snapshots_pkey PRIMARY KEY (id);


--
-- Name: competitor_sales_activity competitor_sales_activity_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.competitor_sales_activity
    ADD CONSTRAINT competitor_sales_activity_pkey PRIMARY KEY (id);


--
-- Name: competitor_snapshots competitor_snapshots_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.competitor_snapshots
    ADD CONSTRAINT competitor_snapshots_pkey PRIMARY KEY (id);


--
-- Name: competitor_snapshots competitor_snapshots_shop_id_snapshot_date_key; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.competitor_snapshots
    ADD CONSTRAINT competitor_snapshots_shop_id_snapshot_date_key UNIQUE (shop_id, snapshot_date);


--
-- Name: competitor_watchlist competitor_watchlist_owner_shop_id_competitor_shop_id_key; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.competitor_watchlist
    ADD CONSTRAINT competitor_watchlist_owner_shop_id_competitor_shop_id_key UNIQUE (owner_shop_id, competitor_shop_id);


--
-- Name: competitor_watchlist competitor_watchlist_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.competitor_watchlist
    ADD CONSTRAINT competitor_watchlist_pkey PRIMARY KEY (id);


--
-- Name: extension_action_log extension_action_log_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.extension_action_log
    ADD CONSTRAINT extension_action_log_pkey PRIMARY KEY (id);


--
-- Name: fulfillment_orders fulfillment_orders_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.fulfillment_orders
    ADD CONSTRAINT fulfillment_orders_pkey PRIMARY KEY (id);


--
-- Name: ledger_entries ledger_entries_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.ledger_entries
    ADD CONSTRAINT ledger_entries_pkey PRIMARY KEY (id);


--
-- Name: listing_inventory listing_inventory_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.listing_inventory
    ADD CONSTRAINT listing_inventory_pkey PRIMARY KEY (id);


--
-- Name: listing_provider_mapping listing_provider_mapping_listing_id_provider_id_key; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.listing_provider_mapping
    ADD CONSTRAINT listing_provider_mapping_listing_id_provider_id_key UNIQUE (listing_id, provider_id);


--
-- Name: listing_provider_mapping listing_provider_mapping_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.listing_provider_mapping
    ADD CONSTRAINT listing_provider_mapping_pkey PRIMARY KEY (id);


--
-- Name: listings listings_etsy_listing_id_key; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.listings
    ADD CONSTRAINT listings_etsy_listing_id_key UNIQUE (etsy_listing_id);


--
-- Name: listings listings_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.listings
    ADD CONSTRAINT listings_pkey PRIMARY KEY (id);


--
-- Name: market_snapshots market_snapshots_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.market_snapshots
    ADD CONSTRAINT market_snapshots_pkey PRIMARY KEY (id);


--
-- Name: market_snapshots market_snapshots_taxonomy_id_snapshot_date_key; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.market_snapshots
    ADD CONSTRAINT market_snapshots_taxonomy_id_snapshot_date_key UNIQUE (taxonomy_id, snapshot_date);


--
-- Name: news_feed_items news_feed_items_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.news_feed_items
    ADD CONSTRAINT news_feed_items_pkey PRIMARY KEY (id);


--
-- Name: pinterest_snapshots pinterest_snapshots_keyword_or_tag_snapshot_date_key; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.pinterest_snapshots
    ADD CONSTRAINT pinterest_snapshots_keyword_or_tag_snapshot_date_key UNIQUE (keyword_or_tag, snapshot_date);


--
-- Name: pinterest_snapshots pinterest_snapshots_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.pinterest_snapshots
    ADD CONSTRAINT pinterest_snapshots_pkey PRIMARY KEY (id);


--
-- Name: plan_limits plan_limits_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.plan_limits
    ADD CONSTRAINT plan_limits_pkey PRIMARY KEY (id);


--
-- Name: plan_limits plan_limits_tier_key; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.plan_limits
    ADD CONSTRAINT plan_limits_tier_key UNIQUE (tier);


--
-- Name: pod_providers pod_providers_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.pod_providers
    ADD CONSTRAINT pod_providers_pkey PRIMARY KEY (id);


--
-- Name: pricing_config pricing_config_key_key; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.pricing_config
    ADD CONSTRAINT pricing_config_key_key UNIQUE (key);


--
-- Name: pricing_config pricing_config_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.pricing_config
    ADD CONSTRAINT pricing_config_pkey PRIMARY KEY (id);


--
-- Name: product_blueprints product_blueprints_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.product_blueprints
    ADD CONSTRAINT product_blueprints_pkey PRIMARY KEY (id);


--
-- Name: publish_jobs publish_jobs_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.publish_jobs
    ADD CONSTRAINT publish_jobs_pkey PRIMARY KEY (id);


--
-- Name: receipts receipts_etsy_receipt_id_key; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.receipts
    ADD CONSTRAINT receipts_etsy_receipt_id_key UNIQUE (etsy_receipt_id);


--
-- Name: receipts receipts_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.receipts
    ADD CONSTRAINT receipts_pkey PRIMARY KEY (id);


--
-- Name: reviews reviews_etsy_review_id_key; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.reviews
    ADD CONSTRAINT reviews_etsy_review_id_key UNIQUE (etsy_review_id);


--
-- Name: reviews reviews_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.reviews
    ADD CONSTRAINT reviews_pkey PRIMARY KEY (id);


--
-- Name: seasonal_events seasonal_events_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.seasonal_events
    ADD CONSTRAINT seasonal_events_pkey PRIMARY KEY (id);


--
-- Name: shops shops_etsy_shop_id_key; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.shops
    ADD CONSTRAINT shops_etsy_shop_id_key UNIQUE (etsy_shop_id);


--
-- Name: shops shops_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.shops
    ADD CONSTRAINT shops_pkey PRIMARY KEY (id);


--
-- Name: subscription_requests subscription_requests_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.subscription_requests
    ADD CONSTRAINT subscription_requests_pkey PRIMARY KEY (id);


--
-- Name: tag_snapshots tag_snapshots_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.tag_snapshots
    ADD CONSTRAINT tag_snapshots_pkey PRIMARY KEY (id);


--
-- Name: tag_snapshots tag_snapshots_tag_snapshot_date_key; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.tag_snapshots
    ADD CONSTRAINT tag_snapshots_tag_snapshot_date_key UNIQUE (tag, snapshot_date);


--
-- Name: taxonomy_cache taxonomy_cache_etsy_taxonomy_id_key; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.taxonomy_cache
    ADD CONSTRAINT taxonomy_cache_etsy_taxonomy_id_key UNIQUE (etsy_taxonomy_id);


--
-- Name: taxonomy_cache taxonomy_cache_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.taxonomy_cache
    ADD CONSTRAINT taxonomy_cache_pkey PRIMARY KEY (id);


--
-- Name: transactions transactions_etsy_transaction_id_key; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.transactions
    ADD CONSTRAINT transactions_etsy_transaction_id_key UNIQUE (etsy_transaction_id);


--
-- Name: transactions transactions_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.transactions
    ADD CONSTRAINT transactions_pkey PRIMARY KEY (id);


--
-- Name: trend_google_snapshots trend_google_snapshots_keyword_snapshot_date_key; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.trend_google_snapshots
    ADD CONSTRAINT trend_google_snapshots_keyword_snapshot_date_key UNIQUE (keyword, snapshot_date);


--
-- Name: trend_google_snapshots trend_google_snapshots_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.trend_google_snapshots
    ADD CONSTRAINT trend_google_snapshots_pkey PRIMARY KEY (id);


--
-- Name: trend_snapshots trend_snapshots_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.trend_snapshots
    ADD CONSTRAINT trend_snapshots_pkey PRIMARY KEY (id);


--
-- Name: trend_snapshots trend_snapshots_tag_or_taxonomy_id_snapshot_date_key; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.trend_snapshots
    ADD CONSTRAINT trend_snapshots_tag_or_taxonomy_id_snapshot_date_key UNIQUE (tag_or_taxonomy_id, snapshot_date);


--
-- Name: users users_etsy_user_id_key; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.users
    ADD CONSTRAINT users_etsy_user_id_key UNIQUE (etsy_user_id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: idx_ads_snapshots_listing; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_ads_snapshots_listing ON podsypro_v03serkan.ads_snapshots USING btree (listing_id, snapshot_date);


--
-- Name: idx_ads_snapshots_shop; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_ads_snapshots_shop ON podsypro_v03serkan.ads_snapshots USING btree (shop_id, snapshot_date);


--
-- Name: idx_blueprints_provider; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_blueprints_provider ON podsypro_v03serkan.product_blueprints USING btree (provider_id);


--
-- Name: idx_competitor_snapshots_shop; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_competitor_snapshots_shop ON podsypro_v03serkan.competitor_snapshots USING btree (shop_id);


--
-- Name: idx_ext_log_shop; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_ext_log_shop ON podsypro_v03serkan.extension_action_log USING btree (shop_id, created_at DESC);


--
-- Name: idx_ext_log_status; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_ext_log_status ON podsypro_v03serkan.extension_action_log USING btree (status);


--
-- Name: idx_fulfillment_receipt; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_fulfillment_receipt ON podsypro_v03serkan.fulfillment_orders USING btree (receipt_id);


--
-- Name: idx_inventory_listing; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_inventory_listing ON podsypro_v03serkan.listing_inventory USING btree (listing_id);


--
-- Name: idx_ledger_shop; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_ledger_shop ON podsypro_v03serkan.ledger_entries USING btree (shop_id);


--
-- Name: idx_listings_shop; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_listings_shop ON podsypro_v03serkan.listings USING btree (shop_id);


--
-- Name: idx_listings_state; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_listings_state ON podsypro_v03serkan.listings USING btree (state);


--
-- Name: idx_listings_taxonomy; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_listings_taxonomy ON podsypro_v03serkan.listings USING btree (taxonomy_id);


--
-- Name: idx_lpm_listing; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_lpm_listing ON podsypro_v03serkan.listing_provider_mapping USING btree (listing_id);


--
-- Name: idx_market_snapshots_taxonomy; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_market_snapshots_taxonomy ON podsypro_v03serkan.market_snapshots USING btree (taxonomy_id);


--
-- Name: idx_news_feed_published; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_news_feed_published ON podsypro_v03serkan.news_feed_items USING btree (published_at DESC);


--
-- Name: idx_pod_providers_user; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_pod_providers_user ON podsypro_v03serkan.pod_providers USING btree (user_id);


--
-- Name: idx_publish_jobs_shop; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_publish_jobs_shop ON podsypro_v03serkan.publish_jobs USING btree (shop_id);


--
-- Name: idx_publish_jobs_status; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_publish_jobs_status ON podsypro_v03serkan.publish_jobs USING btree (status);


--
-- Name: idx_receipts_shop; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_receipts_shop ON podsypro_v03serkan.receipts USING btree (shop_id);


--
-- Name: idx_reviews_listing; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_reviews_listing ON podsypro_v03serkan.reviews USING btree (listing_id);


--
-- Name: idx_reviews_shop; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_reviews_shop ON podsypro_v03serkan.reviews USING btree (shop_id);


--
-- Name: idx_sales_activity_listing; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_sales_activity_listing ON podsypro_v03serkan.competitor_sales_activity USING btree (listing_id, captured_at DESC);


--
-- Name: idx_sales_activity_shop; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_sales_activity_shop ON podsypro_v03serkan.competitor_sales_activity USING btree (shop_id, captured_at DESC);


--
-- Name: idx_shops_is_own; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_shops_is_own ON podsypro_v03serkan.shops USING btree (is_own_shop);


--
-- Name: idx_shops_user_id; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_shops_user_id ON podsypro_v03serkan.shops USING btree (user_id);


--
-- Name: idx_subreq_shop; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_subreq_shop ON podsypro_v03serkan.subscription_requests USING btree (shop_id);


--
-- Name: idx_subreq_status; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_subreq_status ON podsypro_v03serkan.subscription_requests USING btree (status);


--
-- Name: idx_tag_snapshots_tag; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_tag_snapshots_tag ON podsypro_v03serkan.tag_snapshots USING btree (tag);


--
-- Name: idx_transactions_listing; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_transactions_listing ON podsypro_v03serkan.transactions USING btree (listing_id);


--
-- Name: idx_transactions_receipt; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_transactions_receipt ON podsypro_v03serkan.transactions USING btree (receipt_id);


--
-- Name: idx_trend_snapshots_key; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_trend_snapshots_key ON podsypro_v03serkan.trend_snapshots USING btree (tag_or_taxonomy_id);


--
-- Name: idx_watchlist_owner; Type: INDEX; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE INDEX idx_watchlist_owner ON podsypro_v03serkan.competitor_watchlist USING btree (owner_shop_id);


--
-- Name: fulfillment_orders trg_fulfillment_updated_at; Type: TRIGGER; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TRIGGER trg_fulfillment_updated_at BEFORE UPDATE ON podsypro_v03serkan.fulfillment_orders FOR EACH ROW EXECUTE PROCEDURE podsypro_v03serkan.set_updated_at();


--
-- Name: listings trg_listings_updated_at; Type: TRIGGER; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TRIGGER trg_listings_updated_at BEFORE UPDATE ON podsypro_v03serkan.listings FOR EACH ROW EXECUTE PROCEDURE podsypro_v03serkan.set_updated_at();


--
-- Name: publish_jobs trg_publish_jobs_updated_at; Type: TRIGGER; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TRIGGER trg_publish_jobs_updated_at BEFORE UPDATE ON podsypro_v03serkan.publish_jobs FOR EACH ROW EXECUTE PROCEDURE podsypro_v03serkan.set_updated_at();


--
-- Name: shops trg_shops_updated_at; Type: TRIGGER; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

CREATE TRIGGER trg_shops_updated_at BEFORE UPDATE ON podsypro_v03serkan.shops FOR EACH ROW EXECUTE PROCEDURE podsypro_v03serkan.set_updated_at();


--
-- Name: ads_snapshots ads_snapshots_listing_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.ads_snapshots
    ADD CONSTRAINT ads_snapshots_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES podsypro_v03serkan.listings(id) ON DELETE SET NULL;


--
-- Name: ads_snapshots ads_snapshots_shop_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.ads_snapshots
    ADD CONSTRAINT ads_snapshots_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES podsypro_v03serkan.shops(id) ON DELETE CASCADE;


--
-- Name: competitor_sales_activity competitor_sales_activity_listing_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.competitor_sales_activity
    ADD CONSTRAINT competitor_sales_activity_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES podsypro_v03serkan.listings(id) ON DELETE CASCADE;


--
-- Name: competitor_sales_activity competitor_sales_activity_shop_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.competitor_sales_activity
    ADD CONSTRAINT competitor_sales_activity_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES podsypro_v03serkan.shops(id) ON DELETE CASCADE;


--
-- Name: competitor_snapshots competitor_snapshots_shop_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.competitor_snapshots
    ADD CONSTRAINT competitor_snapshots_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES podsypro_v03serkan.shops(id) ON DELETE CASCADE;


--
-- Name: competitor_watchlist competitor_watchlist_competitor_shop_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.competitor_watchlist
    ADD CONSTRAINT competitor_watchlist_competitor_shop_id_fkey FOREIGN KEY (competitor_shop_id) REFERENCES podsypro_v03serkan.shops(id) ON DELETE CASCADE;


--
-- Name: competitor_watchlist competitor_watchlist_owner_shop_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.competitor_watchlist
    ADD CONSTRAINT competitor_watchlist_owner_shop_id_fkey FOREIGN KEY (owner_shop_id) REFERENCES podsypro_v03serkan.shops(id) ON DELETE CASCADE;


--
-- Name: extension_action_log extension_action_log_shop_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.extension_action_log
    ADD CONSTRAINT extension_action_log_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES podsypro_v03serkan.shops(id) ON DELETE CASCADE;


--
-- Name: extension_action_log extension_action_log_target_listing_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.extension_action_log
    ADD CONSTRAINT extension_action_log_target_listing_id_fkey FOREIGN KEY (target_listing_id) REFERENCES podsypro_v03serkan.listings(id) ON DELETE SET NULL;


--
-- Name: extension_action_log extension_action_log_user_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.extension_action_log
    ADD CONSTRAINT extension_action_log_user_id_fkey FOREIGN KEY (user_id) REFERENCES podsypro_v03serkan.users(id) ON DELETE SET NULL;


--
-- Name: fulfillment_orders fulfillment_orders_provider_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.fulfillment_orders
    ADD CONSTRAINT fulfillment_orders_provider_id_fkey FOREIGN KEY (provider_id) REFERENCES podsypro_v03serkan.pod_providers(id) ON DELETE CASCADE;


--
-- Name: fulfillment_orders fulfillment_orders_receipt_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.fulfillment_orders
    ADD CONSTRAINT fulfillment_orders_receipt_id_fkey FOREIGN KEY (receipt_id) REFERENCES podsypro_v03serkan.receipts(id) ON DELETE CASCADE;


--
-- Name: ledger_entries ledger_entries_shop_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.ledger_entries
    ADD CONSTRAINT ledger_entries_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES podsypro_v03serkan.shops(id) ON DELETE CASCADE;


--
-- Name: listing_inventory listing_inventory_listing_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.listing_inventory
    ADD CONSTRAINT listing_inventory_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES podsypro_v03serkan.listings(id) ON DELETE CASCADE;


--
-- Name: listing_provider_mapping listing_provider_mapping_blueprint_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.listing_provider_mapping
    ADD CONSTRAINT listing_provider_mapping_blueprint_id_fkey FOREIGN KEY (blueprint_id) REFERENCES podsypro_v03serkan.product_blueprints(id) ON DELETE CASCADE;


--
-- Name: listing_provider_mapping listing_provider_mapping_listing_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.listing_provider_mapping
    ADD CONSTRAINT listing_provider_mapping_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES podsypro_v03serkan.listings(id) ON DELETE CASCADE;


--
-- Name: listing_provider_mapping listing_provider_mapping_provider_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.listing_provider_mapping
    ADD CONSTRAINT listing_provider_mapping_provider_id_fkey FOREIGN KEY (provider_id) REFERENCES podsypro_v03serkan.pod_providers(id) ON DELETE CASCADE;


--
-- Name: listings listings_shop_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.listings
    ADD CONSTRAINT listings_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES podsypro_v03serkan.shops(id) ON DELETE CASCADE;


--
-- Name: pod_providers pod_providers_user_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.pod_providers
    ADD CONSTRAINT pod_providers_user_id_fkey FOREIGN KEY (user_id) REFERENCES podsypro_v03serkan.users(id) ON DELETE CASCADE;


--
-- Name: product_blueprints product_blueprints_provider_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.product_blueprints
    ADD CONSTRAINT product_blueprints_provider_id_fkey FOREIGN KEY (provider_id) REFERENCES podsypro_v03serkan.pod_providers(id) ON DELETE CASCADE;


--
-- Name: publish_jobs publish_jobs_shop_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.publish_jobs
    ADD CONSTRAINT publish_jobs_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES podsypro_v03serkan.shops(id) ON DELETE CASCADE;


--
-- Name: publish_jobs publish_jobs_user_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.publish_jobs
    ADD CONSTRAINT publish_jobs_user_id_fkey FOREIGN KEY (user_id) REFERENCES podsypro_v03serkan.users(id) ON DELETE CASCADE;


--
-- Name: receipts receipts_shop_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.receipts
    ADD CONSTRAINT receipts_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES podsypro_v03serkan.shops(id) ON DELETE CASCADE;


--
-- Name: reviews reviews_listing_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.reviews
    ADD CONSTRAINT reviews_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES podsypro_v03serkan.listings(id) ON DELETE SET NULL;


--
-- Name: reviews reviews_shop_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.reviews
    ADD CONSTRAINT reviews_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES podsypro_v03serkan.shops(id) ON DELETE CASCADE;


--
-- Name: shops shops_user_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.shops
    ADD CONSTRAINT shops_user_id_fkey FOREIGN KEY (user_id) REFERENCES podsypro_v03serkan.users(id) ON DELETE SET NULL;


--
-- Name: subscription_requests subscription_requests_shop_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.subscription_requests
    ADD CONSTRAINT subscription_requests_shop_id_fkey FOREIGN KEY (shop_id) REFERENCES podsypro_v03serkan.shops(id) ON DELETE CASCADE;


--
-- Name: transactions transactions_listing_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.transactions
    ADD CONSTRAINT transactions_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES podsypro_v03serkan.listings(id) ON DELETE SET NULL;


--
-- Name: transactions transactions_receipt_id_fkey; Type: FK CONSTRAINT; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

ALTER TABLE ONLY podsypro_v03serkan.transactions
    ADD CONSTRAINT transactions_receipt_id_fkey FOREIGN KEY (receipt_id) REFERENCES podsypro_v03serkan.receipts(id) ON DELETE CASCADE;


--
-- Name: SCHEMA podsypro_v03serkan; Type: ACL; Schema: -; Owner: podsypro_v03serkan
--

GRANT ALL ON SCHEMA podsypro_v03serkan TO podsypro;


--
-- Name: TABLE ads_snapshots; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.ads_snapshots TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.ads_snapshots TO podsypro_v03;


--
-- Name: TABLE competitor_sales_activity; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.competitor_sales_activity TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.competitor_sales_activity TO podsypro_v03;


--
-- Name: TABLE competitor_snapshots; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.competitor_snapshots TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.competitor_snapshots TO podsypro_v03;


--
-- Name: TABLE competitor_watchlist; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.competitor_watchlist TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.competitor_watchlist TO podsypro_v03;


--
-- Name: TABLE extension_action_log; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.extension_action_log TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.extension_action_log TO podsypro_v03;


--
-- Name: TABLE fulfillment_orders; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.fulfillment_orders TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.fulfillment_orders TO podsypro_v03;


--
-- Name: TABLE ledger_entries; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.ledger_entries TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.ledger_entries TO podsypro_v03;


--
-- Name: TABLE listing_inventory; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.listing_inventory TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.listing_inventory TO podsypro_v03;


--
-- Name: TABLE listing_provider_mapping; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.listing_provider_mapping TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.listing_provider_mapping TO podsypro_v03;


--
-- Name: TABLE listings; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.listings TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.listings TO podsypro_v03;


--
-- Name: TABLE market_snapshots; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.market_snapshots TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.market_snapshots TO podsypro_v03;


--
-- Name: TABLE news_feed_items; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.news_feed_items TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.news_feed_items TO podsypro_v03;


--
-- Name: TABLE pinterest_snapshots; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.pinterest_snapshots TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.pinterest_snapshots TO podsypro_v03;


--
-- Name: TABLE plan_limits; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.plan_limits TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.plan_limits TO podsypro_v03;


--
-- Name: TABLE pod_providers; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.pod_providers TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.pod_providers TO podsypro_v03;


--
-- Name: TABLE pricing_config; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.pricing_config TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.pricing_config TO podsypro_v03;


--
-- Name: TABLE product_blueprints; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.product_blueprints TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.product_blueprints TO podsypro_v03;


--
-- Name: TABLE publish_jobs; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.publish_jobs TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.publish_jobs TO podsypro_v03;


--
-- Name: TABLE receipts; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.receipts TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.receipts TO podsypro_v03;


--
-- Name: TABLE reviews; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.reviews TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.reviews TO podsypro_v03;


--
-- Name: TABLE seasonal_events; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.seasonal_events TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.seasonal_events TO podsypro_v03;


--
-- Name: TABLE shops; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.shops TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.shops TO podsypro_v03;


--
-- Name: TABLE subscription_requests; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.subscription_requests TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.subscription_requests TO podsypro_v03;


--
-- Name: TABLE tag_snapshots; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.tag_snapshots TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.tag_snapshots TO podsypro_v03;


--
-- Name: TABLE taxonomy_cache; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.taxonomy_cache TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.taxonomy_cache TO podsypro_v03;


--
-- Name: TABLE transactions; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.transactions TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.transactions TO podsypro_v03;


--
-- Name: TABLE trend_google_snapshots; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.trend_google_snapshots TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.trend_google_snapshots TO podsypro_v03;


--
-- Name: TABLE trend_snapshots; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.trend_snapshots TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.trend_snapshots TO podsypro_v03;


--
-- Name: TABLE users; Type: ACL; Schema: podsypro_v03serkan; Owner: podsypro_v03serkan
--

GRANT ALL ON TABLE podsypro_v03serkan.users TO podsypro;
GRANT ALL ON TABLE podsypro_v03serkan.users TO podsypro_v03;


--
-- PostgreSQL database dump complete
--

