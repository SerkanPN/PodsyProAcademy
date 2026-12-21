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
    entityLabel: 'Legal Operator',
    entityValue: 'Digital Art House LTD (United Kingdom)',
    contactLabel: 'Official Contact',
    otherPolicies: 'All Legal & Compliance Policies',
  },
  tr: {
    backToHome: 'Ana sayfaya dön',
    effectiveLabel: 'Yürürlük Tarihi',
    entityLabel: 'Yasal İşletmeci',
    entityValue: 'Digital Art House LTD (Birleşik Krallık)',
    contactLabel: 'Resmî İletişim',
    otherPolicies: 'Tüm Yasal ve Uyum Politikaları',
  },
  id: {
    backToHome: 'Kembali ke beranda',
    effectiveLabel: 'Tanggal Berlaku',
    entityLabel: 'Operator Hukum',
    entityValue: 'Digital Art House LTD (Inggris Raya)',
    contactLabel: 'Kontak Resmi',
    otherPolicies: 'Semua Kebijakan Hukum & Kepatuhan',
  },
};

export function getLegalUiLabels(locale: string) {
  if (locale === 'tr' || locale === 'id') return LEGAL_UI_LABELS[locale];
  return LEGAL_UI_LABELS.en;
}

const EFFECTIVE_DATE = '2026-01-01';

const EN_DOCS: Record<LegalSlug, LegalDocument> = {
  terms: {
    slug: 'terms',
    title: 'Terms of Service',
    subtitle:
      'Governing terms for access to Podsy Pro Digital Art Academy programs, workflow applications, templates, and member resources.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Agreement & Operator Identity',
        paragraphs: [
          'These Terms of Service constitute a legally binding agreement between you and Digital Art House LTD, a company registered in the United Kingdom ("Company", "we", "us"), operating Podsy Pro Digital Art Academy at podsy.pro.',
          'By creating an account, submitting a payment, or accessing any digital training module, software workflow, or resource library, you confirm that you are at least 18 years old and agree to comply with these Terms and all policies linked in our footer.',
        ],
      },
      {
        heading: '2. Scope of License & Permitted Use',
        paragraphs: [
          'Upon verified payment, we grant you a limited, non-exclusive, non-transferable, revocable license to access the specific tier of educational content, templates, and automation workflows assigned to your account.',
          'Access is strictly individual and assigned per active member account. Purchasing a seat grants usage rights only—it does not transfer ownership of our curriculum, video lessons, source code, brand marks, or proprietary templates.',
        ],
        bullets: [
          'You may use the workflow and templates to operate your own independent online store.',
          'You may not resell, sublicense, share credentials, record, mirror, or redistribute any course material or software output.',
          'Attempting to bypass access controls, scrape content, or reverse-engineer our web tools will result in immediate termination without refund.',
        ],
      },
      {
        heading: '3. Pricing, Billing & Direct Third-Party Costs',
        paragraphs: [
          'Program tuition is displayed in supported currencies (USD, TRY, or IDR) prior to purchase. Payment may be processed through authorized online payment channels or verified bank transfer with manual receipt confirmation.',
          'Academy tuition covers only our educational program and included platform tools. External third-party expenses—such as Etsy shop registration fees (approximately $22–$25 USD paid directly to Etsy), domain names, print-on-demand production costs, or optional company formation services—are paid directly to those providers and are not included in tuition.',
        ],
      },
      {
        heading: '4. Certificates & Non-Academic Status',
        paragraphs: [
          'Upon completing required milestones, members may receive a Certificate of Participation issued by Digital Art House LTD. This certificate recognizes practical workshop completion only and is not a government-accredited diploma, academic degree, or licensed professional credential.',
        ],
      },
      {
        heading: '5. Account Security & Suspension',
        paragraphs: [
          'You are responsible for maintaining the confidentiality of your login credentials and all activity conducted through your account. Notify support@podsy.pro immediately if you suspect unauthorized access.',
          'We reserve the right to suspend or permanently close accounts that violate these Terms, our Acceptable Use & IP Policy, or initiate fraudulent chargebacks without contacting support first.',
        ],
      },
      {
        heading: '6. Limitation of Liability & Disclaimers',
        paragraphs: [
          'All educational content and software workflows are provided on an "as is" and "as available" basis without warranties of uninterrupted uptime or specific commercial outcomes. To the fullest extent permitted by applicable law, Digital Art House LTD shall not be liable for indirect, incidental, consequential, or lost-profit damages, including marketplace account suspensions caused by third-party policy violations.',
          'Our aggregate liability for any claim arising from your use of the service shall not exceed the total amount paid by you to the Company during the 12 months preceding the claim.',
        ],
      },
      {
        heading: '7. Governing Law & Updates',
        paragraphs: [
          'These Terms are governed by and construed in accordance with the laws of England and Wales, without regard to conflict-of-law principles. Any dispute that cannot be resolved amicably through support shall be subject to the exclusive jurisdiction of the courts of England and Wales.',
          'We may revise these Terms periodically. Updated versions take effect upon publication on this page with an updated effective date.',
        ],
      },
    ],
  },
  privacy: {
    slug: 'privacy',
    title: 'Privacy Policy',
    subtitle:
      'How Digital Art House LTD collects, protects, processes, and retains personal data in line with UK GDPR and Indonesian PDP principles.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Data We Collect',
        paragraphs: [
          'We collect only the information necessary to authenticate your account, verify enrollment payments, provide learning access, and respond to support requests.',
        ],
        bullets: [
          'Identity & Account Data: full name, email address, chosen language preference, referral identifier, and assigned membership tier.',
          'Transaction & Verification Data: selected plan, currency, amount, transfer reference notes, and uploaded payment receipt images/PDFs when manual verification is used.',
          'Technical & Usage Data: essential session tokens, login timestamps, lesson completion progress, and security audit metadata.',
        ],
      },
      {
        heading: '2. How We Use Your Information',
        paragraphs: [
          'We process your personal data strictly on lawful grounds (contract performance, legal obligation, and legitimate interest) to:',
        ],
        bullets: [
          'Create and authenticate your member session across our learning ecosystem.',
          'Verify manual or online payments, prevent fraud, and maintain accounting records.',
          'Deliver course updates, security notifications, and customer support responses.',
          'Improve curriculum clarity and platform reliability without selling personal data to third parties.',
        ],
      },
      {
        heading: '3. Storage, Encryption & Third-Party Processors',
        paragraphs: [
          'Authentication, structured data, and uploaded verification receipts are hosted using Supabase infrastructure with encryption in transit (TLS) and at rest. Manual payment receipts are stored in private access-restricted buckets accessible solely to authorized billing personnel for verification purposes.',
          'We never store raw payment card numbers or banking passwords on our servers. We do not sell, rent, or trade your personal information to data brokers or advertising networks.',
        ],
      },
      {
        heading: '4. Data Retention',
        paragraphs: [
          'Active account data is retained while your membership remains open. Payment and invoice verification records are retained for up to 7 years where required by tax, accounting, and dispute-prevention obligations.',
        ],
      },
      {
        heading: '5. Your Privacy Rights',
        paragraphs: [
          'Depending on your jurisdiction (including the United Kingdom, EEA, Turkey, and Indonesia), you have the right to request access to, correction of, restriction of, portability of, or deletion of your personal data, subject to statutory record-keeping requirements.',
          'To exercise any privacy right, email support@podsy.pro from your registered account address. We verify identity and respond within 30 calendar days.',
        ],
      },
    ],
  },
  refund: {
    slug: 'refund',
    title: 'Refund & Cancellation Policy',
    subtitle:
      'Clear eligibility rules, dispute resolution steps, and cancellation terms for digital education and software access.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Nature of Digital Products',
        paragraphs: [
          'Podsy Pro Digital Art Academy delivers intangible digital services—including proprietary video training, downloadable templates, prompt frameworks, and web-based workflow tools—that cannot be physically returned once unlocked.',
        ],
      },
      {
        heading: '2. When Refunds Are NOT Available',
        paragraphs: [
          'Once a payment is verified and digital access has been provisioned to your account, tuition fees are generally non-refundable. In particular, refunds are not granted for:',
        ],
        bullets: [
          'Change of mind or lack of personal time after access has been unlocked.',
          'Disagreement with standard marketplace rules (such as Etsy verification fees or 90-day settlement holds).',
          'Third-party store suspensions resulting from trademark infringement, VPN usage, or policy violations.',
          'External expenses paid directly to third-party vendors (Etsy, Printify, LLC agents, banks, or payment apps).',
        ],
      },
      {
        heading: '3. Eligible Refund Exceptions',
        paragraphs: [
          'We review refund requests fairly and approve full or partial refunds in the following verified situations:',
        ],
        bullets: [
          'Duplicate Billing: accidental double payment for the same plan tier.',
          'Verified Technical Failure: a documented platform defect on our side that prevents access to purchased core modules and remains unresolved for more than 7 business days after support is notified.',
          'Non-Delivery Prior to Activation: if you cancel a pending order before account access is provisioned.',
        ],
      },
      {
        heading: '4. Dispute Resolution & Chargeback Policy',
        paragraphs: [
          'Before opening a bank dispute or card chargeback, you agree to contact support@podsy.pro with your account email, transaction reference, and a clear description of the issue. Our team responds within 24 hours and aims to resolve billing inquiries within 7 calendar days.',
          'Approved refunds are issued back to the original payment method within 5–10 business days depending on bank clearing cycles. Filing an unverified chargeback for delivered access may result in immediate account suspension while the dispute is formally contested.',
        ],
      },
      {
        heading: '5. Cancellations & One-Time Plans',
        paragraphs: [
          'One-time enrollment tiers do not auto-renew and require no cancellation. If you enroll in any recurring optional plan in the future, you may request cancellation prior to the next billing date by emailing support@podsy.pro; access remains active until the end of the paid period.',
        ],
      },
    ],
  },
  cookies: {
    slug: 'cookies',
    title: 'Cookie Policy',
    subtitle:
      'Transparent disclosure of essential cookies and browser storage required for secure authentication and language preferences.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. What Are Cookies?',
        paragraphs: [
          'Cookies are small text files stored by your browser when you visit a website. We keep cookie usage strictly minimal to operate authentication safely and remember your selected interface language.',
        ],
      },
      {
        heading: '2. Strictly Necessary Cookies',
        paragraphs: [
          'We use essential, first-party cookies that cannot be disabled without breaking core account login functionality:',
        ],
        bullets: [
          'Authentication Session Cookie (scoped to .podsy.pro in production): maintains your signed-in session securely via Supabase SSR.',
          'CSRF & Security Cookies: protect login forms and payment notice submissions against unauthorized cross-site requests.',
          'Locale Preference Cookie (NEXT_LOCALE): remembers whether you browse in English (EN), Turkish (TR), or Indonesian (ID).',
        ],
      },
      {
        heading: '3. No Invasive Advertising Trackers',
        paragraphs: [
          'Podsy Pro does not sell browsing profiles or deploy intrusive third-party retargeting cookies on our authenticated member workspace. If optional analytics are ever enabled on public pages, they will be configured in privacy-preserving mode.',
        ],
      },
      {
        heading: '4. Managing Cookies',
        paragraphs: [
          'You can clear or block cookies through your browser settings at any time. Blocking strictly necessary cookies will prevent you from signing into your member account and accessing protected training modules.',
        ],
      },
    ],
  },
  delivery: {
    slug: 'delivery',
    title: 'Digital Delivery Policy',
    subtitle:
      'How and when your Podsy Pro Digital Art Academy access, tools, and resources are delivered electronically.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Electronic Delivery Only',
        paragraphs: [
          'All products sold on podsy.pro are 100% digital educational programs, downloadable files, and web-based tools. No physical books, USB drives, prints, or merchandise are shipped by Digital Art House LTD.',
        ],
      },
      {
        heading: '2. Activation Timeline',
        paragraphs: [
          'Delivery times depend on the payment verification method selected at checkout:',
        ],
        bullets: [
          'Verified Manual Bank Transfers: reviewed by our billing team during support hours (Mon–Sat, 09:00–18:00 WIB). Standard activation occurs within 24 hours of receipt submission.',
          'Automated Online Gateways (when enabled): access is typically provisioned within minutes of successful payment confirmation webhook receipt.',
        ],
      },
      {
        heading: '3. Confirmation & Access Instructions',
        paragraphs: [
          'Once activated, your account status upgrades automatically and you can view your payment history inside your personal Dashboard after signing in at podsy.pro/login. All videos, templates, and workflow tools are accessed directly through your browser.',
        ],
      },
      {
        heading: '4. Direct Third-Party Setup Fees Excluded',
        paragraphs: [
          'Electronic delivery of our program does not include third-party service activations. Etsy shop registration fees, print-on-demand order fulfillment, optional LLC filings, and bank account verification requirements remain your responsibility and are settled directly with those external platforms.',
        ],
      },
      {
        heading: '5. Missing Access Support',
        paragraphs: [
          'If more than 24 hours have passed since submitting a valid payment receipt and your account has not been activated, please email support@podsy.pro with your registered email address and payment reference number.',
        ],
      },
    ],
  },
  'acceptable-use': {
    slug: 'acceptable-use',
    title: 'Acceptable Use & IP Policy',
    subtitle:
      'Rules protecting original creative work, intellectual property, community safety, and marketplace compliance.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Zero Tolerance for Piracy & Account Sharing',
        paragraphs: [
          'Every video lesson, curriculum document, listing wizard prompt, PDF template, and software tool inside Podsy Pro is protected by copyright and intellectual property law owned or licensed by Digital Art House LTD.',
        ],
        bullets: [
          'Sharing login credentials with third parties or running group-buy accounts is strictly prohibited.',
          'Downloading, screen-recording, leaking, reselling, or uploading our lessons or templates to external forums, Telegram/WhatsApp groups, or marketplaces is prohibited.',
          'Automated scraping, bot access, or excessive API abuse of platform utilities will trigger permanent termination.',
        ],
      },
      {
        heading: '2. Marketplace Red Lines & Trademark Safety',
        paragraphs: [
          'Members agree to use our training and workflow systems ethically and in strict compliance with Etsy, Amazon, Shopee, and applicable intellectual property laws.',
        ],
        bullets: [
          'Do not generate or sell artwork containing copyrighted characters, celebrity likenesses, protected logos, brand names, or trademarked phrases.',
          'Do not use deceptive VPNs, falsified identities, or prohibited automation bots to evade platform safeguards.',
        ],
      },
      {
        heading: '3. Community Conduct',
        paragraphs: [
          'Harassment, spam, unsolicited affiliate dumping, misleading income claims, or illegal solicitation within any member discussion area are prohibited and may lead to immediate removal without refund.',
        ],
      },
      {
        heading: '4. Copyright & Takedown Notices',
        paragraphs: [
          'If you believe content hosted on our domain infringes your copyright or trademark, send a detailed written notice including proof of ownership and the exact URL to support@podsy.pro for prompt review.',
        ],
      },
    ],
  },
  disclaimer: {
    slug: 'disclaimer',
    title: 'Earnings & Income Disclaimer',
    subtitle:
      'Realistic expectations, financial risk disclosures, and independent brand notices for prospective students.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. No Guaranteed Earnings',
        paragraphs: [
          'Podsy Pro Digital Art Academy provides structured education, workflow tools, and repeatable operating playbooks—not a guaranteed income program or investment product. Any revenue figures, order counts, profit margins (such as 80%+ potential margin), or milestone goals (such as the $6,500 USD 1-year target) shown on our site are strictly illustrative scenarios, not promises or typical guaranteed results.',
          'Your actual results depend entirely on your execution consistency, creative quality, niche selection, local pricing, market demand, customer service, and ongoing marketplace conditions.',
        ],
      },
      {
        heading: '2. Marketplace Payout & Cash Flow Reality',
        paragraphs: [
          'Prospective members should review current Etsy Seller Payment policies prior to launching. New marketplace shops commonly experience settlement waiting periods and ongoing fee deductions from incoming balances during early operating months.',
        ],
      },
      {
        heading: '3. Independent Business & Trademark Notice',
        paragraphs: [
          'Digital Art House LTD and Podsy Pro Digital Art Academy are completely independent entities. We are NOT affiliated with, sponsored by, endorsed by, or officially partnered with Etsy Inc., Amazon, Shopee, Printify, Bank Jago, Jenius, Payoneer, PayPal, Stripe, or 2Checkout/Verifone. All third-party product names, logos, and brands remain the property of their respective owners.',
        ],
      },
      {
        heading: '4. Professional & Tax Advice Disclaimer',
        paragraphs: [
          'Curriculum sections discussing tax numbers (such as NPWP/NIK), local banking, or optional US LLC structures are provided for general educational orientation only and do not constitute licensed legal, accounting, or tax advice. Always verify your obligations with a qualified professional in your jurisdiction.',
        ],
      },
      {
        heading: '5. Non-Academic Certificate Notice',
        paragraphs: [
          'Certificates issued upon completion of Podsy Pro programs are non-academic Certificates of Participation from Digital Art House LTD (United Kingdom) and carry no government accreditation, university credit, or regulated licensing authority.',
        ],
      },
    ],
  },
  'ai-disclosure': {
    slug: 'ai-disclosure',
    title: 'AI & Automation Disclosure',
    subtitle:
      'Transparency statement on how artificial intelligence tools are used in our curriculum and recommended seller workflows.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Transparent Use of AI-Assisted Tools',
        paragraphs: [
          'In alignment with global consumer transparency standards and Indonesian trade guidance (including Permendag 19/2026 principles regarding commercial transparency), we explicitly disclose that Podsy Pro Digital Art Academy incorporates AI-assisted tools for brainstorming, prompt engineering, layout ideation, translation support, and SEO drafting.',
        ],
      },
      {
        heading: '2. Human Review & Quality Control',
        paragraphs: [
          'AI output is never a substitute for human judgment. Every printable file taught in our curriculum undergoes manual quality checks—verifying 300 DPI print resolution, exact aspect ratios (2:3, 3:4, 4:5, ISO), artifact cleanup, accurate typography, and realistic mockup staging—before being listed on any marketplace.',
        ],
      },
      {
        heading: '3. Marketplace Disclosure Responsibility',
        paragraphs: [
          'Each seller is solely responsible for accurately declaring their creative process and AI assistance on Etsy, Amazon, Shopee, or any other sales channel according to that platform’s current Seller Policy and local consumer protection laws.',
        ],
      },
      {
        heading: '4. Intellectual Property Safeguards',
        paragraphs: [
          'Using AI tools does not exempt a seller from copyright or trademark compliance. Prompts must never intentionally replicate living artists’ protected works, branded characters, or registered trademarks.',
        ],
      },
    ],
  },
  affiliate: {
    slug: 'affiliate',
    title: 'Affiliate Program Rules & Disclosure',
    subtitle:
      'Binding partner agreement governing referral commissions, 60-day payout cycles (paid 1st–5th), anti-fraud rules, and third-party referral disclosures.',
    effectiveDate: '2026-02-01',
    sections: [
      {
        heading: '1. Program Participation & Agreement',
        paragraphs: [
          'By creating a Podsy Pro account or sharing your unique referral code/link, you agree to abide by these Affiliate Program Rules & Disclosure operated by Digital Art House LTD (United Kingdom). Participation is optional and grants a revocable, non-exclusive right to promote Podsy Pro honestly.',
        ],
      },
      {
        heading: '2. Commission Structure & 60-Day Batch Payout Schedule',
        paragraphs: [
          'Commissions apply exclusively to verified, fully paid new student enrollments attributed to your referral code prior to registration. No commission is earned on unpaid, pending, rejected, duplicated, or refunded orders.',
        ],
        bullets: [
          'Mandatory 60-Day Holding Period: Every approved referral commission enters a 60-day clearing window from the date the student’s payment is verified to allow for refund, chargeback, and fraud review.',
          'Batch Payout Dates (1st–5th of the Payout Month): Matured commissions are paid in consolidated batches every 60 days, strictly between the 1st and 5th calendar day of the applicable payout month (if a date falls on a weekend or UK bank holiday, disbursement proceeds on the next business day).',
          'Minimum Payout Threshold: A minimum cleared balance equivalent to $50 USD is required to trigger a batch transfer. Smaller balances automatically roll over to the next 60-day payout cycle.',
          'Accurate Payout Details: Partners must maintain a valid payout method and wallet/bank address inside Account → Profile before the end of the clearing period. Transfers sent to incorrect partner-supplied addresses cannot be recovered.',
        ],
      },
      {
        heading: '3. Strict Anti-Abuse & Prohibited Practices',
        paragraphs: [
          'To protect the integrity of the academy and honest partners, we enforce zero-tolerance automated and manual anti-fraud screening. Any violation results in immediate suspension and forfeiture of unpaid commissions:',
        ],
        bullets: [
          'No Self-Referrals or Duplicate Accounts: Using your own referral code—or registering secondary accounts using matching email identities (including +aliases/dot variations), phone numbers, devices, payment wallets, or IP addresses—is strictly forbidden.',
          'No Disposable Emails or Recycled Receipts: Temporary email addresses and reused/altered transaction references (TXIDs) are automatically blocked and flagged for permanent ban.',
          'No Brand Bidding or Paid Search Hijacking: Bidding on "Podsy Pro", "podsy.pro", misspellings, or official brand trademarks in search ads (Google, Bing, YouTube, Meta) is prohibited.',
          'No Spam or Misleading Income Claims: Unsolicited bulk messaging, cookie stuffing, coupon-site scraping, pretending to be official support, or promising guaranteed income violates both these rules and UK consumer standards.',
        ],
      },
      {
        heading: '4. Refunds, Chargebacks & Commission Clawbacks',
        paragraphs: [
          'If a referred student cancels prior to activation, receives a refund, or initiates a bank chargeback or payment dispute, the corresponding commission is automatically revoked—or deducted from future payouts if already disbursed.',
        ],
      },
      {
        heading: '5. Taxes, Independence & Governing Law',
        paragraphs: [
          'Partners act strictly as independent referrers and not employees, agents, or legal representatives of Digital Art House LTD. Each partner is solely responsible for reporting and paying any local income or value-added taxes applicable in their country of residence.',
          'These rules are governed by the laws of England and Wales. Digital Art House LTD may update commission rates, thresholds, or anti-fraud controls upon notice on this page.',
        ],
      },
      {
        heading: '6. Third-Party Referral Link Disclosure',
        paragraphs: [
          'Certain external links shared inside Podsy Pro resources (such as Etsy 40 free listing invitations, Printify, Bank Jago/Jenius, domain registrars, or optional LLC/Payoneer formation services) may be affiliate links. Digital Art House LTD may receive a referral bonus at zero extra cost to you. Using external referral links is always optional.',
        ],
      },
    ],
  },
  contact: {
    slug: 'contact',
    title: 'Contact & Support',
    subtitle:
      'Official customer support channels, response times, billing assistance, and legal entity details.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Official Support Email',
        paragraphs: [
          'For account activation, payment receipt confirmation, technical access issues, refund inquiries, privacy requests, or legal notices, contact our official support desk:',
        ],
        bullets: [
          'Email: support@podsy.pro',
          'Support Hours: Monday – Saturday, 09:00 – 18:00 WIB (UTC+7)',
          'Standard Response SLA: within 24 hours on business days',
        ],
      },
      {
        heading: '2. Faster Billing & Access Verification',
        paragraphs: [
          'To help us resolve payment or account inquiries on the first reply, please include the following information in your message:',
        ],
        bullets: [
          'The exact email address registered to your Podsy Pro account.',
          'The selected program tier and currency paid (USD, TRY, or IDR).',
          'Your transfer reference number, payment date, and a brief summary of your request.',
        ],
      },
      {
        heading: '3. Legal Entity Information',
        paragraphs: [
          'Podsy Pro Digital Art Academy is operated by Digital Art House LTD, registered in the United Kingdom. All official written notices should be directed to support@podsy.pro with "Legal Notice" in the subject line.',
        ],
      },
    ],
  },
};

const TR_DOCS: Record<LegalSlug, LegalDocument> = {
  terms: {
    slug: 'terms',
    title: 'Hizmet Şartları',
    subtitle:
      'Podsy Pro Digital Art Academy eğitim programları, iş akışı araçları, şablonlar ve üye kaynaklarına erişimi düzenleyen yasal koşullar.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Sözleşme ve İşletmeci Bilgileri',
        paragraphs: [
          'İşbu Hizmet Şartları, Birleşik Krallık’ta kayıtlı Digital Art House LTD ("Şirket") tarafından işletilen podsy.pro / Podsy Pro Digital Art Academy ile sizin aranızda bağlayıcı bir sözleşme oluşturur.',
          'Hesap oluşturarak, ödeme yaparak veya herhangi bir eğitim modülüne ya da yazılıma erişerek en az 18 yaşında olduğunuzu ve bu şartlar ile alt bilgide yer alan tüm politikaları kabul ettiğinizi beyan edersiniz.',
        ],
      },
      {
        heading: '2. Kullanım Lisansı ve Yasaklı Eylemler',
        paragraphs: [
          'Doğrulanan ödeme sonrasında, seçtiğiniz paket kapsamındaki eğitimlere, şablonlara ve otomasyon araçlarına erişim için kişisel, münhasır olmayan, devredilemez ve iptal edilebilir bir kullanım lisansı tanımlanır.',
          'Bu lisans mülkiyet devri anlamına gelmez; video içeriklerin, kaynak kodların veya şablonların hakları Şirket’e aittir.',
        ],
        bullets: [
          'Araçları ve şablonları yalnızca kendi bağımsız çevrimiçi mağazanızı yönetmek için kullanabilirsiniz.',
          'Hesap bilgilerini paylaşmak, içerikleri kaydetmek, kopyalamak, yeniden satmak veya üçüncü kişilere dağıtmak yasaktır.',
          'Erişim kontrollerini aşmaya veya sistemleri kazımaya (scraping) yönelik girişimler iade yapılmaksızın hesabın derhal kapatılmasına yol açar.',
        ],
      },
      {
        heading: '3. Fiyatlandırma ve Üçüncü Taraf Giderleri',
        paragraphs: [
          'Program ücretleri satın alma öncesinde desteklenen para birimlerinde (USD, TRY veya IDR) açıkça gösterilir. Ödemeler yetkili çevrimiçi ödeme kanalları veya dekont doğrulamalı banka transferi ile alınabilir.',
          'Eğitim ücreti yalnızca akademi içeriğini ve dâhil edilen platform araçlarını kapsar. Etsy mağaza açılış ücreti (doğrudan Etsy’ye ödenen yaklaşık $22–$25 USD), alan adı, baskı-tedarik (POD) maliyetleri veya isteğe bağlı şirket kurulum giderleri ücrete dâhil değildir.',
        ],
      },
      {
        heading: '4. Sertifika Niteliği',
        paragraphs: [
          'Gerekli adımları tamamlayan üyelere Digital Art House LTD tarafından Katılım Sertifikası (Certificate of Participation) verilebilir. Bu belge akademik bir diploma, üniversite derecesi veya devlet onaylı resmî bir ruhsat değildir.',
        ],
      },
      {
        heading: '5. Sorumluluk Sınırı ve Uygulanacak Hukuk',
        paragraphs: [
          'Eğitim ve araçlar "olduğu gibi" sunulur; kesintisiz çalışma veya belirli bir kazanç garanti edilmez. Üçüncü taraf pazaryeri kurallarının ihlalinden doğan mağaza askıya almalarından Şirket sorumlu tutulamaz.',
          'İşbu şartlar İngiltere ve Galler hukukuna tabidir; uyuşmazlıkların çözümünde öncelikle support@podsy.pro üzerinden dostane uzlaşma aranır.',
        ],
      },
    ],
  },
  privacy: {
    slug: 'privacy',
    title: 'Gizlilik Politikası',
    subtitle:
      'Kişisel verilerinizin UK GDPR ve uluslararası veri koruma ilkeleri doğrultusunda nasıl toplandığı, korunduğu ve saklandığı.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Toplanan Veriler',
        paragraphs: [
          'Yalnızca kimlik doğrulama, ödeme kontrolü, eğitim erişimi ve destek süreçleri için zorunlu olan veriler işlenir:',
        ],
        bullets: [
          'Hesap bilgileri: ad soyad, e-posta adresi, dil tercihi, referans kodu ve tanımlı üyelik seviyesi.',
          'Ödeme doğrulama verileri: seçilen paket, para birimi, tutar, transfer açıklama notu ve manuel havalede yüklenen dekont dosyası.',
          'Teknik veriler: güvenli oturum belirteçleri, giriş zamanları ve ders ilerleme kayıtları.',
        ],
      },
      {
        heading: '2. Veri Saklama ve Güvenlik',
        paragraphs: [
          'Hesap verileri ve ödeme dekontları şifreli altyapıda (TLS ve durağan veri şifrelemesi) tutulur. Dekont dosyaları yalnızca yetkili ödeme doğrulama personelinin erişebildiği özel depolama alanlarında saklanır.',
          'Sunucularımızda kredi kartı numarası veya banka şifresi saklanmaz. Kişisel verileriniz reklam ağlarına veya veri aracılarına satılmaz ve kiralanmaz.',
        ],
      },
      {
        heading: '3. Saklama Süresi ve Kullanıcı Hakları',
        paragraphs: [
          'Aktif hesap verileri üyelik sürdüğü müddetçe; fatura ve ödeme kayıtları yasal vergi yükümlülükleri uyarınca 7 yıla kadar saklanabilir.',
          'Verilerinize erişim, düzeltme, işleme kısıtlama veya silme taleplerinizi kayıtlı e-posta adresinizden support@podsy.pro adresine iletebilirsiniz. Talepler 30 takvim günü içinde yanıtlanır.',
        ],
      },
    ],
  },
  refund: {
    slug: 'refund',
    title: 'İade ve İptal Politikası',
    subtitle:
      'Dijital eğitim içerikleri ve yazılım araçları için iade koşulları, istisnalar ve itiraz çözüm süreci.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Dijital Ürün Niteliği',
        paragraphs: [
          'Podsy Pro Digital Art Academy; video dersler, indirilebilir şablonlar ve web tabanlı iş akışı araçlarından oluşan tamamen dijital bir hizmet sunar. Erişim açıldıktan sonra fiziksel iade mümkün değildir.',
        ],
      },
      {
        heading: '2. İade Kapsamı Dışındaki Durumlar',
        paragraphs: [
          'Ödeme onaylanıp hesap erişimi aktif edildikten sonra aşağıdaki durumlarda iade yapılmaz:',
        ],
        bullets: [
          'Erişim tanımlandıktan sonra fikir değişikliği veya zaman ayıramama.',
          'Pazaryeri kurallarına (Etsy doğrulama ücreti veya 90 günlük ödeme bekleme süreci gibi) dair sonradan yapılan itirazlar.',
          'Marka/telif ihlali, VPN kullanımı veya pazaryeri politikalarının çiğnenmesi sonucu oluşan mağaza kapanmaları.',
          'Etsy, Printify, banka veya şirket kuruluş hizmetlerine doğrudan ödenen üçüncü taraf masraflar.',
        ],
      },
      {
        heading: '3. İade Onaylanan İstisnai Durumlar',
        paragraphs: [
          'Aşağıdaki doğrulanmış durumlarda tam veya kısmi iade sağlanır:',
        ],
        bullets: [
          'Mükerrer tahsilat (aynı paket için yanlışlıkla çift ödeme yapılması).',
          'Kaynaklı teknik arıza nedeniyle satın alınan temel modüllere erişilememesi ve bildirimin ardından 7 iş günü içinde çözülememesi.',
          'Henüz erişim açılmadan önce iptal edilen bekleyen siparişler.',
        ],
      },
      {
        heading: '4. İtiraz ve Ters İbraz (Chargeback) Prosedürü',
        paragraphs: [
          'Bankanızda ters ibraz başvurusu başlatmadan önce hesap e-postanız ve işlem referansınızla support@podsy.pro adresine yazınız. Ekibimiz 24 saat içinde dönüş yapar ve çözüm için 7 takvim günü içinde değerlendirmeyi tamamlar.',
          'Onaylanan iadeler banka süreçlerine bağlı olarak 5–10 iş günü içinde ödemenin yapıldığı yönteme aktarılır. Tek seferlik paketler otomatik yenilenmez ve iptal işlemi gerektirmez.',
        ],
      },
    ],
  },
  cookies: {
    slug: 'cookies',
    title: 'Çerez Politikası',
    subtitle:
      'Güvenli oturum yönetimi ve dil tercihi için kullanılan zorunlu çerezlerin şeffaf açıklaması.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Zorunlu Çerezler',
        paragraphs: [
          'Platformumuz yalnızca hesabınıza güvenle giriş yapmanız ve seçtiğiniz dili korumanız için gereken temel birinci taraf çerezleri kullanır:',
        ],
        bullets: [
          'Oturum Çerezi (canlı ortamda .podsy.pro alanında): Supabase SSO giriş durumunuzu korur.',
          'Güvenlik / CSRF Çerezleri: giriş ve ödeme bildirim formlarını yetkisiz isteklere karşı korur.',
          'Dil Tercihi (NEXT_LOCALE): EN, TR veya ID seçiminizi hatırlar.',
        ],
      },
      {
        heading: '2. Takip ve Reklam Çerezleri',
        paragraphs: [
          'Üye alanında üçüncü taraf reklam veya profil takip çerezleri kullanılmaz. Tarayıcı ayarlarınızdan çerezleri silebilir veya engelleyebilirsiniz; ancak zorunlu çerezlerin kapatılması oturum açmanızı engeller.',
        ],
      },
    ],
  },
  delivery: {
    slug: 'delivery',
    title: 'Dijital Teslimat Politikası',
    subtitle:
      'Eğitim programlarına ve yazılım araçlarına elektronik erişimin nasıl ve ne sürede sağlandığı.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Yalnızca Elektronik Teslimat',
        paragraphs: [
          'podsy.pro üzerinden sunulan tüm ürünler %100 dijitaldir. Fiziksel kargo, basılı kitap veya donanım gönderimi yapılmaz.',
        ],
      },
      {
        heading: '2. Aktivasyon Süresi',
        paragraphs: [
          'Manuel banka transferi ve dekont bildirimleri çalışma saatleri içinde (Pazartesi–Cumartesi, 09:00–18:00 WIB) incelenir ve genellikle 24 saat içinde aktif edilir. Otomatik çevrimiçi ödeme kanalları aktif olduğunda erişim ödeme onayının ardından dakikalar içinde açılır.',
        ],
      },
      {
        heading: '3. Erişim ve Üçüncü Taraf Giderleri',
        paragraphs: [
          'Aktivasyon tamamlandığında podsy.pro/login üzerinden giriş yaparak panelinizden tüm ödeme geçmişinizi ve eğitim erişiminizi görebilirsiniz. Etsy mağaza ücreti gibi üçüncü taraf platform ücretleri teslimat kapsamına dâhil değildir. 24 saati aşan gecikmelerde support@podsy.pro adresine ulaşabilirsiniz.',
        ],
      },
    ],
  },
  'acceptable-use': {
    slug: 'acceptable-use',
    title: 'Kabul Edilebilir Kullanım ve Fikri Mülkiyet Politikası',
    subtitle:
      'Özgün tasarım emeğini, telif haklarını ve pazaryeri uyumunu korumaya yönelik kullanım kuralları.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Korsan Kullanım ve Hesap Paylaşımı Yasağı',
        paragraphs: [
          'Tüm video dersler, yazılı kaynaklar, prompt setleri, şablonlar ve web araçları telif koruması altındadır. Hesap bilgilerini paylaşmak, ekran kaydı alıp dış gruplarda yaymak, içerikleri satmak veya bot/scraping kullanmak kesinlikle yasaktır.',
        ],
      },
      {
        heading: '2. Marka ve Telif Kırmızı Çizgileri',
        paragraphs: [
          'Üyeler; telifli karakterler, ünlü yüzleri, tescilli logolar veya marka adları içeren ürünler üretmemeyi ve VPN ya da sahte kimlikle pazaryeri kurallarını aşmaya çalışmamayı kabul eder. Olası telif bildirimleri için support@podsy.pro adresine yazılı bildirim gönderilebilir.',
        ],
      },
    ],
  },
  disclaimer: {
    slug: 'disclaimer',
    title: 'Kazanç ve Sorumluluk Reddi Beyanı',
    subtitle:
      'Gelir beklentileri, 90 günlük nakit akışı gerçeği ve bağımsız marka bildirimi.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Kazanç Garantisi Yoktur',
        paragraphs: [
          'Podsy Pro Digital Art Academy bir eğitim ve iş akışı sistemidir; garanti gelir veya yatırım vaadi değildir. Sayfalarda paylaşılan hedef ve örnek oranlar (%80+ kâr marjı potansiyeli, $6,500 USD hedefi vb.) yalnızca açıklayıcı senaryolardır. Gerçek sonuçlar uygulama disiplininize, tasarım kalitenize ve piyasa koşullarına bağlıdır.',
        ],
      },
      {
        heading: '2. Etsy 90 Günlük Nakit Akışı Gerçeği',
        paragraphs: [
          'Yeni Etsy mağazalarında ilk siparişten sonraki 90 gün boyunca satış gelirleri genellikle 14 gün sonra ödenir ve ilan/işlem ücretleri gelen en yakın bakiyeden kesilir. Bu nedenle Seviye 1’de ilk 90 gün dijital ve reklamsız ilerlenir; fiziksel baskılı (POD) üst satışlar bu süreden sonra devreye alınır.',
        ],
      },
      {
        heading: '3. Bağımsız Marka ve Sertifika Uyarısı',
        paragraphs: [
          'Digital Art House LTD; Etsy, Amazon, Shopee, Printify, Bank Jago, Jenius, Payoneer, PayPal, Stripe veya 2Checkout ile bağlantılı, sponsorlu ya da resmî ortak değildir. Verilen sertifikalar akademik diploma değil, özel bir Katılım Sertifikasıdır.',
          'Vergi, banka veya şirket kurulumuna dair içerikler genel bilgilendirme amaçlıdır; hukuki veya mali müşavirlik yerine geçmez.',
        ],
      },
    ],
  },
  'ai-disclosure': {
    slug: 'ai-disclosure',
    title: 'Yapay Zekâ ve Otomasyon Beyanı',
    subtitle:
      'Eğitim içeriğinde ve önerilen üretim akışlarında yapay zekâ araçlarının kullanımına ilişkin şeffaflık bildirimi.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Yapay Zekâ Destekli Araçlar',
        paragraphs: [
          'Tüketici şeffaflığı ilkeleri ve Permendag 19/2026 kapsamındaki ticari dürüstlük beklentileri doğrultusunda; fikir geliştirme, şablon/prompt hazırlama, çeviri ve SEO taslaklarında yapay zekâ destekli araçlardan yararlanıldığını açıkça beyan ederiz.',
        ],
      },
      {
        heading: '2. İnsan Kontrolü ve Satıcı Sorumluluğu',
        paragraphs: [
          'Eğitimde öğretilen her dosya satış öncesinde 300 DPI çözünürlük, en-boy oranları (2:3, 3:4, 4:5, ISO) ve görsel kusur temizliği açısından manuel kontrolden geçirilir. Pazaryeri politikalarına göre AI beyanını yapmak ve telif/marka kurallarına uymak tamamen satıcının sorumluluğundadır.',
        ],
      },
    ],
  },
  affiliate: {
    slug: 'affiliate',
    title: 'İş Ortaklığı (Affiliate) Kuralları ve Sözleşmesi',
    subtitle:
      'Referans komisyonları, 60 günlük bekleme ve ayın 1–5’i arası toplu ödeme takvimi, kötüye kullanım yasakları ve üçüncü taraf bildirimleri.',
    effectiveDate: '2026-02-01',
    sections: [
      {
        heading: '1. Katılım ve Sözleşme Kapsamı',
        paragraphs: [
          'Podsy Pro hesabı oluşturarak veya size özel referans kodunuzu/bağlantınızı paylaşarak, Birleşik Krallık’ta kayıtlı Digital Art House LTD tarafından işletilen işbu Affiliate Kurallarını ve Sözleşmesini kabul etmiş olursunuz. Program isteğe bağlıdır ve dürüst tanıtım koşuluyla iptal edilebilir bir hak sağlar.',
        ],
      },
      {
        heading: '2. Komisyon Şartları ve 60 Günde Bir (Ayın 1–5’i) Toplu Ödeme Takvimi',
        paragraphs: [
          'Komisyonlar yalnızca kayıt öncesinde referans kodunuzla eşleşen, ödemesi doğrulanmış ve onaylanmış yeni öğrenci kayıtları üzerinden hesaplanır. Bekleyen, reddedilen, mükerrer veya iade edilmiş ödemelerden hakediş doğmaz.',
        ],
        bullets: [
          '60 Günlük Zorunlu Bekleme Süresi: Her onaylı referans satışı; iade, ters ibraz (chargeback) ve güvenlik kontrolleri için ödeme onay tarihinden itibaren 60 gün bekleme süresine alınır.',
          'Toplu Ödeme Günleri (Ayın 1–5’i Arası): 60 günlük süresini dolduran kesinleşmiş hakedişler toplu olarak 60 günde bir, ilgili ödeme ayının 1’i ile 5’i arasında ödenir (hafta sonu veya Birleşik Krallık resmî tatiline denk gelirse takip eden ilk iş günü işlenir).',
          'Minimum Ödeme Alt Limiti: Toplu transferin başlatılabilmesi için kesinleşmiş bakiye en az $50 USD eşdeğeri olmalıdır. Alt limit altındaki tutarlar silinmez, bir sonraki 60 günlük ödeme dönemine devreder.',
          'Ödeme Bilgilerinin Doğruluğu: İş ortakları, ödeme dönemi öncesinde Hesap → Profil ekranından geçerli ödeme yöntemi ve cüzdan/banka adresini eksiksiz tanımlamakla yükümlüdür. Hatalı girilen adreslere yapılan transferlerden Şirket sorumlu tutulamaz.',
        ],
      },
      {
        heading: '3. Kötüye Kullanım ve Kesin Yasaklar (Anti-Fraud)',
        paragraphs: [
          'Sistemi ve dürüst iş ortaklarını korumak amacıyla otomatik ve manuel güvenlik kontrolleri uygulanır. Aşağıdaki ihlallerden herhangi biri tespit edildiğinde hesap askıya alınır ve bekleyen tüm hakedişler iptal edilir:',
        ],
        bullets: [
          'Kendi Kendine Referans ve Çoklu Hesap Yasağı: Kendi referans kodunu kullanmak veya aynı e-posta kimliği (+etiket veya Gmail nokta varyasyonları dâhil), aynı telefon numarası, aynı cihaz, ödeme cüzdanı ya da IP adresiyle yan hesap açmak kesinlikle yasaktır.',
          'Geçici E-posta ve Sahte/Mükerrer Dekont Yasağı: Tek kullanımlık (disposable) e-posta adresleri ile daha önce kullanılmış veya değiştirilmiş işlem numaraları (TXID) sistem tarafından otomatik olarak engellenir.',
          'Marka Adına Reklam Verme Yasağı: Google, Bing, YouTube veya Meta reklamlarında "Podsy Pro", "podsy.pro" veya yanlış yazım varyasyonları üzerinde reklam teklifi (brand bidding) vermek yasaktır.',
          'Spam ve Yanıltıcı Kazanç Vaadi: İzinsiz toplu mesaj, sahte yorum, resmî destek gibi davranmak veya kesin kazanç garantisi vererek yönlendirme yapmak yasaktır.',
        ],
      },
      {
        heading: '4. İade ve Ters İbraz (Chargeback) Kesintisi',
        paragraphs: [
          'Referansınızla kaydolan bir öğrencinin ödemesi iade edilirse veya ters ibraz (chargeback) başlatılırsa ilgili hakediş otomatik olarak iptal edilir; ödeme daha önce aktarıldıysa bir sonraki hakediş bakiyesinden mahsup edilir.',
        ],
      },
      {
        heading: '5. Vergi Sorumluluğu, Bağımsızlık ve Uygulanacak Hukuk',
        paragraphs: [
          'İş ortakları bağımsız katılımcıdır; Digital Art House LTD’nin çalışanı, temsilcisi veya ortağı değildir. Elde edilen komisyon gelirlerine ilişkin kendi ülkesindeki vergi beyan ve ödemeleri tamamen katılımcının sorumluluğundadır.',
          'İşbu kurallar İngiltere ve Galler hukukuna tabidir. Digital Art House LTD güvenlik veya mevzuat gereklilikleri kapsamında program koşullarını bu sayfada güncelleyerek değiştirebilir.',
        ],
      },
      {
        heading: '6. Üçüncü Taraf Referans Bağlantısı Beyanı',
        paragraphs: [
          'Akademi kaynaklarında paylaşılan bazı haricî bağlantılar (40 ücretsiz Etsy ilan daveti, Printify, Bank Jago/Jenius veya isteğe bağlı LLC/Payoneer servisleri) iş ortaklığı bağlantısı olabilir. Bu bağlantılar size ek maliyet çıkarmaz ve kullanımları tamamen isteğe bağlıdır.',
        ],
      },
    ],
  },
  contact: {
    slug: 'contact',
    title: 'İletişim ve Destek',
    subtitle:
      'Resmî destek kanalları, yanıt süreleri, ödeme doğrulama yardımı ve yasal işletmeci bilgileri.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Resmî Destek Kanalı',
        paragraphs: [
          'Hesap aktivasyonu, ödeme onayı, teknik erişim, iade talepleri ve yasal bildirimler için tek resmî adresimiz:',
        ],
        bullets: [
          'E-posta: support@podsy.pro',
          'Çalışma Saatleri: Pazartesi – Cumartesi, 09:00 – 18:00 WIB (UTC+7)',
          'Yanıt Süresi: İş günlerinde en geç 24 saat içinde',
        ],
      },
      {
        heading: '2. Yasal İşletmeci',
        paragraphs: [
          'Podsy Pro Digital Art Academy, Birleşik Krallık’ta kayıtlı Digital Art House LTD tarafından işletilmektedir. Ödeme incelemelerinin hızlanması için e-postanızda kayıtlı e-posta adresinizi, seçtiğiniz paketi, para birimini ve referans bilgisini paylaşınız.',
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
      'Ketentuan hukum penggunaan program pelatihan, alat alur kerja, templat, dan sumber daya Podsy Pro Digital Art Academy.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Perjanjian & Identitas Operator',
        paragraphs: [
          'Syarat & Ketentuan ini merupakan perjanjian hukum antara Anda dan Digital Art House LTD, perusahaan terdaftar di Inggris Raya yang mengoperasikan podsy.pro / Podsy Pro Digital Art Academy.',
          'Dengan membuat akun, melakukan pembayaran, atau mengakses materi pelatihan, Anda menyatakan berusia minimal 18 tahun dan menyetujui seluruh kebijakan yang tercantum di footer situs kami.',
        ],
      },
      {
        heading: '2. Lisensi Akses & Larangan',
        paragraphs: [
          'Setelah pembayaran terverifikasi, Anda memperoleh lisensi pribadi yang terbatas, non-eksklusif, dan tidak dapat dipindahtangankan untuk mengakses paket yang dipilih. Hak cipta materi, video, kode, dan templat tetap milik Perusahaan.',
        ],
        bullets: [
          'Materi hanya boleh digunakan untuk mengoperasikan toko online milik Anda sendiri.',
          'Dilarang keras berbagi akun, merekam layar, menyebarluaskan, atau menjual ulang konten dan alat.',
          'Pelanggaran kontrol akses atau scraping mengakibatkan penghentian akun permanen tanpa pengembalian dana.',
        ],
      },
      {
        heading: '3. Biaya Program & Biaya Pihak Ketiga',
        paragraphs: [
          'Biaya program ditampilkan dalam mata uang lokal yang diperbarui secara otomatis dari basis USD sebelum transaksi. Biaya pendaftaran toko Etsy (sekitar $22–$25 USD dibayar langsung ke Etsy), domain, biaya produksi cetak (POD), atau pendirian LLC opsional tidak termasuk dalam biaya akademi.',
        ],
      },
      {
        heading: '4. Sertifikat Non-Akademik & Hukum yang Berlaku',
        paragraphs: [
          'Sertifikat yang diberikan merupakan Certificate of Participation non-akademik dari Digital Art House LTD, bukan ijazah atau gelar resmi pemerintah. Syarat ini tunduk pada hukum Inggris dan Wales.',
        ],
      },
    ],
  },
  privacy: {
    slug: 'privacy',
    title: 'Kebijakan Privasi',
    subtitle:
      'Cara kami mengumpulkan, melindungi, dan mengelola data pribadi Anda sesuai prinsip UK GDPR dan UU PDP Indonesia.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Data yang Dikumpulkan',
        paragraphs: [
          'Kami hanya mengumpulkan informasi yang diperlukan untuk autentikasi akun, verifikasi pembayaran, akses belajar, dan layanan dukungan:',
        ],
        bullets: [
          'Data akun: nama lengkap, alamat email, pilihan bahasa, kode referensi, dan tingkat keanggotaan.',
          'Data pembayaran: paket pilihan, mata uang, jumlah, catatan referensi, dan bukti transfer yang diunggah saat verifikasi manual.',
          'Data teknis: token sesi aman, waktu masuk, dan progres penyelesaian pelajaran.',
        ],
      },
      {
        heading: '2. Penyimpanan & Hak Privasi Anda',
        paragraphs: [
          'Data disimpan dengan enkripsi saat transit (TLS) dan saat istirahat. Bukti pembayaran disimpan di ruang penyimpanan privat yang hanya dapat diakses oleh tim penagihan resmi. Kami tidak pernah menyimpan nomor kartu pembayaran atau menjual data pribadi Anda.',
          'Anda berhak meminta akses, koreksi, atau penghapusan data dengan mengirim email dari alamat terdaftar ke support@podsy.pro. Permintaan diproses maksimal dalam 30 hari kalender.',
        ],
      },
    ],
  },
  refund: {
    slug: 'refund',
    title: 'Kebijakan Pengembalian Dana & Pembatalan',
    subtitle:
      'Ketentuan kelayakan refund, pengecualian produk digital, dan prosedur penyelesaian sengketa.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Sifat Layanan Digital',
        paragraphs: [
          'Podsy Pro Digital Art Academy menyediakan produk digital (pelatihan video, templat, dan alat berbasis web). Setelah akses diaktifkan, biaya umumnya tidak dapat dikembalikan karena konten digital tidak dapat dikembalikan secara fisik.',
        ],
      },
      {
        heading: '2. Kondisi yang Tidak Memenuhi Syarat & Pengecualian',
        paragraphs: [
          'Refund tidak diberikan karena perubahan pikiran, keterbatasan waktu, aturan bawaan Etsy (biaya daftar atau penahanan dana 90 hari), atau penangguhan toko akibat pelanggaran merek dagang/VPN.',
          'Refund penuh atau sebagian dapat disetujui untuk: (a) tagihan ganda yang terverifikasi, (b) gangguan teknis dari pihak kami yang mencegah akses modul inti selama lebih dari 7 hari kerja setelah laporan, atau (c) pembatalan sebelum akses diaktifkan.',
        ],
      },
      {
        heading: '3. Penyelesaian Sebelum Chargeback',
        paragraphs: [
          'Sebelum mengajukan sengketa bank/chargeback, Anda setuju menghubungi support@podsy.pro beserta email akun dan nomor referensi transaksi. Kami merespons dalam 24 jam dan menargetkan penyelesaian dalam 7 hari kalender. Refund yang disetujui diproses dalam 5–10 hari kerja.',
        ],
      },
    ],
  },
  cookies: {
    slug: 'cookies',
    title: 'Kebijakan Cookie',
    subtitle:
      'Penjelasan penggunaan cookie esensial untuk autentikasi aman dan preferensi bahasa.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Cookie Esensial',
        paragraphs: [
          'Kami hanya menggunakan cookie pihak pertama yang diperlukan untuk menjaga sesi masuk aman (.podsy.pro di lingkungan produksi), perlindungan keamanan formulir (CSRF), dan menyimpan pilihan bahasa (EN, TR, atau ID).',
        ],
      },
      {
        heading: '2. Tanpa Pelacak Iklan Invasif',
        paragraphs: [
          'Kami tidak menempatkan cookie iklan pihak ketiga yang mengganggu di area anggota. Anda dapat mengelola atau menghapus cookie melalui pengaturan peramban kapan saja, namun menonaktifkan cookie esensial akan mencegah proses login.',
        ],
      },
    ],
  },
  delivery: {
    slug: 'delivery',
    title: 'Kebijakan Pengiriman Digital',
    subtitle:
      'Informasi waktu aktivasi dan metode akses elektronik untuk seluruh program Podsy Pro.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Pengiriman 100% Elektronik',
        paragraphs: [
          'Tidak ada barang fisik yang dikirimkan. Seluruh pelajaran video, templat, dan alat alur kerja diakses secara langsung melalui browser setelah pembayaran terverifikasi.',
        ],
      },
      {
        heading: '2. Waktu Aktivasi',
        paragraphs: [
          'Transfer bank manual diverifikasi selama jam operasional (Senin–Sabtu, 09:00–18:00 WIB) dengan target aktivasi dalam 24 jam. Biaya pendaftaran pihak ketiga seperti Etsy tidak termasuk dalam pengiriman ini. Jika lebih dari 24 jam belum aktif, hubungi support@podsy.pro.',
        ],
      },
    ],
  },
  'acceptable-use': {
    slug: 'acceptable-use',
    title: 'Kebijakan Penggunaan yang Wajar & HKI',
    subtitle:
      'Aturan perlindungan hak cipta, merek dagang, keamanan akun, dan etika berjualan di marketplace.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Larangan Pembajakan & Berbagi Akun',
        paragraphs: [
          'Dilarang keras berbagi kredensial login, melakukan perekaman layar, mendistribusikan ulang materi/templat di grup eksternal, atau melakukan scraping otomatis terhadap alat platform.',
        ],
      },
      {
        heading: '2. Kepatuhan Merek Dagang',
        paragraphs: [
          'Anggota wajib mematuhi aturan hak cipta Etsy, Amazon, dan Shopee—dilarang membuat atau menjual desain yang mengandung karakter berhak cipta, logo terdaftar, atau menggunakan VPN untuk menghindari verifikasi platform. Laporan pelanggaran hak cipta dapat dikirim ke support@podsy.pro.',
        ],
      },
    ],
  },
  disclaimer: {
    slug: 'disclaimer',
    title: 'Sanggahan Pendapatan & Risiko',
    subtitle:
      'Transparansi hasil usaha, arus kas 90 hari Etsy, dan status independensi merek.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Tidak Ada Jaminan Pendapatan',
        paragraphs: [
          'Podsy Pro Digital Art Academy menyediakan pendidikan dan sistem kerja, bukan janji penghasilan tetap atau produk investasi. Target atau angka ilustrasi (seperti potensi margin 80%+ atau target $6,500 USD) hanyalah contoh skenario, bukan jaminan hasil nyata.',
        ],
      },
      {
        heading: '2. Kebijakan Pencairan Marketplace',
        paragraphs: [
          'Calon anggota disarankan meninjau kebijakan pembayaran penjual Etsy terbaru sebelum memulai. Toko baru umumnya memiliki masa tunggu pencairan dana serta pemotongan biaya platform dari saldo masuk.',
        ],
      },
      {
        heading: '3. Merek Independen & Sertifikat',
        paragraphs: [
          'Digital Art House LTD tidak berafiliasi dengan atau disponsori oleh Etsy, Amazon, Shopee, Printify, Bank Jago, Jenius, Payoneer, PayPal, Stripe, atau 2Checkout. Sertifikat kelulusan bersifat non-akademik (Certificate of Participation).',
        ],
      },
    ],
  },
  'ai-disclosure': {
    slug: 'ai-disclosure',
    title: 'Pengungkapan AI & Otomasi',
    subtitle:
      'Pernyataan transparansi penggunaan alat kecerdasan buatan sesuai prinsip Permendag 19/2026.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Transparansi Penggunaan AI',
        paragraphs: [
          'Selaras dengan prinsip transparansi konsumen dan pedoman perdagangan termasuk Permendag 19/2026, kami mengungkapkan bahwa kurikulum dan alur kerja kami memanfaatkan alat bantu AI untuk eksplorasi konsep, penyusunan prompt, terjemahan, dan draf SEO.',
        ],
      },
      {
        heading: '2. Kontrol Kualitas Manusia',
        paragraphs: [
          'Setiap file cetak wajib melalui peninjauan manual sebelum dijual: pengecekan resolusi 300 DPI, rasio aspek (2:3, 3:4, 4:5, ISO), kebersihan visual, serta kepatuhan merek dagang. Penjual bertanggung jawab penuh mematuhi kebijakan pengungkapan AI di setiap marketplace.',
        ],
      },
    ],
  },
  affiliate: {
    slug: 'affiliate',
    title: 'Aturan & Perjanjian Program Afiliasi',
    subtitle:
      'Ketentuan komisi rujukan, masa tunggu 60 hari & jadwal pencairan massal tanggal 1–5, larangan penyalahgunaan, serta pengungkapan tautan mitra.',
    effectiveDate: '2026-02-01',
    sections: [
      {
        heading: '1. Partisipasi Program',
        paragraphs: [
          'Dengan membuat akun Podsy Pro atau membagikan kode/tautan referral pribadi Anda, Anda menyetujui Aturan & Perjanjian Program Afiliasi yang dioperasikan oleh Digital Art House LTD (Inggris Raya).',
        ],
      },
      {
        heading: '2. Skema Komisi & Pencairan Massal 60 Hari (Tanggal 1–5)',
        paragraphs: [
          'Komisi hanya berlaku untuk pendaftaran siswa baru yang lunas dan terverifikasi menggunakan kode referral Anda sebelum mendaftar. Pesanan tertunda, ditolak, duplikat, atau refund tidak menghasilkan komisi.',
        ],
        bullets: [
          'Masa Tunggu Wajib 60 Hari: Setiap komisi yang disetujui melalui periode peninjauan 60 hari sejak tanggal verifikasi pembayaran untuk pencegahan refund, chargeback, dan penipuan.',
          'Jadwal Pembayaran Massal (Tanggal 1–5): Komisi yang telah melewati 60 hari dibayarkan secara massal setiap 60 hari, khusus antara tanggal 1 hingga 5 bulan pencairan.',
          'Ambang Minimum Pencairan: Saldo terkonfirmasi minimal setara $50 USD untuk diproses. Saldo di bawah ambang otomatis digabung ke siklus pembayaran 60 hari berikutnya.',
          'Data Pembayaran Valid: Mitra wajib mengisi metode dan alamat payout yang benar di Akun → Profil sebelum jadwal pencairan. Kesalahan alamat yang diinput mitra bukan tanggung jawab Perusahaan.',
        ],
      },
      {
        heading: '3. Larangan Keras & Perlindungan Anti-Penipuan',
        paragraphs: [
          'Kami menerapkan deteksi otomatis dan pemeriksaan manual terhadap penyalahgunaan. Pelanggaran akan berakibat pembekuan akun dan hangusnya komisi tertunda:',
        ],
        bullets: [
          'Larangan Self-Referral & Multi-Akun: Menggunakan kode referral sendiri atau membuat akun ganda dengan identitas email yang sama (termasuk variasi +alias/titik Gmail), nomor telepon, perangkat, wallet, atau alamat IP yang sama dilarang keras.',
          'Larangan Email Sementara & Bukti Daur Ulang: Domain email sekali pakai dan nomor transaksi/TXID yang digunakan ulang diblokir otomatis.',
          'Larangan Brand Bidding & Spam: Memasang iklan berbayar menggunakan kata kunci "Podsy Pro" atau "podsy.pro", mengirim spam, atau menjanjikan penghasilan pasti dilarang keras.',
        ],
      },
      {
        heading: '4. Pembatalan Komisi akibat Refund / Chargeback',
        paragraphs: [
          'Jika siswa yang dirujuk meminta refund atau mengajukan chargeback, komisi terkait otomatis dibatalkan atau dipotong dari pencairan berikutnya.',
        ],
      },
      {
        heading: '5. Pajak, Independensi & Hukum yang Berlaku',
        paragraphs: [
          'Mitra bertindak secara independen dan bertanggung jawab penuh atas kewajiban pajak masing-masing. Aturan ini tunduk pada hukum Inggris dan Wales.',
        ],
      },
      {
        heading: '6. Pengungkapan Tautan Rujukan Pihak Ketiga',
        paragraphs: [
          'Sebagian tautan sumber daya (seperti undangan 40 listing Etsy gratis, Bank Jago/Jenius, Printify, atau layanan LLC/Payoneer opsional) dapat berupa tautan afiliasi tanpa biaya tambahan bagi Anda dan penggunaannya bersifat sukarela.',
        ],
      },
    ],
  },
  contact: {
    slug: 'contact',
    title: 'Kontak & Dukungan',
    subtitle:
      'Saluran resmi layanan pelanggan, jam operasional, dan informasi badan hukum.',
    effectiveDate: EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Email Dukungan Resmi',
        paragraphs: [
          'Untuk aktivasi akun, konfirmasi pembayaran, bantuan teknis, permintaan refund, atau pemberitahuan hukum:',
        ],
        bullets: [
          'Email: support@podsy.pro',
          'Jam Dukungan: Senin – Sabtu, 09:00 – 18:00 WIB (UTC+7)',
          'Target Balasan: dalam 24 jam pada hari kerja',
        ],
      },
      {
        heading: '2. Badan Hukum',
        paragraphs: [
          'Podsy Pro Digital Art Academy dioperasikan oleh Digital Art House LTD, perusahaan terdaftar di Inggris Raya. Sertakan email akun, paket pilihan, mata uang, dan referensi pembayaran untuk mempercepat verifikasi.',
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
