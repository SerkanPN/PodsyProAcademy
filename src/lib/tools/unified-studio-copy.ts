import type { AppLocale } from '@/lib/types';

export interface UnifiedStudioCopy {
  switchTool: string;
  searchTools: string;
  noToolsFound: string;
  backToAll: string;
  tabs: {
    design: string;
    layers: string;
    align: string;
    style: string;
    size: string;
  };
  stageModes: {
    tool: string;
    canvas: string;
    refresh: string;
    refreshing: string;
  };
  design: {
    modeHintTool: string;
    modeHintCanvas: string;
    openToolEditor: string;
    openCanvasStage: string;
    quickAdd: string;
    addText: string;
    addImage: string;
    addDivider: string;
    addFrame: string;
    addBarcode: string;
    addBadge: string;
    framePreview: string;
    posterFilter: string;
    noSnapshotTitle: string;
    noSnapshotDesc: string;
    captureNow: string;
  };
  layers: {
    empty: string;
    addText: string;
    addImage: string;
    shapesTitle: string;
    opacity: string;
    blendMode: string;
    group: string;
    ungroup: string;
    duplicate: string;
    delete: string;
    front: string;
    back: string;
    up: string;
    down: string;
    selectedCount: string;
    placeholderText: string;
  };
  align: {
    alignTitle: string;
    distributeTitle: string;
    distributeHint: string;
    transformTitle: string;
    nudgeTitle: string;
    guidesTitle: string;
    flipX: string;
    flipY: string;
    centerBoth: string;
    rotation: string;
    grid: string;
    centerGuides: string;
    rulers: string;
    safeArea: string;
    bleed: string;
    cropMarks: string;
    snap: string;
    selectLayerHint: string;
  };
  style: {
    textContent: string;
    fontTitle: string;
    weight: string;
    size: string;
    tracking: string;
    lineHeight: string;
    colorsTitle: string;
    primaryColor: string;
    bgColor: string;
    bgOpacity: string;
    border: string;
    radius: string;
    shadow: string;
    shadowBlur: string;
    palettesTitle: string;
    eyedropper: string;
    eyedropperUnsupported: string;
    applyToSelected: string;
    frameTitle: string;
    filterTitle: string;
    selectLayerHint: string;
  };
  footer: {
    undo: string;
    redo: string;
    save: string;
    saving: string;
    sendMockup: string;
    preparing: string;
    exportPng: string;
    exporting: string;
  };
  frames: Record<string, string>;
  filters: Record<string, string>;
}

export const UNIFIED_STUDIO_COPY: Record<AppLocale, UnifiedStudioCopy> = {
  en: {
    switchTool: 'Switch Poster Generator',
    searchTools: 'Search generators...',
    noToolsFound: 'No matching generators.',
    backToAll: 'All Tools',
    tabs: {
      design: 'Design',
      layers: 'Layers',
      align: 'Align',
      style: 'Style',
      size: 'Size',
    },
    stageModes: {
      tool: 'Tool Editor',
      canvas: 'Canvas & Layers',
      refresh: 'Sync Canvas',
      refreshing: 'Syncing...',
    },
    design: {
      modeHintTool: 'Edit the poster content directly inside the generator.',
      modeHintCanvas: 'Drag, resize, align, and style extra layers on top of the poster.',
      openToolEditor: 'Edit Tool Content',
      openCanvasStage: 'Open Layer Canvas',
      quickAdd: 'Quick Add Overlays',
      addText: 'Text',
      addImage: 'Image',
      addDivider: 'Divider',
      addFrame: 'Border',
      addBarcode: 'Barcode',
      addBadge: 'Badge',
      framePreview: 'Frame Preview',
      posterFilter: 'Poster Filter',
      noSnapshotTitle: 'Ready to style on the unified canvas',
      noSnapshotDesc: 'Sync your current poster from the generator to add layers, align elements, check print guides, or preview frames.',
      captureNow: 'Sync Poster Now',
    },
    layers: {
      empty: 'No overlay layers yet. Add text, images, or shapes to customize any poster.',
      addText: 'Add Text',
      addImage: 'Add Image',
      shapesTitle: 'Shapes & Stickers',
      opacity: 'Opacity',
      blendMode: 'Blend Mode',
      group: 'Group',
      ungroup: 'Ungroup',
      duplicate: 'Duplicate',
      delete: 'Delete',
      front: 'Front',
      back: 'Back',
      up: 'Up',
      down: 'Down',
      selectedCount: 'selected',
      placeholderText: 'YOUR TITLE HERE',
    },
    align: {
      alignTitle: 'Align to Canvas',
      distributeTitle: 'Distribute',
      distributeHint: 'Select 3+ layers (Shift + Click) to distribute evenly.',
      transformTitle: 'Transform & Position',
      nudgeTitle: 'Fine Nudge',
      guidesTitle: 'Print Guides & Snap',
      flipX: 'Flip H',
      flipY: 'Flip V',
      centerBoth: 'Center',
      rotation: 'Rotation',
      grid: 'Grid',
      centerGuides: 'Guides',
      rulers: 'Rulers',
      safeArea: 'Safe Area',
      bleed: 'Bleed',
      cropMarks: 'Crop Marks',
      snap: 'Snap',
      selectLayerHint: 'Select a layer on the canvas to transform or nudge it.',
    },
    style: {
      textContent: 'Text Content',
      fontTitle: 'Unified Font Library',
      weight: 'Weight',
      size: 'Size',
      tracking: 'Spacing',
      lineHeight: 'Line H.',
      colorsTitle: 'Colors & Box',
      primaryColor: 'Color',
      bgColor: 'Fill',
      bgOpacity: 'Fill Opacity',
      border: 'Border',
      radius: 'Radius',
      shadow: 'Drop Shadow',
      shadowBlur: 'Blur',
      palettesTitle: 'Palette Presets',
      eyedropper: 'Pick',
      eyedropperUnsupported: 'Color picker is not supported in this browser.',
      applyToSelected: 'Apply color to selected layer',
      frameTitle: 'Frame Mockup',
      filterTitle: 'Poster Filter',
      selectLayerHint: 'Select a text or shape layer to style it. Fonts stay ready below.',
    },
    footer: {
      undo: 'Undo',
      redo: 'Redo',
      save: 'Save',
      saving: 'Saving...',
      sendMockup: 'Mockup (72 DPI JPG)',
      preparing: 'Preparing...',
      exportPng: '300 DPI PNG',
      exporting: 'Exporting...',
    },
    frames: {
      flat: 'Flat',
      'matte-black': 'Matte Black',
      'natural-oak': 'Oak',
      'gallery-white': 'White',
      walnut: 'Walnut',
    },
    filters: {
      none: 'Original',
      grayscale: 'B&W',
      sepia: 'Sepia',
      warm: 'Warm',
      cool: 'Cool',
      vintage: 'Vintage',
      'high-contrast': 'Crisp',
      muted: 'Muted',
    },
  },
  tr: {
    switchTool: 'Poster Aracını Değiştir',
    searchTools: 'Araçlarda ara...',
    noToolsFound: 'Eşleşen araç bulunamadı.',
    backToAll: 'Tüm Araçlar',
    tabs: {
      design: 'Tasarım',
      layers: 'Katman',
      align: 'Hizala',
      style: 'Stil',
      size: 'Boyut',
    },
    stageModes: {
      tool: 'Araç Editörü',
      canvas: 'Tuval & Katmanlar',
      refresh: 'Tuvali Yenile',
      refreshing: 'Yenileniyor...',
    },
    design: {
      modeHintTool: 'Poster içeriğini doğrudan seçili araç içinde düzenleyin.',
      modeHintCanvas: 'Poster üzerine katman ekleyin, taşıyın, hizalayın ve stil verin.',
      openToolEditor: 'Araç İçeriğini Düzenle',
      openCanvasStage: 'Katman Tuvalini Aç',
      quickAdd: 'Hızlı Katman Ekle',
      addText: 'Metin',
      addImage: 'Görsel',
      addDivider: 'Çizgi',
      addFrame: 'Çerçeve',
      addBarcode: 'Barkod',
      addBadge: 'Rozet',
      framePreview: 'Çerçeve Önizleme',
      posterFilter: 'Poster Filtresi',
      noSnapshotTitle: 'Ortak tuvalde düzenlemeye hazır',
      noSnapshotDesc: 'Katman eklemek, hizalamak, baskı kılavuzlarını görmek veya çerçeve önizlemek için posteri senkronize edin.',
      captureNow: 'Posteri Şimdi Getir',
    },
    layers: {
      empty: 'Henüz katman yok. Herhangi bir postere metin, görsel veya şekil ekleyebilirsiniz.',
      addText: 'Metin Ekle',
      addImage: 'Görsel Ekle',
      shapesTitle: 'Şekiller & Çıkartmalar',
      opacity: 'Saydamlık',
      blendMode: 'Karışım Modu',
      group: 'Grupla',
      ungroup: 'Grubu Çöz',
      duplicate: 'Çoğalt',
      delete: 'Sil',
      front: 'En Üst',
      back: 'En Alt',
      up: 'Yukarı',
      down: 'Aşağı',
      selectedCount: 'seçili',
      placeholderText: 'BAŞLIĞINIZ BURAYA',
    },
    align: {
      alignTitle: 'Tuvale Hizala',
      distributeTitle: 'Eşit Dağıt',
      distributeHint: 'Eşit dağıtmak için 3+ katman seçin (Shift + Tık).',
      transformTitle: 'Konum & Boyut',
      nudgeTitle: 'Hassas Kaydırma',
      guidesTitle: 'Baskı Kılavuzları & Yapışma',
      flipX: 'Yatay Çevir',
      flipY: 'Dikey Çevir',
      centerBoth: 'Ortala',
      rotation: 'Döndürme',
      grid: 'Izgara',
      centerGuides: 'Kılavuz',
      rulers: 'Cetvel',
      safeArea: 'Güvenli Alan',
      bleed: 'Taşma',
      cropMarks: 'Kesim İzi',
      snap: 'Yapış',
      selectLayerHint: 'Taşımak veya kaydırmak için tuvalde bir katman seçin.',
    },
    style: {
      textContent: 'Metin İçeriği',
      fontTitle: 'Birleşik Font Kütüphanesi',
      weight: 'Kalınlık',
      size: 'Boyut',
      tracking: 'Harf Aralığı',
      lineHeight: 'Satır Y.',
      colorsTitle: 'Renkler & Kutu',
      primaryColor: 'Renk',
      bgColor: 'Dolgu',
      bgOpacity: 'Dolgu Opaklık',
      border: 'Kenarlık',
      radius: 'Köşe',
      shadow: 'Gölge',
      shadowBlur: 'Bulanıklık',
      palettesTitle: 'Renk Paletleri',
      eyedropper: 'Seç',
      eyedropperUnsupported: 'Bu tarayıcı renk damlalığını desteklemiyor.',
      applyToSelected: 'Rengi seçili katmana uygula',
      frameTitle: 'Çerçeve Önizleme',
      filterTitle: 'Poster Filtresi',
      selectLayerHint: 'Stil vermek için bir metin veya şekil katmanı seçin. Fontlar aşağıda hazır.',
    },
    footer: {
      undo: 'Geri',
      redo: 'İleri',
      save: 'Kaydet',
      saving: 'Kaydediliyor...',
      sendMockup: 'Mockup (72 DPI JPG)',
      preparing: 'Hazırlanıyor...',
      exportPng: '300 DPI PNG',
      exporting: 'Aktarılıyor...',
    },
    frames: {
      flat: 'Düz',
      'matte-black': 'Mat Siyah',
      'natural-oak': 'Meşe',
      'gallery-white': 'Beyaz',
      walnut: 'Ceviz',
    },
    filters: {
      none: 'Orijinal',
      grayscale: 'Siyah-Beyaz',
      sepia: 'Sepya',
      warm: 'Sıcak',
      cool: 'Soğuk',
      vintage: 'Vintage',
      'high-contrast': 'Keskin',
      muted: 'Soft',
    },
  },
  id: {
    switchTool: 'Ganti Pembuat Poster',
    searchTools: 'Cari pembuat poster...',
    noToolsFound: 'Tidak ada alat yang cocok.',
    backToAll: 'Semua Alat',
    tabs: {
      design: 'Desain',
      layers: 'Layer',
      align: 'Ratakan',
      style: 'Gaya',
      size: 'Ukuran',
    },
    stageModes: {
      tool: 'Editor Alat',
      canvas: 'Kanvas & Layer',
      refresh: 'Sinkronkan',
      refreshing: 'Menyinkronkan...',
    },
    design: {
      modeHintTool: 'Edit isi poster langsung di dalam pembuat poster.',
      modeHintCanvas: 'Seret, ubah ukuran, ratakan, dan atur gaya layer tambahan di atas poster.',
      openToolEditor: 'Edit Konten Alat',
      openCanvasStage: 'Buka Kanvas Layer',
      quickAdd: 'Tambah Cepat',
      addText: 'Teks',
      addImage: 'Gambar',
      addDivider: 'Garis',
      addFrame: 'Bingkai',
      addBarcode: 'Barcode',
      addBadge: 'Lencana',
      framePreview: 'Pratinjau Bingkai',
      posterFilter: 'Filter Poster',
      noSnapshotTitle: 'Siap diatur di kanvas terpadu',
      noSnapshotDesc: 'Sinkronkan poster saat ini untuk menambah layer, meratakan elemen, panduan cetak, atau bingkai.',
      captureNow: 'Sinkronkan Poster',
    },
    layers: {
      empty: 'Belum ada layer tambahan. Tambahkan teks, gambar, atau bentuk ke poster mana pun.',
      addText: 'Tambah Teks',
      addImage: 'Tambah Gambar',
      shapesTitle: 'Bentuk & Stiker',
      opacity: 'Opasitas',
      blendMode: 'Mode Campur',
      group: 'Grup',
      ungroup: 'Pisah Grup',
      duplicate: 'Duplikat',
      delete: 'Hapus',
      front: 'Depan',
      back: 'Belakang',
      up: 'Naik',
      down: 'Turun',
      selectedCount: 'dipilih',
      placeholderText: 'JUDUL ANDA DI SINI',
    },
    align: {
      alignTitle: 'Ratakan ke Kanvas',
      distributeTitle: 'Distribusikan',
      distributeHint: 'Pilih 3+ layer (Shift + Klik) untuk distribusi merata.',
      transformTitle: 'Transformasi & Posisi',
      nudgeTitle: 'Geser Halus',
      guidesTitle: 'Panduan Cetak & Snap',
      flipX: 'Balik H',
      flipY: 'Balik V',
      centerBoth: 'Tengah',
      rotation: 'Rotasi',
      grid: 'Grid',
      centerGuides: 'Panduan',
      rulers: 'Penggaris',
      safeArea: 'Area Aman',
      bleed: 'Bleed',
      cropMarks: 'Tanda Potong',
      snap: 'Snap',
      selectLayerHint: 'Pilih layer di kanvas untuk mengubah posisi atau menggeser.',
    },
    style: {
      textContent: 'Konten Teks',
      fontTitle: 'Pustaka Font Terpadu',
      weight: 'Ketebalan',
      size: 'Ukuran',
      tracking: 'Spasi',
      lineHeight: 'Tinggi Baris',
      colorsTitle: 'Warna & Kotak',
      primaryColor: 'Warna',
      bgColor: 'Isi',
      bgOpacity: 'Opasitas Isi',
      border: 'Garis Tepi',
      radius: 'Radius',
      shadow: 'Bayangan',
      shadowBlur: 'Blur',
      palettesTitle: 'Palet Warna',
      eyedropper: 'Ambil',
      eyedropperUnsupported: 'Pemilih warna tidak didukung di browser ini.',
      applyToSelected: 'Terapkan warna ke layer terpilih',
      frameTitle: 'Mockup Bingkai',
      filterTitle: 'Filter Poster',
      selectLayerHint: 'Pilih layer teks atau bentuk untuk mengatur gaya. Font siap di bawah.',
    },
    footer: {
      undo: 'Urungkan',
      redo: 'Ulangi',
      save: 'Simpan',
      saving: 'Menyimpan...',
      sendMockup: 'Mockup (72 DPI JPG)',
      preparing: 'Menyiapkan...',
      exportPng: '300 DPI PNG',
      exporting: 'Mengekspor...',
    },
    frames: {
      flat: 'Datar',
      'matte-black': 'Hitam Doff',
      'natural-oak': 'Ek',
      'gallery-white': 'Putih',
      walnut: 'Kenari',
    },
    filters: {
      none: 'Asli',
      grayscale: 'Hitam Putih',
      sepia: 'Sepia',
      warm: 'Hangat',
      cool: 'Sejuk',
      vintage: 'Vintage',
      'high-contrast': 'Tajam',
      muted: 'Lembut',
    },
  },
};
