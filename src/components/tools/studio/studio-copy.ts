import type { AppLocale } from '@/lib/types';
import type { StudioSectionId } from './studio-types';

export interface StudioSectionCopy {
  label: string;
  short: string;
}

export interface StudioCopy {
  studioTitle: string;
  backToGrid: string;
  switchTool: string;
  undo: string;
  redo: string;
  save: string;
  saved: string;
  mockupBtn: string;
  capturing: string;
  shortcuts: string;
  resetAll: string;
  multiSlot: string;
  singlePoster: string;
  pickColorHint: string;
  cancelPick: string;
  addText: string;
  addImage: string;
  addQr: string;
  addBarcode: string;
  addDivider: string;
  addBrandBar: string;
  addStars: string;
  addPlayer: string;
  addWave: string;
  addStripes: string;
  noLayerSelected: string;
  emptyLayers: string;
  recoverTitle: string;
  recoverDesc: string;
  recoverBtn: string;
  discardBtn: string;
  close: string;
  apply: string;
  cropTitle: string;
  savedGallery: string;
  saveToGallery: string;
  searchSaved: string;
  load: string;
  delete: string;
  noSaved: string;
  fontPickerTitle: string;
  sections: Record<StudioSectionId, StudioSectionCopy>;
}

export const STUDIO_COPY: Record<AppLocale, StudioCopy> = {
  en: {
    studioTitle: 'PodsyPro Design Studio',
    backToGrid: 'All Tools',
    switchTool: 'Switch generator',
    undo: 'Undo',
    redo: 'Redo',
    save: 'Save',
    saved: 'Saved',
    mockupBtn: 'Send to Mockup',
    capturing: 'Preparing...',
    shortcuts: 'Shortcuts',
    resetAll: 'Reset Design',
    multiSlot: '8-Slot Grid',
    singlePoster: 'Single Poster',
    pickColorHint: 'Click any spot on canvas to pick color',
    cancelPick: 'Cancel',
    addText: 'Text',
    addImage: 'Image',
    addQr: 'QR Code',
    addBarcode: 'Barcode',
    addDivider: 'Divider',
    addBrandBar: 'Brand Bar',
    addStars: 'Stars',
    addPlayer: 'Player Bar',
    addWave: 'Soundwave',
    addStripes: 'Stripes',
    noLayerSelected: 'Select a layer on the canvas or in Layers to edit.',
    emptyLayers: 'No overlay layers yet. Add text, images, shapes, QR, stickers, or audio graphics.',
    recoverTitle: 'Restore Previous Session?',
    recoverDesc: 'An unsaved draft was found for this studio tool. Would you like to restore it?',
    recoverBtn: 'Restore Draft',
    discardBtn: 'Start Fresh',
    close: 'Close',
    apply: 'Apply',
    cropTitle: 'Crop Image',
    savedGallery: 'Saved Designs Gallery',
    saveToGallery: 'Save to Collection',
    searchSaved: 'Search saved designs...',
    load: 'Open',
    delete: 'Delete',
    noSaved: 'No saved designs yet. Click "Save to Collection" to keep your work.',
    fontPickerTitle: 'Font Library (191+ & System)',
    sections: {
      history: { label: '1. History, Session & Saved', short: 'History' },
      templates: { label: '2. Templates, Themes & Layout', short: 'Themes' },
      canvas: { label: '3. Size, Canvas & View', short: 'Canvas' },
      transform: { label: '4. Selection, Position & Transform', short: 'Move' },
      align: { label: '5. Align, Distribute & Group', short: 'Align' },
      layers: { label: '6. Layers', short: 'Layers' },
      typography: { label: '7. Text & Typography', short: 'Type' },
      colors: { label: '8. Color & Background', short: 'Color' },
      border: { label: '9. Border & Shadow', short: 'Border' },
      image: { label: '10. Image Editing', short: 'Image' },
      filters: { label: '11. Filters, Texture & Distress', short: 'FX' },
      decor: { label: '12. Decor & Graphic Elements', short: 'Decor' },
      slots: { label: '13. Multi-Slot & Export', short: 'Export' },
      content: { label: '14. Content & Data Sources', short: 'Content' },
    },
  },
  tr: {
    studioTitle: 'PodsyPro Tasarım Stüdyosu',
    backToGrid: 'Tüm Araçlar',
    switchTool: 'Araç değiştir',
    undo: 'Geri Al',
    redo: 'İleri Al',
    save: 'Kaydet',
    saved: 'Kaydedildi',
    mockupBtn: "Mockup'a Gönder",
    capturing: 'Hazırlanıyor...',
    shortcuts: 'Kısayollar',
    resetAll: 'Sıfırla',
    multiSlot: '8’li Izgara',
    singlePoster: 'Tek Poster',
    pickColorHint: 'Renk almak için tuvalde bir noktaya tıklayın',
    cancelPick: 'İptal',
    addText: 'Metin',
    addImage: 'Görsel',
    addQr: 'QR Kod',
    addBarcode: 'Barkod',
    addDivider: 'Çizgi',
    addBrandBar: 'Marka Bar',
    addStars: 'Yıldızlar',
    addPlayer: 'Oynatıcı',
    addWave: 'Ses Dalgası',
    addStripes: 'Renk Şeridi',
    noLayerSelected: 'Düzenlemek için tuvalden veya Katmanlar listesinden bir öğe seçin.',
    emptyLayers: 'Henüz ek katman yok. Metin, görsel, şekil, QR, çıkartma veya grafik ekleyin.',
    recoverTitle: 'Önceki Oturum Kurtarılsın mı?',
    recoverDesc: 'Bu araç için kaydedilmemiş bir taslak bulundu. Geri yüklemek ister misiniz?',
    recoverBtn: 'Taslağı Yükle',
    discardBtn: 'Sıfırdan Başla',
    close: 'Kapat',
    apply: 'Uygula',
    cropTitle: 'Görsel Kırpma',
    savedGallery: 'Kayıtlı Tasarım Galerisi',
    saveToGallery: 'Koleksiyona Kaydet',
    searchSaved: 'Kayıtlı tasarımlarda ara...',
    load: 'Aç',
    delete: 'Sil',
    noSaved: 'Henüz kayıtlı tasarım yok. Saklamak için "Koleksiyona Kaydet"e tıklayın.',
    fontPickerTitle: 'Font Kütüphanesi (191+ & Sistem)',
    sections: {
      history: { label: '1. Geçmiş, Oturum ve Kayıt', short: 'Geçmiş' },
      templates: { label: '2. Şablon, Tema ve Düzen', short: 'Tema' },
      canvas: { label: '3. Boyut, Tuval ve Görünüm', short: 'Tuval' },
      transform: { label: '4. Seçim, Konum ve Dönüştürme', short: 'Konum' },
      align: { label: '5. Hizalama, Dağıtma ve Gruplama', short: 'Hizala' },
      layers: { label: '6. Katmanlar', short: 'Katman' },
      typography: { label: '7. Metin ve Tipografi', short: 'Yazı' },
      colors: { label: '8. Renk ve Arka Plan', short: 'Renk' },
      border: { label: '9. Kenarlık ve Gölge', short: 'Kenar' },
      image: { label: '10. Görsel Düzenleme', short: 'Görsel' },
      filters: { label: '11. Filtre, Doku ve Eskitme', short: 'Efekt' },
      decor: { label: '12. Dekor ve Grafik Öğeleri', short: 'Dekor' },
      slots: { label: '13. Çoklu Yuva ve Dışa Aktarma', short: 'Çıktı' },
      content: { label: '14. İçerik ve Veri Kaynakları', short: 'İçerik' },
    },
  },
  id: {
    studioTitle: 'PodsyPro Studio Desain',
    backToGrid: 'Semua Alat',
    switchTool: 'Ganti alat',
    undo: 'Urungkan',
    redo: 'Ulangi',
    save: 'Simpan',
    saved: 'Tersimpan',
    mockupBtn: 'Kirim ke Mockup',
    capturing: 'Menyiapkan...',
    shortcuts: 'Pintasan',
    resetAll: 'Reset',
    multiSlot: 'Grid 8-Slot',
    singlePoster: 'Poster Tunggal',
    pickColorHint: 'Klik titik di kanvas untuk mengambil warna',
    cancelPick: 'Batal',
    addText: 'Teks',
    addImage: 'Gambar',
    addQr: 'Kode QR',
    addBarcode: 'Barcode',
    addDivider: 'Garis',
    addBrandBar: 'Bar Merek',
    addStars: 'Bintang',
    addPlayer: 'Pemutar',
    addWave: 'Gelombang',
    addStripes: 'Garis Warna',
    noLayerSelected: 'Pilih layer di kanvas atau panel Layer untuk mengedit.',
    emptyLayers: 'Belum ada layer tambahan. Tambahkan teks, gambar, bentuk, QR, stiker, atau grafik.',
    recoverTitle: 'Pulihkan Sesi Sebelumnya?',
    recoverDesc: 'Draf yang belum disimpan ditemukan untuk alat ini. Ingin memulihkannya?',
    recoverBtn: 'Pulihkan Draf',
    discardBtn: 'Mulai Baru',
    close: 'Tutup',
    apply: 'Terapkan',
    cropTitle: 'Potong Gambar',
    savedGallery: 'Galeri Desain Tersimpan',
    saveToGallery: 'Simpan ke Koleksi',
    searchSaved: 'Cari desain tersimpan...',
    load: 'Buka',
    delete: 'Hapus',
    noSaved: 'Belum ada desain tersimpan. Klik "Simpan ke Koleksi" untuk menyimpan.',
    fontPickerTitle: 'Pustaka Font (191+ & Sistem)',
    sections: {
      history: { label: '1. Riwayat, Sesi & Simpan', short: 'Riwayat' },
      templates: { label: '2. Template, Tema & Tata Letak', short: 'Tema' },
      canvas: { label: '3. Ukuran, Kanvas & Tampilan', short: 'Kanvas' },
      transform: { label: '4. Seleksi, Posisi & Transformasi', short: 'Posisi' },
      align: { label: '5. Ratakan, Distribusi & Grup', short: 'Ratakan' },
      layers: { label: '6. Layer', short: 'Layer' },
      typography: { label: '7. Teks & Tipografi', short: 'Teks' },
      colors: { label: '8. Warna & Latar Belakang', short: 'Warna' },
      border: { label: '9. Garis Tepi & Bayangan', short: 'Tepi' },
      image: { label: '10. Pengeditan Gambar', short: 'Gambar' },
      filters: { label: '11. Filter, Tekstur & Efek', short: 'Efek' },
      decor: { label: '12. Dekorasi & Elemen Grafis', short: 'Dekor' },
      slots: { label: '13. Multi-Slot & Ekspor', short: 'Ekspor' },
      content: { label: '14. Konten & Sumber Data', short: 'Konten' },
    },
  },
};

export const STUDIO_SECTION_ORDER: StudioSectionId[] = [
  'content',
  'templates',
  'canvas',
  'typography',
  'colors',
  'image',
  'filters',
  'border',
  'decor',
  'layers',
  'transform',
  'align',
  'slots',
  'history',
];
