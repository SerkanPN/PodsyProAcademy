export type LandingPresetKey = 'etsy_review' | 'aggressive' | 'academy' | 'indonesia';

export const DEFAULT_LANDING_PRESET: LandingPresetKey = 'aggressive';

export interface LandingPresetMeta {
  key: LandingPresetKey;
  titleTr: string;
  badgeTr: string;
  audienceTr: string;
  summaryTr: string;
}

export const LANDING_PRESETS: LandingPresetMeta[] = [
  {
    key: 'aggressive',
    titleTr: 'Agresif Pazarlama & Kurucu Lansman',
    badgeTr: 'Varsayılan · Satış Hunisi',
    audienceTr: 'Global Dönüşüm Trafiği',
    summaryTr:
      '100 Kişilik Kurucu Kontenjan sayacı, geri sayım, kâr marjı hesaplayıcı, 10 temel özellik ızgarası ve mevcut kurucu lansman teklifi.',
  },
  {
    key: 'etsy_review',
    titleTr: 'Etsy API İnceleme & Uyumlu Mod',
    badgeTr: 'API Başvurusu İçin Güvenli',
    audienceTr: 'Etsy Geliştirici Ekibi & Satıcılar',
    summaryTr:
      '365 Gün Satıcı Asistanı, Kişiselleştirme Tasarım Araçları, Yakında Başlayacak Print-on-Demand (POD) Baskı Hizmeti, Ücretsiz Eğitim/Danışmanlık ve Etsy API Politikaları. Geri sayım veya gelir vaadi içermez.',
  },
  {
    key: 'academy',
    titleTr: 'Eğitim & Akademi Odaklı',
    badgeTr: 'Müfredat & Sertifika',
    audienceTr: 'Eğitim & Video Ders Adayları',
    summaryTr:
      'Adım adım video akademi müfredatı, 365 günlük çalışma disiplini, PDF çalışma kılavuzları ve doğrulanabilir Katılım Sertifikası odaklı ana sayfa.',
  },
  {
    key: 'indonesia',
    titleTr: 'Endonezya Pazarı Odaklı',
    badgeTr: 'Endonezya / IDR',
    audienceTr: 'Endonezyalı Üreticiler & Öğrenciler',
    summaryTr:
      'Endonezya pazarına özel Rp (IDR) bütçe/hedef vurgusu, GoPay & ShopeePay uyumlu kayıt deneyimi ve evden global Etsy mağazası kurulumu.',
  },
];

export function normalizeLandingPreset(raw: unknown): LandingPresetKey {
  if (
    raw === 'etsy_review' ||
    raw === 'aggressive' ||
    raw === 'academy' ||
    raw === 'indonesia'
  ) {
    return raw;
  }
  return DEFAULT_LANDING_PRESET;
}
