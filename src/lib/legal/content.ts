export type SupportedLocale = 'en' | 'tr' | 'id';

export interface LegalSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface LegalDocument {
  slug: string;
  title: string;
  subtitle: string;
  effectiveDate: string;
  sections: LegalSection[];
}

export const LEGAL_SLUGS = [
  'terms',
  'privacy',
  'refund',
  'cookies',
  'delivery',
  'acceptable-use',
  'disclaimer',
  'ai-disclosure',
  'affiliate',
  'contact',
] as const;

export type LegalSlug = (typeof LEGAL_SLUGS)[number];

export function isLegalSlug(value: string): value is LegalSlug {
  return (LEGAL_SLUGS as readonly string[]).includes(value);
}

const LEGAL_UI_LABELS: Record<
  SupportedLocale,
  {
    backToHome: string;
    effectiveLabel: string;
    entityLabel: string;
    entityValue: string;
    contactLabel: string;
    otherPolicies: string;
  }
> = {
  en: {
    backToHome: 'Back to overview',
    effectiveLabel: 'Effective Date',
    entityLabel: 'Community & Operator',
    entityValue: 'Digital Art House — Design & Technology Community',
    contactLabel: 'Official Contact',
    otherPolicies: 'All Legal & Compliance Policies',
  },
  tr: {
    backToHome: 'Ana sayfaya dön',
    effectiveLabel: 'Yürürlük Tarihi',
    entityLabel: 'Topluluk ve İşletmeci',
    entityValue: 'Digital Art House — Tasarım ve Teknoloji Topluluğu',
    contactLabel: 'Resmî İletişim',
    otherPolicies: 'Tüm Yasal ve Uyum Politikaları',
  },
  id: {
    backToHome: 'Kembali ke beranda',
    effectiveLabel: 'Tanggal Berlaku',
    entityLabel: 'Komunitas & Pengelola',
    entityValue: 'Digital Art House — Komunitas Desain & Teknologi',
    contactLabel: 'Kontak Resmi',
    otherPolicies: 'Semua Kebijakan Hukum & Kepatuhan',
  },
};

export function getLegalUiLabels(locale: string) {
  if (locale === 'tr' || locale === 'id') return LEGAL_UI_LABELS[locale];
  return LEGAL_UI_LABELS.en;
}

const EFFECTIVE_DATE = '2026-03-01';

const EN_DOCS: Record<LegalSlug, LegalDocument> = {
  terms: {
    slug: 'terms',
    title: 'Terms of Service',
    subtitle:
      'Binding participation, access, anti-fraud, and liability terms governing Podsy Pro Digital Art Academy and all tools provided by Digital Art House.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Community Identity & Binding Acceptance',
        paragraphs: [
          'These Terms of Service form a strict, legally binding agreement between you ("Member", "User", or "Affiliate") and Digital Art House, an independent Design & Technology Community ("Digital Art House", "Community", "we", "us"), operating the Podsy Pro Digital Art Academy ecosystem at podsy.pro and its subdomains.',
          'Digital Art House is a design and technology community—not a university, licensed financial advisor, brokerage, or third-party marketplace representative. By creating an account, registering an affiliate profile, submitting a payment or transfer receipt, or accessing any lesson, template, or web tool, you represent that you are at least 18 years old and irrevocably accept these Terms together with our Refund Policy, Acceptable Use & Anti-Fraud Policy, Earnings Disclaimer, Privacy Policy, and Affiliate Agreement.',
        ],
      },
      {
        heading: '2. Strict Individual License & Revocation Rights',
        paragraphs: [
          'Upon verified payment confirmation, Digital Art House grants you a limited, personal, non-exclusive, non-transferable, non-sublicensable, and revocable license to access the specific tier of educational content, templates, and browser tools assigned to your account.',
          'Purchasing access grants strictly personal usage rights only. All intellectual property—including curriculum structure, videos, 365-day workflows, generator applications, prompts, templates, source code, and brand assets—remains the exclusive property of Digital Art House.',
        ],
        bullets: [
          'One account equals one individual user. Credential sharing, group-buys, account resale, or simultaneous multi-location access is strictly prohibited.',
          'Recording, scraping, mirroring, redistributing, or republishing any course module, template, or software workflow is a material breach triggering immediate permanent termination without refund.',
          'Digital Art House reserves the unilateral right to suspend or permanently revoke access without prior notice or refund upon detecting fraud, payment disputes, abusive conduct, or policy violations.',
        ],
      },
      {
        heading: '3. Digital Performance, Final Sale & Waiver of Withdrawal Rights',
        paragraphs: [
          'All Podsy Pro memberships, curriculum libraries, templates, and browser-based software workspaces are non-tangible digital services and digital content made available immediately upon verification.',
          'By completing checkout or submitting payment verification, you expressly request immediate digital performance and irrevocably waive any statutory right of withdrawal or cooling-off period once your account access is activated or any digital asset, lesson, or tool becomes accessible.',
        ],
      },
      {
        heading: '4. Payment Verification, Fraud Prevention & Binding Audit Evidence',
        paragraphs: [
          'Program contributions are displayed in supported currencies (USD, TRY, or IDR) prior to submission. External third-party costs—including Etsy shop fees, domain fees, print-on-demand production costs, or tax filings—are paid directly to those third parties and are never included.',
          'To protect our community against fraud and abusive disputes, our servers automatically record and cryptographically retain binding transaction evidence, including IP address, timestamps, accepted policy versions, consent checkbox logs, receipt file SHA-256 hashes, and account/tool access telemetry.',
        ],
        bullets: [
          'Submitting forged, edited, duplicated, or previously used payment receipts or transaction IDs (TXIDs) results in immediate permanent ban and blacklisting.',
          'You expressly agree that Digital Art House server logs, consent timestamps, IP logs, and access telemetry constitute conclusive, binding proof of authorization and full digital delivery in any bank, card network, payment processor, or legal dispute.',
        ],
      },
      {
        heading: '5. Certificates & Non-Academic Status',
        paragraphs: [
          'Eligible members who complete required milestones may unlock a digital Certificate of Participation issued by Digital Art House (Design & Technology Community). This certificate recognizes practical community participation only and is not a government-accredited diploma, university degree, or state license.',
        ],
      },
      {
        heading: '6. Strict Limitation of Liability & Indemnification',
        paragraphs: [
          'Podsy Pro and all community tools are provided strictly "AS IS" and "AS AVAILABLE" without warranties of any kind, express or implied, including merchantability, fitness for a particular purpose, or uninterrupted availability.',
          'To the maximum extent permitted by applicable law, Digital Art House and its contributors shall never be liable for indirect, incidental, punitive, or consequential damages, lost profits, store suspensions, marketplace policy changes, or lost data. Total aggregate liability for any claim arising out of or related to the platform shall in no event exceed the exact net amount actually paid by you to Digital Art House during the thirty (30) days immediately preceding the event giving rise to the claim.',
          'You agree to indemnify and hold harmless Digital Art House and its community operators from any claim, penalty, chargeback fee, copyright complaint, or legal cost arising from your store operations, marketing statements, or breach of these Terms.',
        ],
      },
    ],
  },
  privacy: {
    slug: 'privacy',
    title: 'Privacy Policy',
    subtitle:
      'How Digital Art House collects, secures, and retains account, affiliate, and anti-fraud audit data.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Data We Collect',
        paragraphs: [
          'Digital Art House collects only the data required to deliver platform access, verify payments, manage affiliate commissions, and maintain strict security against fraud.',
        ],
        bullets: [
          'Identity & Account Data: full name, email address, phone/WhatsApp number, preferred language, and optional store handles or social media channels.',
          'Payment & Affiliate Verification Data: payment references, uploaded transfer receipts, receipt SHA-256 cryptographic hashes, and affiliate payout destination details (e.g., bank, Payoneer, e-wallet, or USDT address).',
          'Security & Anti-Fraud Telemetry: signup and login IP addresses, user-agent headers, policy consent timestamps, accepted terms version numbers, referral attribution logs, and workspace access timestamps.',
        ],
      },
      {
        heading: '2. Lawful Purposes of Processing',
        paragraphs: [
          'Your data is processed strictly for: (a) provisioning and securing your account and workspace tools, (b) manually or automatically verifying payments and preventing duplicate/forged receipts, (c) calculating and paying 30-day affiliate commissions and blocking self-referrals, (d) sending transactional operational emails, and (e) defending Digital Art House against chargebacks, fraud, and legal claims.',
          'We never sell, rent, or trade member or affiliate personal data to third-party data brokers.',
        ],
      },
      {
        heading: '3. Security Retention & Chargeback Evidence Exception',
        paragraphs: [
          'Account data is stored on encrypted cloud infrastructure with role-based access controls and server-side authorization. You may request access, correction, or account closure by emailing support@podsy.pro.',
          'Important Legal Retention Exception: Even if you request account deletion, Digital Art House reserves the right to retain anonymized or minimal legal audit records—including consent logs, IP addresses, payment references, receipt hashes, and access timestamps—for as long as reasonably required to prevent repeat fraud, enforce permanent bans, reconcile affiliate accounting, or defend against payment disputes and chargebacks.',
        ],
      },
    ],
  },
  refund: {
    slug: 'refund',
    title: 'Refund, Cancellation & Chargeback Policy',
    subtitle:
      'Strict final-sale rules for immediately delivered digital access, narrow technical exceptions, and zero-tolerance chargeback protection.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Strict Final-Sale Rule for Digital Access',
        paragraphs: [
          'Because Podsy Pro provides immediate access to proprietary digital curriculum, downloadable templates, 365-day workflows, niche datasets, and browser-based generator applications that cannot be physically returned once viewed or unlocked, ALL APPROVED SALES ARE FINAL AND NON-REFUNDABLE.',
          'Once your account is activated, your membership role is upgraded, or any digital asset, lesson, template, or tool is made accessible to your account, you expressly waive any statutory withdrawal, cooling-off, or cancellation right (including EU Consumer Rights Directive Art. 16(m), Turkish Distance Contracts Regulation Art. 15/ğ, and applicable digital commerce finality rules).',
        ],
      },
      {
        heading: '2. Situations Strictly Ineligible for Refund',
        paragraphs: [
          'To protect our community and prevent digital piracy ("buy-download-refund" abuse), refunds are strictly denied in all of the following cases:',
        ],
        bullets: [
          'Change of mind, lack of time, personal scheduling conflicts, or choosing not to log in after access has been granted.',
          'Any account that has logged in, viewed lessons, opened software studios, exported templates, or accessed member resources.',
          'Dissatisfaction with personal store revenue, Etsy account verification outcomes, third-party marketplace fees, or third-party store suspensions.',
          'Accounts terminated or suspended for credential sharing, scraping, piracy, forged receipts, abusive conduct, or violation of our Terms.',
        ],
      },
      {
        heading: '3. Exclusive Narrow Technical Exceptions',
        paragraphs: [
          'A refund or credit adjustment may be considered solely at Digital Art House’s verified discretion in only two strictly documented circumstances:',
        ],
        bullets: [
          'Verified Duplicate Payment: You were demonstrably charged twice for the exact same membership tier on the same account due to a processing error, reported within 7 calendar days with proof of both transactions.',
          'Unresolved Non-Activation Failure: Your verified payment was received by us, zero account access was ever activated, and our support team fails to restore access within 72 business hours after receiving your written notice at support@podsy.pro.',
        ],
      },
      {
        heading: '4. Zero-Tolerance Chargeback & Payment Dispute Shield',
        paragraphs: [
          'Initiating an unauthorized bank chargeback, card reversal, or false "item not received / unauthorized transaction" claim after submitting payment and receiving digital access is a severe breach of contract and constitutes payment fraud.',
        ],
        bullets: [
          'Immediate Permanent Termination: Any dispute or chargeback triggers immediate revocation of platform access, certificates, and all pending or approved affiliate commissions.',
          'Binding Evidence Submission: We will submit your complete cryptographic audit dossier—including checkout IP address, timestamped consent logs, accepted waiver checkboxes, receipt hash, and account/tool access logs—directly to your bank or payment processor to contest and defeat the dispute.',
          'Dispute Cost & Fraud Blacklisting: The disputing user remains responsible for any chargeback administration fees incurred, and their identity, email, phone, and IP fingerprint are permanently blacklisted across all Digital Art House services.',
        ],
      },
    ],
  },
  cookies: {
    slug: 'cookies',
    title: 'Cookie & Tracking Policy',
    subtitle:
      'Essential authentication, security, language, and referral attribution storage used on podsy.pro.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Strictly Necessary & Security Cookies',
        paragraphs: [
          'Podsy Pro uses essential first-party cookies and local browser storage to maintain authenticated sessions, remember your chosen language (EN / TR / ID) and theme, enforce CSRF/rate-limit security protections, and prevent unauthorized account sharing.',
        ],
      },
      {
        heading: '2. Affiliate Referral Attribution',
        paragraphs: [
          'When you visit podsy.pro, join.podsy.pro, or form.podsy.pro through a partner link containing a ?ref= code, we may store that referral code temporarily so the referring partner is properly credited if you later complete a verified enrollment. Blocking essential cookies may prevent login or referral attribution from functioning properly.',
        ],
      },
    ],
  },
  delivery: {
    slug: 'delivery',
    title: 'Digital Delivery Policy',
    subtitle:
      'Exact rules defining how and when digital access is delivered and legally completed.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. 100% Electronic Fulfillment',
        paragraphs: [
          'All Podsy Pro memberships, curriculum modules, 365-day workflows, generator applications, templates, and digital certificates are delivered strictly online through podsy.pro and its official subdomains. No physical goods are shipped.',
        ],
      },
      {
        heading: '2. Verification Window & Completion of Delivery',
        paragraphs: [
          'For bank transfers, e-wallet transfers, or crypto/manual payment verifications, activations are typically completed within 1 to 24 hours after our verification team validates the authentic receipt against incoming funds.',
          'Legal Completion of Delivery: Digital delivery is legally complete at the exact timestamp our system upgrades your account role to active membership and sends your access confirmation email or dashboard unlock—regardless of when you choose to sign in or how many modules you consume.',
        ],
      },
      {
        heading: '3. Accurate Contact & Receipt Integrity',
        paragraphs: [
          'You are solely responsible for providing a valid, accessible email address and genuine, unaltered payment proof. Submitting forged, cropped, manipulated, or recycled transfer receipts results in permanent rejection without activation and immediate anti-fraud blacklisting.',
        ],
      },
    ],
  },
  'acceptable-use': {
    slug: 'acceptable-use',
    title: 'Acceptable Use, IP & Anti-Fraud Policy',
    subtitle:
      'Strict community rules protecting Digital Art House intellectual property, platform integrity, and genuine members.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Zero-Tolerance Prohibited Activities',
        paragraphs: [
          'Every member, visitor, and affiliate must strictly refrain from any of the following prohibited actions:',
        ],
        bullets: [
          'Account Sharing & Group-Buys: Sharing passwords, cookies, or active sessions with third parties, agencies, or group-buy pools.',
          'Piracy & Redistribution: Copying, screen-recording, scraping, mirroring, reselling, or leaking Podsy Pro lessons, 365-day checklists, templates, niche datasets, or software outputs.',
          'Payment & Receipt Fraud: Uploading edited screenshots, fake bank confirmations, replayed TXIDs, stolen payment instruments, or initiating fraudulent chargebacks.',
          'Affiliate Manipulation: Self-referrals (matching email, phone, IP, device, or payout account), cookie stuffing, brand-bidding on "Podsy Pro" or "Digital Art House", fake income claims, or spam.',
          'Technical Abuse: Attempting to bypass paywalls, probe APIs, automate bulk requests, reverse-engineer tools, or disrupt server stability.',
        ],
      },
      {
        heading: '2. Intellectual Property Ownership',
        paragraphs: [
          'You retain ownership of original digital designs you independently create for your own online store using our tools. However, you obtain zero ownership rights over the Podsy Pro platform, software source code, training curriculum, or Digital Art House branding. You are strictly responsible for ensuring your store listings do not infringe any third-party trademarks or copyrights.',
        ],
      },
      {
        heading: '3. Immediate Enforcement Without Refund',
        paragraphs: [
          'Any breach of this policy authorizes Digital Art House to immediately suspend or permanently terminate your account, invalidate issued certificates, forfeit all unpaid affiliate commissions, block associated IP/device fingerprints, and pursue full recovery of actual damages and legal costs where warranted.',
        ],
      },
    ],
  },
  disclaimer: {
    slug: 'disclaimer',
    title: 'Earnings, Income & Independence Disclaimer',
    subtitle:
      'Transparent disclosure of zero income guarantees and strict independence from third-party marketplaces.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. No Guaranteed Income or Profit',
        paragraphs: [
          'Digital Art House and Podsy Pro provide practical educational frameworks, workflow tools, and community resources. We do NOT promise, imply, or guarantee any specific revenue, profit margin, order volume, or timeframe.',
          'Any milestone figures, profit calculators, or member examples displayed on our websites are strictly illustrative modeling tools—not predictions or promises of your individual results. Every business carries financial risk, and your outcomes depend exclusively on your own effort, product quality, market demand, pricing, and compliance.',
        ],
      },
      {
        heading: '2. Strict Independence From Marketplaces',
        paragraphs: [
          'Digital Art House and Podsy Pro are completely independent and are NOT affiliated with, sponsored by, endorsed by, or partnered with Etsy, Inc., Amazon, Shopify, Shopee, Payoneer, or any banking/payment institution.',
          'Third-party marketplaces independently control seller verification, listing policies, fees, reserves, and shop suspensions. Digital Art House bears zero liability for third-party account actions, fee changes, or algorithm shifts.',
        ],
      },
      {
        heading: '3. Not Financial, Legal, or Tax Advice',
        paragraphs: [
          'Nothing on podsy.pro constitutes formal legal, accounting, investment, or tax advice. Members and affiliates are solely responsible for declaring their own income and complying with all local tax and business regulations.',
        ],
      },
    ],
  },
  'ai-disclosure': {
    slug: 'ai-disclosure',
    title: 'AI & Automation Disclosure',
    subtitle:
      'Transparent explanation of AI-assisted workflows, creative tools, and user review responsibilities.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. How AI Tools Operate Inside Podsy Pro',
        paragraphs: [
          'Selected browser tools, research assistants, mockup generators, and editorial guides within Podsy Pro utilize modern AI and algorithmic automation to accelerate drafting, research, and layout preparation.',
        ],
      },
      {
        heading: '2. Mandatory Human Review & Marketplace Compliance',
        paragraphs: [
          'Automated and AI-assisted outputs may occasionally contain inaccuracies or require creative refinement. You are solely responsible for inspecting, customizing, and verifying every design, title, tag, and description prior to publishing, and for complying with Etsy or any other marketplace’s AI disclosure and originality policies.',
        ],
      },
    ],
  },
  affiliate: {
    slug: 'affiliate',
    title: 'Affiliate Partner Agreement & Payout Rules',
    subtitle:
      'Open creator partnership terms, 30-day same-day-next-month payout schedule, strict compliance rules, and anti-fraud clawbacks.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Open Participation Without Paid Enrollment',
        paragraphs: [
          'Anyone aged 18 or older—including content creators, community builders, and existing members—may create a free Affiliate Profile directly at podsy.pro/affiliate without purchasing a paid course or student membership.',
          'Affiliates act strictly as independent promotional partners—never as employees, agents, legal representatives, or co-venturers of Digital Art House.',
        ],
      },
      {
        heading: '2. 30-Day Same-Day-Next-Month Commission Maturity',
        paragraphs: [
          'Eligible commissions are calculated on verified, net paid enrollments attributed to your unique referral link (?ref=CODE) at your active commission rate (default 20%, unless a custom tier is approved by Digital Art House).',
          'Exact 30-Day Maturity Rule: Every approved referral payment enters a mandatory 30-day verification and anti-chargeback hold. A payment approved on a given calendar day matures and becomes payable on the exact same calendar day of the following month (for example, a payment approved on the 15th becomes payable on the 15th of the next month; end-of-month dates such as the 31st clamp to the final calendar day of the shorter following month).',
        ],
        bullets: [
          'Minimum Payout Threshold: Matured commissions are transferred once your eligible payable balance reaches the equivalent of $50 USD (balances below threshold automatically roll over without expiring).',
          'Supported Payout Channels: Bank Transfer, GoPay, ShopeePay, Payoneer, or USDT (TRC20 / BEP20), subject to accurate payout details provided in your Affiliate Profile.',
          'Affiliates are solely responsible for verifying their payout destination address and fulfilling their own local tax obligations.',
        ],
      },
      {
        heading: '3. Strict Promotional Standards & FTC/Consumer Compliance',
        paragraphs: [
          'Protecting the reputation of Digital Art House is mandatory. All affiliate content (Reels, TikToks, YouTube videos, Stories, blogs, or private messages) must remain 100% honest and compliant:',
        ],
        bullets: [
          'Mandatory Disclosure: Clearly disclose your affiliate relationship (e.g., #affiliate or #partner) when sharing referral links.',
          'Zero Fake Income Promises: You must NEVER promise guaranteed income, overnight wealth, "passive income guaranteed", or fabricate fake screenshots/sales dashboards.',
          'No Brand-Bidding or Impersonation: You may not run paid search ads bidding on "Podsy Pro" or "Digital Art House" keywords, nor impersonate official support accounts.',
        ],
      },
      {
        heading: '4. Anti-Fraud Controls, Clawbacks & Commission Forfeiture',
        paragraphs: [
          'Digital Art House enforces automated and manual anti-fraud screening on every referral event. Commissions are strictly voided, reversed, or permanently forfeited under any of the following conditions:',
        ],
        bullets: [
          'Self-Referrals: Referring yourself, your own household, or accounts sharing matching email, phone number, IP address, device fingerprint, or payout details.',
          'Refunded, Rejected, or Disputed Orders: If a referred buyer cancels, receives a technical refund, uses a forged receipt, or initiates a bank chargeback, the associated commission is automatically clawed back.',
          'Policy Violation Forfeiture: Engaging in false income claims, spam, cookie stuffing, impersonation, or collusive fraud results in immediate termination of your affiliate profile and permanent forfeiture of all pending and unpaid commissions.',
        ],
      },
    ],
  },
  contact: {
    slug: 'contact',
    title: 'Contact & Community Support',
    subtitle:
      'Official support channels, response schedule, and legal notice contact for Digital Art House.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Official Support & Compliance Desk',
        paragraphs: [
          'For account activations, payment receipt verification, affiliate payouts, technical assistance, privacy requests, or formal legal notices, contact us exclusively through our official email address:',
        ],
        bullets: [
          'Official Email: support@podsy.pro',
          'Support Hours: Monday – Saturday, 09:00 – 18:00 WIB (UTC+7)',
          'Standard Response Target: Within 24 business hours',
        ],
      },
      {
        heading: '2. Community Identity',
        paragraphs: [
          'Podsy Pro Digital Art Academy is developed and operated by Digital Art House — a global Design & Technology Community. To expedite support or verification, please include your account email, referral code (if applicable), selected plan, and payment reference.',
        ],
      },
    ],
  },
};

const TR_DOCS: Record<LegalSlug, LegalDocument> = {
  terms: {
    slug: 'terms',
    title: 'Hizmet Şartları ve Üyelik Sözleşmesi',
    subtitle:
      'Digital Art House Tasarım ve Teknoloji Topluluğu tarafından sunulan Podsy Pro Digital Art Academy erişimi, anti-fraud kuralları ve sorumluluk sınırları.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Topluluk Kimliği ve Bağlayıcı Kabul',
        paragraphs: [
          'İşbu Hizmet Şartları, siz ("Üye", "Kullanıcı" veya "İş Ortağı / Affiliate") ile podsy.pro ve alt alan adları üzerinden Podsy Pro Digital Art Academy ekosistemini işleten bağımsız bir Tasarım ve Teknoloji Topluluğu olan Digital Art House ("Digital Art House", "Topluluk", "biz") arasında hukuken bağlayıcı bir sözleşmedir.',
          'Digital Art House bir ticari şirket, üniversite, finansal danışman veya pazaryeri temsilcisi değil; bir tasarım ve teknoloji topluluğudur. Hesap oluşturarak, affiliate profili açarak, ödeme/dekont bildirerek veya herhangi bir eğitim, şablon ya da yazılıma erişerek en az 18 yaşında olduğunuzu ve işbu Şartlar ile İade Politikası, Anti-Fraud & Kabul Edilebilir Kullanım Politikası, Kazanç Reddi, Gizlilik Politikası ve Affiliate Sözleşmesini gayrikabili rücu kabul ettiğinizi beyan edersiniz.',
        ],
      },
      {
        heading: '2. Sıkı Bireysel Kullanım Lisansı ve Fesih Yetkisi',
        paragraphs: [
          'Ödemeniz doğrulandığında Digital Art House, yalnızca sizin adınıza tanımlı eğitim modülleri, şablonlar ve web tabanlı üretim araçlarına erişim için sınırlı, kişiye özel, devredilemez, alt lisanslanamaz ve geri alınabilir bir kullanım hakkı tanır.',
          'Üyelik yalnızca bireysel kullanım hakkı sağlar; müfredat, videolar, 365 günlük rehber akışları, yazılım kodları, promptlar, niş verileri ve marka unsurları üzerindeki tüm fikri mülkiyet hakları münhasıran Digital Art House topluluğuna aittir.',
        ],
        bullets: [
          'Bir hesap yalnızca tek bir gerçek kişi tarafından kullanılabilir. Şifre paylaşımı, ortak alım (group-buy), hesap devri veya eşzamanlı çoklu lokasyon paylaşımı kesinlikle yasaktır.',
          'Herhangi bir ders, şablon, veri seti veya aracın ekran kaydını almak, kopyalamak, kazımak (scraping), yeniden satmak veya sızdırmak sözleşmenin ağır ihlalidir ve iadesiz kalıcı kapatma sebebidir.',
          'Digital Art House; dolandırıcılık, sahte dekont, haksız chargeback (ters ibraz), hakaret/itibar zedeleme veya kural ihlali tespitinde önceden bildirimde bulunmaksızın erişimi iadesiz sonlandırma hakkını saklı tutar.',
        ],
      },
      {
        heading: '3. Anında Dijital İfa ve Cayma Hakkından Açık Feragat',
        paragraphs: [
          'Podsy Pro bünyesindeki tüm üyelikler, eğitim içerikleri, dijital şablonlar ve tarayıcı içi araçlar elektronik ortamda anında ifa edilen gayrimaddi dijital içerik ve hizmetlerdir.',
          'Ödeme adımını tamamlayarak veya ödeme doğrulaması göndererek hizmetin derhâl ifa edilmesini talep etmiş olursunuz. 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği’nin 15/ğ maddesi (elektronik ortamda anında ifa edilen hizmetler veya tüketiciye anında teslim edilen gayrimaddi mallar) ile uluslararası dijital ticaret istisnaları uyarınca, erişiminizin aktif edildiği andan itibaren cayma hakkınızın bulunmadığını açıkça kabul edersiniz.',
        ],
      },
      {
        heading: '4. Ödeme Doğrulama, Anti-Fraud ve Kesin Delil Sözleşmesi',
        paragraphs: [
          'Program katkı payları işlem öncesinde desteklenen para birimlerinde (USD, TRY veya IDR) şeffaf biçimde gösterilir. Etsy mağaza açılış ücreti, alan adı, baskı/POD giderleri veya vergisel yükümlülükler gibi üçüncü taraf masraflar ilgili kurumlara doğrudan ödenir ve üyeliğe dâhil değildir.',
          'Topluluğumuzu sahtecilik ve haksız itirazlara karşı korumak amacıyla sunucularımız; kayıt/onay IP adresi, tarih-saat damgaları, onaylanan politika sürümleri, onay kutusu logları, yüklenen dekontların SHA-256 kriptografik özetleri ve panel/araç erişim kayıtlarını otomatik olarak saklar.',
        ],
        bullets: [
          'Üzerinde oynanmış, sahte, kırpılmış veya daha önce başka bir işlemde kullanılmış dekont / işlem kodu (TXID) gönderilmesi kalıcı yasaklama ve kara liste sebebidir.',
          'Hukuk Muhakemeleri Kanunu (HMK) m. 193 kapsamında kesin delil sözleşmesi niteliğinde olmak üzere; banka itirazları, ters ibraz (chargeback) süreçleri ve tüm uyuşmazlıklarda Digital Art House sunucu loglarının, IP/zaman damgalarının, dekont hash kayıtlarının ve erişim kayıtlarının bağlayıcı ve kesin delil teşkil edeceğini kabul edersiniz.',
        ],
      },
      {
        heading: '5. Katılım Sertifikası ve Akademik Olmayan Statü',
        paragraphs: [
          'Gerekli aşamaları tamamlayan üyelere Digital Art House (Tasarım ve Teknoloji Topluluğu) tarafından dijital Katılım Sertifikası verilebilir. Bu belge yalnızca uygulamalı topluluk katılımını gösterir; devlet onaylı diploma, üniversite derecesi veya resmî meslek ruhsatı değildir.',
        ],
      },
      {
        heading: '6. Sorumluluğun Sınırlandırılması ve Tazminat',
        paragraphs: [
          'Podsy Pro ve tüm araçlar "OLDUĞU GİBİ" ve "MEVCUT OLDUĞU ŞEKİLDE" sunulur; kesintisiz çalışma, belirli bir ticari sonuç veya gelir elde edileceğine dair açık ya da zımni hiçbir garanti verilmez.',
          'Yürürlükteki hukukun izin verdiği azami ölçüde, Digital Art House ve topluluk yöneticileri; dolaylı zararlardan, kâr kaybından, pazaryeri mağaza kapanmalarından veya üçüncü taraf platform değişikliklerinden sorumlu tutulamaz. Her hâlükârda Digital Art House’un toplam sorumluluğu, talebe konu olaydan önceki son otuz (30) gün içinde üye tarafından fiilen ödenmiş net tutarı hiçbir koşulda aşamaz.',
          'Kendi mağaza faaliyetlerinizden, telif/marka ihlallerinizden, haksız chargeback girişimlerinizden veya yanıltıcı affiliate beyanlarınızdan doğabilecek tüm zarar, banka kesintisi ve hukuki masrafları tazmin etmeyi kabul edersiniz.',
        ],
      },
    ],
  },
  privacy: {
    slug: 'privacy',
    title: 'Gizlilik Politikası ve Veri Güvenliği',
    subtitle:
      'Digital Art House tarafından üyelik, affiliate ve anti-fraud denetim verilerinin nasıl işlendiği ve korunduğu.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Toplanan Veriler',
        paragraphs: [
          'Digital Art House yalnızca platform erişimini sağlamak, ödemeleri doğrulamak, affiliate komisyonlarını ödemek ve dolandırıcılığı önlemek için gerekli verileri işler.',
        ],
        bullets: [
          'Kimlik ve Hesap Bilgileri: Ad soyad, e-posta adresi, telefon/WhatsApp numarası, tercih edilen dil ve isteğe bağlı mağaza/sosyal medya kanalları.',
          'Ödeme ve Affiliate Bilgileri: Ödeme referansı, yüklenen dekont dosyası, dekont SHA-256 hash özeti ve affiliate ödeme kanalı bilgileri (banka, Payoneer, e-cüzdan veya USDT adresi).',
          'Güvenlik ve Anti-Fraud Kayıtları: Kayıt/giriş IP adresleri, tarayıcı bilgisi (user-agent), politika onay tarihleri, onaylanan metin sürümleri, referans eşleşme kayıtları ve araç erişim zaman damgaları.',
        ],
      },
      {
        heading: '2. İşleme Amaçları ve Paylaşım Kısıtı',
        paragraphs: [
          'Verileriniz yalnızca hesap aktivasyonu, sahte/mükerrer dekont tespiti, 30 günlük affiliate hak edişlerinin doğrulanması, self-referral (kendi kendini davet) engellemesi, işlem bildirim e-postalarının gönderilmesi ve haksız chargeback/hukuki itirazlara karşı savunma amacıyla işlenir.',
          'Üye ve affiliate verileri kesinlikle üçüncü taraf veri simsarlarına satılmaz veya kiralanmaz.',
        ],
      },
      {
        heading: '3. Güvenlik Saklama İstisnası',
        paragraphs: [
          'Verileriniz şifreli bulut altyapısında ve rol tabanlı erişim denetimiyle saklanır. Hesap kapatma veya bilgi talepleriniz için support@podsy.pro adresine yazabilirsiniz.',
          'Önemli Hukuki Saklama İstisnası: Hesabınızın kapatılmasını talep etseniz dahi Digital Art House; tekrarlayan dolandırıcılığı önlemek, kara liste kurallarını uygulamak, affiliate muhasebesini doğrulamak ve olası banka itirazlarına (chargeback) karşı delil sunmak amacıyla asgari denetim kayıtlarını (IP, onay zaman damgası, ödeme referansı, dekont hash’i ve erişim logları) yasal süreler boyunca saklama hakkını muhafaza eder.',
        ],
      },
    ],
  },
  refund: {
    slug: 'refund',
    title: 'İade, İptal ve Chargeback (Ters İbraz) Politikası',
    subtitle:
      'Anında teslim edilen dijital içerikler için kesin satış kuralı, dar teknik istisnalar ve sıfır toleranslı chargeback koruması.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Dijital Erişimde Kesin Satış ve İadesizlik Kuralı',
        paragraphs: [
          'Podsy Pro; onaylandığı anda erişime açılan özel eğitim içerikleri, 365 günlük iş akışları, indirilebilir şablonlar, doğrulanmış niş listeleri ve tarayıcı tabanlı üretim yazılımları sunar. Dijital içerik ve yazılımlar doğası gereği iade edilemeyeceğinden, ONAYLANAN TÜM SATIŞLAR KESİNDİR VE İADE EDİLMEZ.',
          'Hesabınızın aktif edilmesi veya herhangi bir ders, şablon, veri seti ya da aracın erişiminize açılmasıyla birlikte Mesafeli Sözleşmeler Yönetmeliği m. 15/ğ ("elektronik ortamda anında ifa edilen hizmetler veya tüketiciye anında teslim edilen gayrimaddi mallar") ve uluslararası dijital içerik kuralları gereğince cayma ve iade hakkınız ortadan kalkar.',
        ],
      },
      {
        heading: '2. İadenin Kesinlikle Reddedildiği Durumlar',
        paragraphs: [
          'Dijital korsanlığı ve "satın al-indir-iade iste" suistimalini engellemek için aşağıdaki durumlarda hiçbir koşulda iade yapılmaz:',
        ],
        bullets: [
          'Fikir değişikliği, vakit ayıramama, kişisel plan değişikliği veya erişim tanımlandıktan sonra panele giriş yapmamayı tercih etme.',
          'Panele giriş yapılmış, ders açılmış, araç/stüdyo kullanılmış, şablon görüntülenmiş veya indirilmiş tüm hesaplar.',
          'Kişisel mağaza satış performansı, Etsy kimlik/mağaza onay süreçleri, pazaryeri kesintileri veya üçüncü taraf platform kısıtlamaları.',
          'Şifre paylaşımı, içerik kopyalama, sahte dekont, dolandırıcılık veya kural ihlali nedeniyle kapatılan hesaplar.',
        ],
      },
      {
        heading: '3. Yalnızca İki Dar Teknik İstisna',
        paragraphs: [
          'İade veya mahsup yalnızca aşağıdaki iki belgelenebilir teknik durumda Digital Art House doğrulamasıyla değerlendirilir:',
        ],
        bullets: [
          'Doğrulanmış Mükerrer Tahsilat: Teknik bir hata nedeniyle aynı hesap ve aynı paket için iki kez ödeme alınmış olması ve bunun her iki işlem belgesiyle birlikte 7 takvim günü içinde bildirilmesi.',
          'Giderilemeyen Aktivasyon Hatası: Doğrulanmış ödemenizin hesabımıza ulaşmasına rağmen üyeliğinizin hiç aktif edilmemiş olması ve support@podsy.pro adresine yapılan yazılı bildirimden itibaren 72 iş saati içinde erişimin sağlanamaması.',
        ],
      },
      {
        heading: '4. Sıfır Toleranslı Chargeback (Ters İbraz) Kalkanı',
        paragraphs: [
          'Ödeme yapıp dijital erişimi aldıktan sonra banka veya ödeme kuruluşu üzerinden haksız ters ibraz (chargeback), yetkisiz işlem iddiası veya "hizmet teslim edilmedi" itirazı başlatılması sözleşmenin ağır ihlali ve ödeme dolandırıcılığı teşkil eder.',
        ],
        bullets: [
          'Anında Kalıcı İptal: Haksız itiraz tespit edildiği anda üyelik erişimi, katılım sertifikaları ve bekleyen/onaylı tüm affiliate komisyonları derhâl iptal edilir.',
          'Kriptografik Delil Dosyası Sunumu: Onay IP adresiniz, zaman damgalı sözleşme ve cayma feragati onaylarınız, dekont SHA-256 özeti ve giriş/araç kullanım kayıtlarınız eksiksiz biçimde ilgili banka veya ödeme kuruluşuna sunulur.',
          'Masraf Rücuu ve Kara Liste: Banka/ödeme kuruluşu tarafından yansıtılan ters ibraz işlem ücretleri itirazı başlatan kullanıcıya aittir; ilgili kimlik, e-posta, telefon ve IP bilgileri tüm Digital Art House ekosisteminde kalıcı kara listeye alınır.',
        ],
      },
    ],
  },
  cookies: {
    slug: 'cookies',
    title: 'Çerez ve Oturum Politikası',
    subtitle:
      'podsy.pro üzerinde kullanılan zorunlu oturum, güvenlik, dil ve affiliate referans çerezleri.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Zorunlu ve Güvenlik Çerezleri',
        paragraphs: [
          'Podsy Pro; oturumunuzu güvenli biçimde açık tutmak, dil (TR / EN / ID) ve tema tercihinizi hatırlamak, CSRF/hız sınırı güvenliğini uygulamak ve yetkisiz hesap paylaşımını tespit etmek için zorunlu birinci taraf çerezleri ve tarayıcı depolaması kullanır.',
        ],
      },
      {
        heading: '2. Affiliate Referans Takibi',
        paragraphs: [
          'Bir iş ortağının ?ref= kodlu bağlantısıyla podsy.pro, join.podsy.pro veya form.podsy.pro adresine geldiğinizde, doğru komisyon eşleşmesi yapılabilmesi için referans kodu geçici olarak saklanabilir. Zorunlu çerezlerin engellenmesi giriş veya referans takibinin çalışmamasına yol açabilir.',
        ],
      },
    ],
  },
  delivery: {
    slug: 'delivery',
    title: 'Dijital Teslimat Politikası',
    subtitle:
      'Dijital erişimin nasıl açıldığı ve teslimatın hukuken ne zaman tamamlandığına dair kurallar.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. %100 Elektronik Teslimat',
        paragraphs: [
          'Tüm Podsy Pro üyelikleri, video/yazılı eğitimler, 365 günlük rehber uygulaması, üretim araçları, şablonlar ve dijital sertifikalar yalnızca çevrimiçi olarak podsy.pro ve alt alan adları üzerinden teslim edilir. Fiziksel kargo gönderimi yapılmaz.',
        ],
      },
      {
        heading: '2. Doğrulama Süresi ve Teslimatın Tamamlanması',
        paragraphs: [
          'Havale/EFT, e-cüzdan veya manuel dekontlu ödemelerde doğrulama ve hesap aktivasyonu, ödemenin hesabımıza yansıması ve dekontun teyit edilmesinin ardından genellikle 1 ila 24 saat içinde tamamlanır.',
          'Teslimatın Hukuken Tamamlanması: Sistemimizde üyelik rolünüzün aktif edildiği ve erişim onay bildiriminin oluşturulduğu an dijital teslimat eksiksiz biçimde tamamlanmış sayılır; üyenin panele giriş yapma zamanı veya içeriği ne ölçüde kullandığı teslimatın gerçekleştiğini değiştirmez.',
        ],
      },
      {
        heading: '3. Dekont Bütünlüğü ve Doğru İletişim Bilgisi',
        paragraphs: [
          'Geçerli bir e-posta adresi sağlamak ve üzerinde oynanmamış gerçek ödeme belgesi yüklemek kullanıcının sorumluluğundadır. Sahte, montajlanmış veya daha önce kullanılmış dekont yükleyen başvurular kalıcı olarak reddedilir ve güvenlik kara listesine eklenir.',
        ],
      },
    ],
  },
  'acceptable-use': {
    slug: 'acceptable-use',
    title: 'Kabul Edilebilir Kullanım, Fikri Mülkiyet ve Anti-Fraud Politikası',
    subtitle:
      'Digital Art House fikri mülkiyetini, platform güvenliğini ve dürüst üyeleri koruyan katı kurallar.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Sıfır Toleranslı Yasak Faaliyetler',
        paragraphs: [
          'Her üye, ziyaretçi ve affiliate iş ortağı aşağıdaki eylemlerden kesinlikle kaçınmak zorundadır:',
        ],
        bullets: [
          'Hesap Paylaşımı ve Ortak Alım: Şifre, oturum çerezi veya panel erişiminin üçüncü kişilerle ya da group-buy topluluklarıyla paylaşılması.',
          'Korsanlık ve İzinsiz Dağıtım: Derslerin, 365 günlük görevlerin, niş verilerinin, şablonların veya araç çıktılarının kaydedilmesi, kazınması (scraping), yeniden satılması ya da internette paylaşılması.',
          'Ödeme ve Dekont Sahteciliği: Düzenlenmiş/sahte ekran görüntüsü, mükerrer TXID yüklenmesi, çalıntı ödeme aracı kullanılması veya haksız chargeback açılması.',
          'Affiliate Suistimali: Kendi kendini davet (aynı e-posta, telefon, IP, cihaz veya ödeme hesabı eşleşmesi), cookie stuffing, "Podsy Pro" / "Digital Art House" marka kelimelerine reklam verme, sahte gelir vaadi veya spam.',
          'Teknik Saldırı ve Kısıtlama Aşımı: Ödeme duvarını aşma, API tarama, bot kullanımı, tersine mühendislik veya sunucu kararlılığını bozma girişimleri.',
        ],
      },
      {
        heading: '2. Fikri Mülkiyet Sınırları',
        paragraphs: [
          'Araçlarımızı kullanarak kendi mağazanız için ürettiğiniz özgün tasarımların ticari hakları size aittir; ancak Podsy Pro yazılımı, eğitim müfredatı, veri setleri ve Digital Art House markası üzerinde hiçbir mülkiyet hakkı kazanmazsınız. Mağazanızda yayımladığınız ürünlerin üçüncü taraf marka/telif haklarını ihlal etmemesi tamamen sizin sorumluluğunuzdadır.',
        ],
      },
      {
        heading: '3. İadesiz Derhâl Fesih ve Yaptırım',
        paragraphs: [
          'Bu politikanın ihlali hâlinde Digital Art House; hesabınızı iadesiz ve kalıcı olarak kapatma, düzenlenmiş sertifikaları iptal etme, bekleyen tüm affiliate komisyonlarını sıfırlama, IP/cihaz engeli uygulama ve doğan zararlar için hukuki yollara başvurma hakkına sahiptir.',
        ],
      },
    ],
  },
  disclaimer: {
    slug: 'disclaimer',
    title: 'Kazanç Reddi ve Bağımsızlık Beyanı',
    subtitle:
      'Gelir garantisi verilmediğine ve üçüncü taraf pazaryerlerinden tamamen bağımsız olunduğuna dair şeffaf beyan.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Gelir veya Kâr Garantisi Yoktur',
        paragraphs: [
          'Digital Art House ve Podsy Pro uygulamalı eğitim çerçeveleri, yazılım araçları ve topluluk kaynakları sunar. Hiçbir koşulda belirli bir ciro, kâr marjı, sipariş adedi veya kazanç süresi garanti edilmez.',
          'Web sitemizde yer alan kâr hesaplayıcıları, hedef göstergeleri ve örnek hikâyeler yalnızca planlama amaçlı illüstrasyonlardır. Ticari sonuçlar tamamen kendi emeğinize, ürün kalitenize, pazar talebine, fiyatlamanıza ve istikrarınıza bağlıdır.',
        ],
      },
      {
        heading: '2. Pazaryerlerinden Tam Bağımsızlık',
        paragraphs: [
          'Digital Art House ve Podsy Pro tamamen bağımsızdır; Etsy, Inc., Amazon, Shopify, Shopee, Payoneer veya herhangi bir banka/ödeme kuruluşuyla resmî ortaklığı, sponsorluğu veya yetkili temsilciliği yoktur.',
          'Üçüncü taraf pazaryerlerinin kimlik doğrulama, komisyon oranları, ödeme bekletme veya mağaza askıya alma kararlarından Digital Art House hiçbir şekilde sorumlu tutulamaz.',
        ],
      },
      {
        heading: '3. Finansal, Hukuki veya Vergi Danışmanlığı Değildir',
        paragraphs: [
          'Platformda paylaşılan hiçbir içerik resmî hukuk, mali müşavirlik, yatırım veya vergi danışmanlığı değildir. Üyeler ve affiliate ortakları kendi kazançlarını beyan etmek ve yerel vergi mevzuatına uymakla yükümlüdür.',
        ],
      },
    ],
  },
  'ai-disclosure': {
    slug: 'ai-disclosure',
    title: 'Yapay Zekâ ve Otomasyon Beyanı',
    subtitle:
      'Yapay zekâ destekli araçların işleyişi ve kullanıcının kontrol sorumluluğu.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Platform İçi Yapay Zekâ Kullanımı',
        paragraphs: [
          'Podsy Pro bünyesindeki bazı tarayıcı araçları, araştırma asistanları, mockup üreticileri ve blog içerikleri; taslak oluşturma, SEO analizi ve üretim hızını artırmak amacıyla modern yapay zekâ ve otomasyon sistemlerinden yararlanır.',
        ],
      },
      {
        heading: '2. İnsan Denetimi ve Pazaryeri Uyumu',
        paragraphs: [
          'Otomatik ve yapay zekâ destekli çıktılar her zaman kullanıcı tarafından gözden geçirilmeli, özgünleştirilmeli ve doğrulanmalıdır. Yayınlanan her tasarım, başlık ve açıklamanın Etsy ve diğer pazaryerlerinin yapay zekâ beyanı ve telif kurallarına uygun olması münhasıran kullanıcının sorumluluğundadır.',
        ],
      },
    ],
  },
  affiliate: {
    slug: 'affiliate',
    title: 'Affiliate (İş Ortaklığı) Sözleşmesi ve Ödeme Kuralları',
    subtitle:
      'Kayıtsız/ücretsiz affiliate profili oluşturma, 30 günlük (gelecek ayın aynı günü) komisyon vadesi ve katı anti-fraud kesinti kuralları.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Ücretli Üyelik Gerektirmeyen Açık Katılım',
        paragraphs: [
          '18 yaşından büyük herkes—içerik üreticileri, topluluk liderleri ve mevcut üyeler—ücretli bir kurs veya öğrenci paketi satın almadan doğrudan podsy.pro/tr/affiliate sayfasından ücretsiz Affiliate Profili oluşturabilir.',
          'Affiliate iş ortakları Digital Art House’un çalışanı, acentesi veya yasal temsilcisi değildir; tamamen bağımsız tanıtım ortağı statüsündedir.',
        ],
      },
      {
        heading: '2. 30 Günlük Vade (Gelecek Ayın Aynı Günü Ödeme Kuralı)',
        paragraphs: [
          'Komisyonlar, size özel referans bağlantınız (?ref=KOD) üzerinden gelen ve ödemesi doğrulanarak onaylanan net üyelik satışları üzerinden aktif komisyon oranınızla (varsayılan %20; özel anlaşma yoksa) hesaplanır.',
          'Net 30 Gün / Gelecek Ayın Aynı Günü Kuralı: Onaylanan her referans ödemesi, olası iade/chargeback ve güvenlik kontrolleri için 30 günlük bekleme sürecine alınır. Bugün onaylanan bir ödemenin komisyonu, gelecek ayın aynı takvim gününde hak edişe dönüşerek hesabınıza ödenmeye hazır hâle gelir (örneğin ayın 15’inde onaylanan ödemenin komisyonu gelecek ayın 15’inde ödenir; 31’i gibi kısa aylarda bulunmayan tarihler ilgili ayın son gününe yuvarlanır).',
        ],
        bullets: [
          'Minimum Ödeme Eşiği: Vadesi dolan komisyonlar, toplam ödenebilir bakiye 50 USD karşılığına ulaştığında hesabınıza aktarılır (eşiğin altındaki tutarlar yanmaz, sonraki ödemeye devreder).',
          'Desteklenen Ödeme Kanalları: Banka Havalesi, Payoneer, GoPay, ShopeePay veya USDT (TRC20 / BEP20). Doğru ödeme bilgisi girmek tamamen affiliate ortağının sorumluluğundadır.',
          'Affiliate ortakları kendi gelirlerine ilişkin yerel vergi yükümlülüklerinden bizzat sorumludur.',
        ],
      },
      {
        heading: '3. Katı Tanıtım ve İçerik Uyum Kuralları',
        paragraphs: [
          'Digital Art House itibarını ve tüketici haklarını korumak adına tüm tanıtım içerikleri (Reels, TikTok, YouTube, Story, blog vb.) aşağıdaki kurallara uymak zorundadır:',
        ],
        bullets: [
          'Açık İş Birliği Beyanı: Referans bağlantısı paylaşılan içeriklerde #işbirliği / #affiliate / #reklam ibaresi açıkça belirtilmelidir.',
          'Sahte Kazanç Vaadi Yasağı: "Kesin kazanç", "garanti dolar geliri", "oturduğun yerden zengin ol" gibi yanıltıcı ifadeler veya sahte satış ekran görüntüleri kesinlikle yasaktır.',
          'Marka İhlali Yasağı: "Podsy Pro" veya "Digital Art House" marka kelimelerine ücretli reklam çıkılamaz, resmî destek hesabı gibi davranılamaz.',
        ],
      },
      {
        heading: '4. Anti-Fraud Denetimi, Geri Alma (Clawback) ve Hak Kaybı',
        paragraphs: [
          'Her referans işlemi otomatik ve manuel anti-fraud taramasından geçer. Aşağıdaki durumların herhangi birinde ilgili komisyon derhâl iptal edilir veya birikmiş tüm bakiye kalıcı olarak sıfırlanır:',
        ],
        bullets: [
          'Self-Referral (Kendi Kendini Davet): Aynı e-posta, telefon, IP adresi, cihaz parmak izi veya aynı ödeme hesabıyla yapılan kendi kendine kayıtlar.',
          'İptal, Sahte Dekont veya Chargeback: Referans edilen alıcının ödemesinin teknik olarak iade edilmesi, sahte dekont çıkması veya bankadan ters ibraz (chargeback) açması hâlinde komisyon otomatik olarak geri çekilir.',
          'Kural İhlali Nedeniyle Hak Kaybı: Sahte kazanç vaadi, spam, cookie stuffing, marka taklidi veya organize dolandırıcılık tespitinde affiliate profili kalıcı olarak kapatılır ve ödenmemiş tüm komisyon hakları geri alınamaz biçimde düşer.',
        ],
      },
    ],
  },
  contact: {
    slug: 'contact',
    title: 'İletişim ve Topluluk Desteği',
    subtitle:
      'Digital Art House resmî destek kanalı, çalışma saatleri ve yasal bildirim adresi.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Resmî Destek ve Uyum Masası',
        paragraphs: [
          'Hesap aktivasyonu, ödeme dekontu doğrulaması, affiliate ödemeleri, teknik destek, gizlilik talepleri veya hukuki bildirimler için yalnızca resmî e-posta kanalımızdan bize ulaşın:',
        ],
        bullets: [
          'Resmî E-posta: support@podsy.pro',
          'Destek Saatleri: Pazartesi – Cumartesi, 09:00 – 18:00 WIB (UTC+7)',
          'Ortalama Yanıt Süresi: İş günlerinde 24 saat içinde',
        ],
      },
      {
        heading: '2. Topluluk Kimliği',
        paragraphs: [
          'Podsy Pro Digital Art Academy, bir Tasarım ve Teknoloji Topluluğu olan Digital Art House tarafından geliştirilmekte ve işletilmektedir. İşleminizin hızlanması için mesajınızda hesap e-postanızı, varsa referans kodunuzu ve ödeme referans numaranızı belirtin.',
        ],
      },
    ],
  },
};

const ID_DOCS: Record<LegalSlug, LegalDocument> = {
  terms: {
    slug: 'terms',
    title: 'Syarat & Ketentuan Layanan',
    subtitle:
      'Ketentuan mengikat untuk akses Podsy Pro Digital Art Academy, perlindungan anti-penipuan, dan batasan tanggung jawab oleh Digital Art House.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Identitas Komunitas & Persetujuan Mengikat',
        paragraphs: [
          'Syarat & Ketentuan ini merupakan perjanjian hukum yang mengikat antara Anda ("Anggota", "Pengguna", atau "Mitra Afiliasi") dan Digital Art House, sebuah Komunitas Desain & Teknologi independen ("Digital Art House", "Komunitas", "kami") yang mengelola ekosistem Podsy Pro Digital Art Academy di podsy.pro beserta seluruh subdomainnya.',
          'Digital Art House adalah komunitas desain dan teknologi—bukan universitas, konsultan keuangan berlisensi, atau perwakilan resmi marketplace pihak ketiga. Dengan membuat akun, mendaftar profil afiliasi, mengirim bukti pembayaran, atau mengakses materi/aplikasi apa pun, Anda menyatakan berusia minimal 18 tahun dan menyetujui secara mutlak seluruh ketentuan ini beserta Kebijakan Refund, Anti-Fraud, Sanggahan Pendapatan, Privasi, dan Perjanjian Afiliasi.',
        ],
      },
      {
        heading: '2. Lisensi Pribadi Ketat & Hak Pencabutan Akses',
        paragraphs: [
          'Setelah pembayaran terverifikasi, Digital Art House memberikan lisensi terbatas, pribadi, non-eksklusif, tidak dapat dipindahtangankan, dan dapat dicabut untuk mengakses materi edukasi, templat, dan aplikasi browser sesuai paket akun Anda.',
          'Seluruh hak kekayaan intelektual atas kurikulum, video, alur kerja 365 hari, aplikasi generator, templat, kode sumber, dan identitas merek tetap menjadi milik eksklusif Digital Art House.',
        ],
        bullets: [
          'Satu akun hanya untuk satu individu. Berbagi kata sandi, patungan akun (group-buy), menjual kembali akun, atau akses massal dilarang keras.',
          'Merekam layar, menyalin, scraping, mendistribusikan ulang, atau membocorkan materi/alat mengakibatkan pemutusan akses permanen tanpa pengembalian dana.',
          'Digital Art House berhak membekukan atau menutup akun secara sepihak tanpa pengembalian dana jika terdeteksi penipuan, chargeback, bukti transfer palsu, atau pelanggaran aturan.',
        ],
      },
      {
        heading: '3. Pemenuhan Digital Seketika & Pelepasan Hak Pembatalan',
        paragraphs: [
          'Seluruh keanggotaan Podsy Pro, pustaka kurikulum, templat, dan alat otomatisasi berbasis web merupakan konten dan layanan digital non-fisik yang diserahkan secara elektronik segera setelah verifikasi.',
          'Dengan menyelesaikan pembayaran atau mengirim konfirmasi transfer, Anda secara sadar meminta aktivasi digital segera dan melepaskan segala hak pembatalan atau pengembalian dana setelah akses akun dibuka atau materi digital tersedia.',
        ],
      },
      {
        heading: '4. Verifikasi Pembayaran, Anti-Fraud & Bukti Audit Mengikat',
        paragraphs: [
          'Kontribusi program ditampilkan dalam mata uang yang didukung (USD, TRY, atau IDR) sebelum transaksi. Biaya eksternal pihak ketiga seperti biaya buka toko Etsy, domain, produksi POD, atau pajak dibayar langsung ke pihak terkait dan tidak termasuk.',
          'Demi melindungi komunitas dari penipuan dan sengketa tidak sah, server kami mencatat dan menyimpan secara kriptografis alamat IP, stempel waktu (timestamp), versi kebijakan yang disetujui, log kotak persetujuan, hash SHA-256 bukti transfer, serta log aktivitas login dan penggunaan alat.',
        ],
        bullets: [
          'Mengunggah bukti transfer palsu, hasil editan, duplikat, atau kode transaksi (TXID) yang sudah pernah dipakai akan langsung ditolak permanen dan masuk daftar hitam.',
          'Anda menyetujui bahwa log server, catatan IP, hash bukti transfer, dan log akses Digital Art House merupakan alat bukti elektronik yang sah dan mengikat sesuai prinsip UU ITE dalam setiap sengketa bank, chargeback, atau proses hukum.',
        ],
      },
      {
        heading: '5. Sertifikat Partisipasi Non-Akademik',
        paragraphs: [
          'Anggota yang menyelesaikan tahapan program dapat memperoleh Certificate of Participation digital dari Digital Art House (Komunitas Desain & Teknologi). Sertifikat ini bukan ijazah resmi pemerintah, gelar universitas, atau lisensi profesi negara.',
        ],
      },
      {
        heading: '6. Pembatasan Tanggung Jawab & Ganti Rugi',
        paragraphs: [
          'Seluruh layanan disediakan "SEBAGAIMANA ADANYA" tanpa jaminan hasil komersial atau ketersediaan tanpa gangguan. Sejauh diizinkan hukum, Digital Art House tidak bertanggung jawab atas kerugian tidak langsung, kehilangan laba, penangguhan toko pihak ketiga, atau perubahan kebijakan marketplace.',
          'Total tanggung jawab agregat Digital Art House untuk klaim apa pun tidak akan pernah melebihi jumlah bersih yang benar-benar Anda bayarkan dalam tiga puluh (30) hari terakhir sebelum kejadian klaim.',
        ],
      },
    ],
  },
  privacy: {
    slug: 'privacy',
    title: 'Kebijakan Privasi',
    subtitle:
      'Cara Digital Art House mengumpulkan, mengamankan, dan menyimpan data akun, afiliasi, dan audit keamanan.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Data yang Dikumpulkan',
        paragraphs: [
          'Digital Art House hanya mengumpulkan data yang dibutuhkan untuk membuka akses platform, memverifikasi pembayaran, memproses komisi afiliasi, dan mencegah penipuan.',
        ],
        bullets: [
          'Data Identitas & Akun: nama lengkap, alamat email, nomor telepon/WhatsApp, bahasa pilihan, dan kanal media sosial/toko opsional.',
          'Data Pembayaran & Afiliasi: referensi transfer, bukti transfer, hash SHA-256 file bukti, serta detail tujuan pencairan komisi afiliasi (Bank, GoPay, ShopeePay, Payoneer, atau USDT).',
          'Telemetri Keamanan & Anti-Fraud: alamat IP pendaftaran/login, user-agent, stempel waktu persetujuan kebijakan, log atribusi referral, dan catatan akses ruang kerja.',
        ],
      },
      {
        heading: '2. Tujuan Penggunaan & Larangan Penjualan Data',
        paragraphs: [
          'Data digunakan semata-mata untuk aktivasi akun, pencegahan bukti transfer palsu/ganda, perhitungan komisi afiliasi 30 hari, pemblokiran self-referral, email operasional, dan pembelaan terhadap sengketa pembayaran/chargeback. Kami tidak pernah menjual data pribadi kepada pihak ketiga.',
        ],
      },
      {
        heading: '3. Retensi Bukti Keamanan & Sengketa',
        paragraphs: [
          'Anda dapat meminta koreksi data atau penutupan akun melalui support@podsy.pro. Namun, demi pencegahan penipuan berulang, penegakan daftar hitam, rekonsiliasi afiliasi, dan pembelaan terhadap chargeback, Digital Art House berhak menyimpan catatan audit minimal (IP, stempel waktu persetujuan, hash bukti pembayaran, dan log akses) sesuai ketentuan hukum yang berlaku.',
        ],
      },
    ],
  },
  refund: {
    slug: 'refund',
    title: 'Kebijakan Refund, Pembatalan & Perlindungan Chargeback',
    subtitle:
      'Aturan penjualan final untuk akses digital instan, pengecualian teknis ketat, dan sanksi tegas terhadap chargeback tidak sah.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Aturan Final-Sale untuk Konten & Akses Digital',
        paragraphs: [
          'Podsy Pro memberikan akses langsung ke kurikulum digital eksklusif, alur kerja 365 hari, templat, daftar niche, dan aplikasi pembuat produk berbasis web yang tidak dapat dikembalikan setelah terbuka. Oleh karena itu, SEMUA TRANSAKSI YANG TELAH DISETUJUI BERSIFAT FINAL DAN TIDAK DAPAT DIKEMBALIKAN (NON-REFUNDABLE).',
          'Segera setelah akun diaktifkan atau materi/alat digital tersedia di dasbor Anda, hak pembatalan atau pengembalian dana dinyatakan berakhir sepenuhnya.',
        ],
      },
      {
        heading: '2. Kondisi yang Mutlak Tidak Memenuhi Syarat Refund',
        paragraphs: [
          'Untuk mencegah pembajakan konten digital, pengembalian dana ditolak mutlak pada kondisi berikut:',
        ],
        bullets: [
          'Berubah pikiran, kurang waktu, atau memilih tidak login setelah akses diberikan.',
          'Akun yang sudah pernah login, membuka pelajaran, menjalankan aplikasi studio, atau mengakses templat.',
          'Hasil penjualan pribadi, proses verifikasi akun Etsy, biaya marketplace, atau penangguhan toko oleh pihak ketiga.',
          'Akun yang ditutup karena berbagi akun, pembajakan, bukti transfer palsu, atau pelanggaran Syarat & Ketentuan.',
        ],
      },
      {
        heading: '3. Dua Pengecualian Teknis Terbatas',
        paragraphs: [
          'Pengembalian dana hanya dapat dipertimbangkan atas verifikasi resmi Digital Art House pada dua kondisi teknis berikut:',
        ],
        bullets: [
          'Pembayaran Ganda Terverifikasi: Anda terbukti tertagih dua kali untuk paket dan akun yang sama akibat gangguan teknis, dilaporkan dalam 7 hari kalender beserta bukti kedua transaksi.',
          'Kegagalan Aktivasi Teknis: Pembayaran sah telah kami terima, akses akun belum pernah dibuka sama sekali, dan tim kami gagal mengaktifkan akses dalam 72 jam kerja sejak laporan tertulis ke support@podsy.pro.',
        ],
      },
      {
        heading: '4. Kebijakan Nol Toleransi Chargeback & Sengketa Palsu',
        paragraphs: [
          'Mengajukan chargeback bank, pembalikan transaksi, atau klaim penipuan palsu setelah memperoleh akses digital merupakan pelanggaran berat dan bentuk penipuan pembayaran.',
        ],
        bullets: [
          'Pemblokiran Permanen Seketika: Akses platform, sertifikat, dan seluruh komisi afiliasi tertunda langsung dibatalkan permanen.',
          'Penyerahan Bukti Audit Lengkap: Kami akan menyerahkan seluruh berkas bukti kriptografis (IP, stempel waktu persetujuan, hash bukti transfer, dan log login/penggunaan alat) kepada bank atau penyedia pembayaran untuk mematahkan sengketa.',
          'Biaya Sengketa & Daftar Hitam: Biaya administrasi sengketa menjadi tanggungan pelaku, dan identitas, email, nomor telepon, serta IP akan diblokir permanen di seluruh layanan Digital Art House.',
        ],
      },
    ],
  },
  cookies: {
    slug: 'cookies',
    title: 'Kebijakan Cookie',
    subtitle:
      'Penyimpanan browser esensial untuk autentikasi, keamanan, bahasa, dan pelacakan referral afiliasi.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Cookie Esensial & Keamanan',
        paragraphs: [
          'Podsy Pro menggunakan cookie pihak pertama dan penyimpanan browser esensial untuk menjaga sesi login, menyimpan preferensi bahasa (ID / EN / TR) dan tema, serta melindungi sistem dari penyalahgunaan akun.',
        ],
      },
      {
        heading: '2. Pelacakan Kode Referral (?ref=)',
        paragraphs: [
          'Saat Anda mengunjungi podsy.pro, join.podsy.pro, atau form.podsy.pro melalui tautan mitra afiliasi (?ref=KODE), kode tersebut dapat disimpan sementara untuk memastikan komisi tercatat dengan benar saat pendaftaran diverifikasi.',
        ],
      },
    ],
  },
  delivery: {
    slug: 'delivery',
    title: 'Kebijakan Pengiriman Digital',
    subtitle:
      'Prosedur aktivasi digital dan penetapan status penyelesaian pengiriman secara hukum.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Pemenuhan 100% Elektronik',
        paragraphs: [
          'Seluruh keanggotaan, pelajaran, aplikasi 365 hari, templat, dan sertifikat Podsy Pro dikirimkan secara digital melalui podsy.pro dan subdomain resminya tanpa pengiriman barang fisik.',
        ],
      },
      {
        heading: '2. Waktu Verifikasi & Penyelesaian Pengiriman',
        paragraphs: [
          'Pembayaran transfer bank, e-wallet, atau konfirmasi manual diverifikasi dan diaktifkan umumnya dalam 1 hingga 24 jam setelah dana dan bukti sah terkonfirmasi.',
          'Status Selesai Pengiriman: Pengiriman digital dianggap selesai penuh secara hukum pada saat peran akun Anda ditingkatkan ke status aktif dan notifikasi akses diterbitkan oleh sistem kami.',
        ],
      },
    ],
  },
  'acceptable-use': {
    slug: 'acceptable-use',
    title: 'Kebijakan Penggunaan, HKI & Anti-Fraud',
    subtitle:
      'Aturan tegas melindungi kekayaan intelektual Digital Art House dan integritas seluruh anggota.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Aktivitas yang Dilarang Keras (Nol Toleransi)',
        paragraphs: [
          'Setiap anggota, pengunjung, dan mitra afiliasi dilarang keras melakukan tindakan berikut:',
        ],
        bullets: [
          'Berbagi akun, kata sandi, sesi login, atau patungan (group-buy) dengan pihak lain.',
          'Merekam layar, menyalin, scraping, menjual ulang, atau membocorkan materi kursus, templat, data niche, dan aplikasi Podsy Pro.',
          'Mengunggah bukti transfer palsu/editan, TXID duplikat, atau mengajukan chargeback tidak sah.',
          'Manipulasi afiliasi: self-referral (email, nomor telepon, IP, perangkat, atau rekening pencairan yang sama), klaim penghasilan palsu, brand-bidding kata kunci "Podsy Pro" / "Digital Art House", atau spam.',
        ],
      },
      {
        heading: '2. Sanksi Pemutusan Permanen',
        paragraphs: [
          'Pelanggaran kebijakan ini memberi hak penuh kepada Digital Art House untuk menutup akun secara permanen tanpa pengembalian dana, mencabut sertifikat, menghanguskan seluruh komisi afiliasi tertunda, dan menempuh jalur hukum bila diperlukan.',
        ],
      },
    ],
  },
  disclaimer: {
    slug: 'disclaimer',
    title: 'Sanggahan Pendapatan & Independensi',
    subtitle:
      'Pengungkapan transparan bahwa tidak ada jaminan penghasilan dan kami independen dari marketplace mana pun.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Tidak Ada Jaminan Pendapatan',
        paragraphs: [
          'Digital Art House dan Podsy Pro menyediakan sistem edukasi, alat produktivitas, dan komunitas belajar. Kami TIDAK menjamin pendapatan, margin laba, atau jumlah pesanan tertentu. Kalkulator laba dan kisah anggota bersifat ilustratif semata.',
        ],
      },
      {
        heading: '2. Independen dari Marketplace Pihak Ketiga',
        paragraphs: [
          'Digital Art House dan Podsy Pro bersifat independen dan tidak berafiliasi dengan, disponsori oleh, atau disahkan oleh Etsy, Amazon, Shopify, Shopee, atau lembaga keuangan mana pun. Segala keputusan verifikasi atau penangguhan toko sepenuhnya berada di tangan marketplace terkait.',
        ],
      },
    ],
  },
  'ai-disclosure': {
    slug: 'ai-disclosure',
    title: 'Pengungkapan AI & Otomasi',
    subtitle:
      'Penjelasan penggunaan alat bantu berbasis AI dan kewajiban peninjauan oleh pengguna.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Penggunaan Alat Bantu AI',
        paragraphs: [
          'Beberapa studio desain, riset kata kunci, dan panduan di Podsy Pro memanfaatkan teknologi AI dan otomasi untuk membantu penyusunan draf serta alur kerja kreatif.',
        ],
      },
      {
        heading: '2. Tanggung Jawab Peninjauan Pengguna',
        paragraphs: [
          'Pengguna wajib memeriksa, memodifikasi, dan memverifikasi setiap keluaran sebelum menerbitkannya ke toko online, serta mematuhi seluruh kebijakan orisinalitas dan pengungkapan AI di Etsy atau marketplace lain.',
        ],
      },
    ],
  },
  affiliate: {
    slug: 'affiliate',
    title: 'Perjanjian Mitra Afiliasi & Aturan Pencairan',
    subtitle:
      'Pendaftaran afiliasi terbuka tanpa wajib membeli kursus, siklus pencairan 30 hari (tanggal sama bulan berikutnya), dan perlindungan anti-fraud ketat.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Pendaftaran Terbuka Tanpa Wajib Daftar Siswa',
        paragraphs: [
          'Siapa pun yang berusia minimal 18 tahun—kreator konten, pegiat komunitas, maupun anggota aktif—dapat membuat Profil Afiliasi gratis langsung di podsy.pro/id/affiliate tanpa perlu membeli paket siswa terlebih dahulu.',
          'Mitra Afiliasi berstatus sebagai mitra promosi independen dan bukan karyawan, agen, atau perwakilan resmi Digital Art House.',
        ],
      },
      {
        heading: '2. Siklus Matang Komisi 30 Hari (Tanggal Sama Bulan Berikutnya)',
        paragraphs: [
          'Komisi dihitung dari pembayaran pendaftaran bersih yang terverifikasi dan disetujui melalui tautan referral unik Anda (?ref=KODE) sesuai tarif komisi aktif Anda (standar 20%).',
          'Aturan 30 Hari / Tanggal Sama Bulan Berikutnya: Setiap pembayaran yang disetujui melewati masa verifikasi dan pengamanan anti-chargeback selama 30 hari. Komisi atas pembayaran yang masuk dan disetujui hari ini akan matang dan siap cair pada tanggal kalender yang sama di bulan berikutnya (misalnya pembayaran disetujui tanggal 15 akan cair pada tanggal 15 bulan berikutnya; tanggal akhir bulan seperti 31 menyesuaikan hari terakhir bulan berikutnya).',
        ],
        bullets: [
          'Ambang Minimum Pencairan: Komisi yang telah matang ditransfer setelah saldo layak bayar mencapai setara $50 USD (saldo di bawah ambang otomatis terakumulasi ke siklus berikutnya).',
          'Metode Pencairan: Transfer Bank, GoPay, ShopeePay, Payoneer, atau USDT (TRC20 / BEP20) sesuai data akurat di Profil Afiliasi Anda.',
          'Mitra Afiliasi bertanggung jawab penuh atas keakuratan rekening pencairan dan kewajiban pajak masing-masing.',
        ],
      },
      {
        heading: '3. Standar Promosi Jujur & Kepatuhan',
        paragraphs: [
          'Seluruh konten promosi (Reels, TikTok, YouTube, Story, atau artikel) wajib mematuhi etika transparansi Digital Art House:',
        ],
        bullets: [
          'Cantumkan keterangan afiliasi yang jelas (misalnya #affiliate atau #partner) saat membagikan tautan referral.',
          'Dilarang keras membuat janji penghasilan pasti, klaim cepat kaya, atau memalsukan tangkapan layar penjualan.',
          'Dilarang memasang iklan berbayar pada kata kunci merek "Podsy Pro" atau "Digital Art House", maupun menyamar sebagai akun layanan resmi.',
        ],
      },
      {
        heading: '4. Anti-Fraud, Pemotongan (Clawback) & Hangusnya Komisi',
        paragraphs: [
          'Setiap transaksi referral melewati pemeriksaan anti-fraud otomatis dan manual. Komisi dibatalkan atau seluruh saldo tertunda hangus permanen apabila terjadi:',
        ],
        bullets: [
          'Self-Referral: Mendaftar dengan tautan sendiri atau akun yang memiliki kesamaan email, nomor telepon, IP, perangkat, atau rekening pencairan.',
          'Refund, Bukti Palsu, atau Chargeback: Jika pembeli yang dirujuk mengalami refund teknis, bukti transfer palsu, atau mengajukan chargeback, komisi terkait otomatis dibatalkan.',
          'Pelanggaran Promosi: Klaim pendapatan palsu, spam, cookie stuffing, atau penipuan terorganisir menyebabkan penutupan profil afiliasi dan hangusnya seluruh komisi yang belum dibayarkan.',
        ],
      },
    ],
  },
  contact: {
    slug: 'contact',
    title: 'Kontak & Dukungan Komunitas',
    subtitle:
      'Saluran resmi layanan dukungan, jam operasional, dan identitas komunitas Digital Art House.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Email Dukungan Resmi',
        paragraphs: [
          'Untuk aktivasi akun, konfirmasi pembayaran, pencairan afiliasi, bantuan teknis, atau pemberitahuan hukum, hubungi kami hanya melalui saluran resmi:',
        ],
        bullets: [
          'Email Resmi: support@podsy.pro',
          'Jam Dukungan: Senin – Sabtu, 09:00 – 18:00 WIB (UTC+7)',
          'Target Balasan: dalam 24 jam pada hari kerja',
        ],
      },
      {
        heading: '2. Identitas Komunitas',
        paragraphs: [
          'Podsy Pro Digital Art Academy dikembangkan dan dikelola oleh Digital Art House — Komunitas Desain & Teknologi. Sertakan email akun, kode referral (jika ada), paket pilihan, dan referensi pembayaran untuk mempercepat verifikasi.',
        ],
      },
    ],
  },
};

const DOCS_BY_LOCALE: Record<SupportedLocale, Record<LegalSlug, LegalDocument>> = {
  en: EN_DOCS,
  tr: TR_DOCS,
  id: ID_DOCS,
};

export function getLegalDocument(locale: string, slug: LegalSlug): LegalDocument {
  const key: SupportedLocale = locale === 'tr' || locale === 'id' ? locale : 'en';
  return DOCS_BY_LOCALE[key][slug];
}

export function getAllLegalLinks(locale: string): Array<{ slug: LegalSlug; title: string }> {
  const key: SupportedLocale = locale === 'tr' || locale === 'id' ? locale : 'en';
  return LEGAL_SLUGS.map((slug) => ({
    slug,
    title: DOCS_BY_LOCALE[key][slug].title,
  }));
}
