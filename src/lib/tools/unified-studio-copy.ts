import type { AppLocale } from '@/lib/types';

export interface UnifiedStudioCopy {
  switchTool: string;
  searchTools: string;
  noToolsFound: string;
  backToAll: string;
  expandPanel: string;
  collapsePanel: string;
  tabs: {
    tool: string;
    fx: string;
    layers: string;
    add: string;
    type: string;
    align: string;
    size: string;
  };
  stageModes: {
    tool: string;
    canvas: string;
    refresh: string;
    refreshing: string;
  };
  labels: {
    openToolEditor: string;
    openCanvasStage: string;
    quickAdd: string;
    themes: string;
    shuffle: string;
    saveLocal: string;
    loadLocal: string;
    resetProject: string;
    savedNote: string;
    loadedNote: string;
    bgFill: string;
    bgPosterOnly: string;
    bgSolid: string;
    bgLinear: string;
    bgRadial: string;
    angle: string;
    bgImage: string;
    uploadBg: string;
    clearBg: string;
    overlayColor: string;
    matTitle: string;
    matWidth: string;
    posterOpacity: string;
    posterFit: string;
    adjustTitle: string;
    filterPresets: string;
    brightness: string;
    contrast: string;
    saturation: string;
    hue: string;
    blur: string;
    sepia: string;
    grayscale: string;
    invert: string;
    textureTitle: string;
    grain: string;
    vignette: string;
    scratches: string;
    frameTitle: string;
    resetFx: string;
    emptyLayers: string;
    addText: string;
    addArcText: string;
    addImage: string;
    addBrandBar: string;
    lockAll: string;
    unlockAll: string;
    group: string;
    ungroup: string;
    opacity: string;
    blendMode: string;
    qrTitle: string;
    qrPlaceholder: string;
    addQr: string;
    barcodeTitle: string;
    barcodeCaption: string;
    addBarcode: string;
    shapesTitle: string;
    dividersTitle: string;
    stampsTitle: string;
    textContent: string;
    arcText: string;
    arcCurve: string;
    fontTitle: string;
    weight: string;
    size: string;
    tracking: string;
    lineHeight: string;
    outline: string;
    boxColors: string;
    padding: string;
    border: string;
    radius: string;
    shadow: string;
    shadowBlur: string;
    dominantColors: string;
    scanColors: string;
    eyedropper: string;
    eyedropperUnsupported: string;
    palettesTitle: string;
    alignTitle: string;
    distributeTitle: string;
    distributeHint: string;
    transformTitle: string;
    scale: string;
    rotation: string;
    skewX: string;
    skewY: string;
    flipH: string;
    flipV: string;
    center: string;
    nudgeTitle: string;
    guidesTitle: string;
    grid: string;
    thirds: string;
    centerGuides: string;
    rulers: string;
    safeArea: string;
    bleed: string;
    cropMarks: string;
    snap: string;
    exportsTitle: string;
    exportPdf: string;
    exportSvg: string;
    copyClipboard: string;
    copiedNote: string;
    printPoster: string;
    uploadDirect: string;
    undo: string;
    redo: string;
    save: string;
    saving: string;
    sendMockup: string;
    preparing: string;
    noSnapshotTitle: string;
    noSnapshotDesc: string;
    captureNow: string;
    selectLayerHint: string;
    brandBarDefault: string;
    placeholderText: string;
  };
  frames: Record<string, string>;
}

export const UNIFIED_STUDIO_COPY: Record<AppLocale, UnifiedStudioCopy> = {
  en: {
    switchTool: 'Switch Poster Generator',
    searchTools: 'Search generators...',
    noToolsFound: 'No matching generators.',
    backToAll: 'All Tools',
    expandPanel: 'Expand Panel',
    collapsePanel: 'Collapse Panel',
    tabs: {
      tool: 'Tool',
      fx: 'BG & FX',
      layers: 'Layers',
      add: 'Add',
      type: 'Type',
      align: 'Align',
      size: 'Size',
    },
    stageModes: {
      tool: 'Tool Editor',
      canvas: 'Studio Canvas',
      refresh: 'Sync Canvas',
      refreshing: 'Syncing...',
    },
    labels: {
      openToolEditor: 'Tool Content',
      openCanvasStage: 'Studio Canvas',
      quickAdd: 'Quick Add Overlays',
      themes: 'Ready Themes',
      shuffle: 'Shuffle Palette',
      saveLocal: 'Save Draft',
      loadLocal: 'Load Draft',
      resetProject: 'Reset All',
      savedNote: 'Draft saved locally.',
      loadedNote: 'Draft restored.',
      bgFill: 'Background Fill',
      bgPosterOnly: 'Poster',
      bgSolid: 'Solid',
      bgLinear: 'Linear',
      bgRadial: 'Radial',
      angle: 'Angle',
      bgImage: 'Background Photo',
      uploadBg: 'Upload BG',
      clearBg: 'Clear',
      overlayColor: 'Overlay Wash',
      matTitle: 'Mat / Passepartout',
      matWidth: 'Mat Border',
      posterOpacity: 'Artwork Opacity',
      posterFit: 'Artwork Fit',
      adjustTitle: 'Color Adjustments',
      filterPresets: 'Filter Presets',
      brightness: 'Brightness',
      contrast: 'Contrast',
      saturation: 'Saturation',
      hue: 'Hue',
      blur: 'Blur',
      sepia: 'Sepia',
      grayscale: 'Grayscale',
      invert: 'Invert',
      textureTitle: 'Paper Texture & Grain',
      grain: 'Film Grain',
      vignette: 'Vignette',
      scratches: 'Dust & Scratches',
      frameTitle: 'Frame Mockup',
      resetFx: 'Reset All FX',
      emptyLayers: 'No extra layers yet. Add text, curved text, QR codes, barcodes, images, or stickers.',
      addText: 'Text',
      addArcText: 'Arc Text',
      addImage: 'Image',
      addBrandBar: 'Brand Bar',
      lockAll: 'Lock All',
      unlockAll: 'Unlock All',
      group: 'Group',
      ungroup: 'Ungroup',
      opacity: 'Opacity',
      blendMode: 'Blend Mode',
      qrTitle: 'Scannable QR Code',
      qrPlaceholder: 'https://open.spotify.com/...',
      addQr: 'Add QR Code',
      barcodeTitle: 'Barcode Sticker',
      barcodeCaption: 'Barcode Label',
      addBarcode: 'Add Barcode',
      shapesTitle: 'Shapes',
      dividersTitle: 'Dividers & Borders',
      stampsTitle: 'Stamps, Badges & Icons',
      textContent: 'Text Content',
      arcText: 'Curved / Arc Text',
      arcCurve: 'Curve Angle',
      fontTitle: 'Unified Font Library (191)',
      weight: 'Weight',
      size: 'Size',
      tracking: 'Spacing',
      lineHeight: 'Line H.',
      outline: 'Text Outline',
      boxColors: 'Colors & Text Box',
      padding: 'Padding',
      border: 'Border',
      radius: 'Radius',
      shadow: 'Drop Shadow',
      shadowBlur: 'Blur',
      dominantColors: 'Poster Colors',
      scanColors: 'Scan Poster Colors',
      eyedropper: 'Pick',
      eyedropperUnsupported: 'Eyedropper is not supported in this browser.',
      palettesTitle: 'Palette Presets',
      alignTitle: 'Align to Canvas',
      distributeTitle: 'Distribute Evenly',
      distributeHint: 'Select 3+ layers (Shift + Click) to distribute.',
      transformTitle: 'Transform & Skew',
      scale: 'Scale',
      rotation: 'Rotation',
      skewX: 'Skew X',
      skewY: 'Skew Y',
      flipH: 'Flip H',
      flipV: 'Flip V',
      center: 'Center',
      nudgeTitle: 'Fine Nudge',
      guidesTitle: 'Print Guides & Snap',
      grid: 'Grid',
      thirds: '3rds',
      centerGuides: 'Guides',
      rulers: 'Rulers',
      safeArea: 'Safe Area',
      bleed: 'Bleed',
      cropMarks: 'Crop',
      snap: 'Snap',
      exportsTitle: 'More Print Exports',
      exportPdf: 'Print PDF',
      exportSvg: 'SVG File',
      copyClipboard: 'Copy Image',
      copiedNote: 'High-res poster copied to clipboard.',
      printPoster: 'Print',
      uploadDirect: 'Upload Image to Mockup',
      undo: 'Undo',
      redo: 'Redo',
      save: 'Save',
      saving: 'Saving...',
      sendMockup: 'Mockup (72 DPI JPG)',
      preparing: 'Preparing...',
      noSnapshotTitle: 'Sync your poster into the Studio Canvas',
      noSnapshotDesc: 'Pull the live artwork from your active generator to use all combined tools: adjustments, paper grain, mat, QR, shapes, fonts, guides, and print exports.',
      captureNow: 'Sync Poster Now',
      selectLayerHint: 'Select a layer on the canvas to edit its properties.',
      brandBarDefault: 'EDITION NO. 01 · ARCHIVE PRINT',
      placeholderText: 'YOUR TITLE HERE',
    },
    frames: {
      flat: 'Flat',
      'matte-black': 'Matte Black',
      'natural-oak': 'Oak',
      'gallery-white': 'White',
      walnut: 'Walnut',
      'brushed-gold': 'Gold',
    },
  },
  tr: {
    switchTool: 'Poster Aracını Değiştir',
    searchTools: 'Araçlarda ara...',
    noToolsFound: 'Eşleşen araç bulunamadı.',
    backToAll: 'Tüm Araçlar',
    expandPanel: 'Paneli Aç',
    collapsePanel: 'Paneli Daralt',
    tabs: {
      tool: 'Araç',
      fx: 'Arka/FX',
      layers: 'Katman',
      add: 'Ekle',
      type: 'Yazı',
      align: 'Hizala',
      size: 'Boyut',
    },
    stageModes: {
      tool: 'Araç Editörü',
      canvas: 'Stüdyo Tuvali',
      refresh: 'Tuvali Yenile',
      refreshing: 'Yenileniyor...',
    },
    labels: {
      openToolEditor: 'Araç İçeriği',
      openCanvasStage: 'Stüdyo Tuvali',
      quickAdd: 'Hızlı Katman Ekle',
      themes: 'Hazır Temalar',
      shuffle: 'Palet Karıştır',
      saveLocal: 'Taslağı Kaydet',
      loadLocal: 'Taslağı Yükle',
      resetProject: 'Sıfırla',
      savedNote: 'Taslak tarayıcıya kaydedildi.',
      loadedNote: 'Taslak geri yüklendi.',
      bgFill: 'Arka Plan Dolgusu',
      bgPosterOnly: 'Poster',
      bgSolid: 'Düz',
      bgLinear: 'Lineer',
      bgRadial: 'Radyal',
      angle: 'Açı',
      bgImage: 'Arka Plan Görseli',
      uploadBg: 'Görsel Yükle',
      clearBg: 'Temizle',
      overlayColor: 'Üst Renk Perdesi',
      matTitle: 'Paspartu / İç Çerçeve',
      matWidth: 'Paspartu Kalınlık',
      posterOpacity: 'Eser Opaklık',
      posterFit: 'Sığdırma',
      adjustTitle: 'Renk Ayarları',
      filterPresets: 'Hazır Filtreler',
      brightness: 'Parlaklık',
      contrast: 'Kontrast',
      saturation: 'Doygunluk',
      hue: 'Ton',
      blur: 'Bulanıklık',
      sepia: 'Sepya',
      grayscale: 'Siyah-Beyaz',
      invert: 'Ters Çevir',
      textureTitle: 'Kağıt Dokusu & Gren',
      grain: 'Film Greni',
      vignette: 'Vinyet',
      scratches: 'Toz & Çizik',
      frameTitle: 'Çerçeve Önizleme',
      resetFx: 'Efektleri Sıfırla',
      emptyLayers: 'Henüz ekstra katman yok. Metin, kavisli yazı, QR kod, barkod, görsel veya çıkartma ekleyin.',
      addText: 'Metin',
      addArcText: 'Kavisli',
      addImage: 'Görsel',
      addBrandBar: 'İmza Bar',
      lockAll: 'Tümünü Kilitle',
      unlockAll: 'Kilitleri Aç',
      group: 'Grupla',
      ungroup: 'Grubu Çöz',
      opacity: 'Saydamlık',
      blendMode: 'Karışım Modu',
      qrTitle: 'Gerçek QR Kod Oluştur',
      qrPlaceholder: 'https://open.spotify.com/...',
      addQr: 'QR Kod Ekle',
      barcodeTitle: 'Barkod Çıkartması',
      barcodeCaption: 'Barkod Etiketi',
      addBarcode: 'Barkod Ekle',
      shapesTitle: 'Şekiller',
      dividersTitle: 'Çizgi & Çerçeveler',
      stampsTitle: 'Mühür, Rozet & İkonlar',
      textContent: 'Metin İçeriği',
      arcText: 'Kavisli / Yay Yazı',
      arcCurve: 'Kavis Açısı',
      fontTitle: 'Birleşik Font Kütüphanesi (191)',
      weight: 'Kalınlık',
      size: 'Boyut',
      tracking: 'Harf Aralığı',
      lineHeight: 'Satır Y.',
      outline: 'Yazı Konturu',
      boxColors: 'Renkler & Kutu',
      padding: 'İç Boşluk',
      border: 'Kenarlık',
      radius: 'Köşe',
      shadow: 'Gölge',
      shadowBlur: 'Bulanıklık',
      dominantColors: 'Poster Renkleri',
      scanColors: 'Posterden Renk Tara',
      eyedropper: 'Seç',
      eyedropperUnsupported: 'Bu tarayıcı damlalığı desteklemiyor.',
      palettesTitle: 'Palet Şablonları',
      alignTitle: 'Tuvale Hizala',
      distributeTitle: 'Eşit Dağıt',
      distributeHint: 'Eşit dağıtmak için 3+ katman seçin (Shift + Tık).',
      transformTitle: 'Konum, Ölçek & Eğim',
      scale: 'Ölçek',
      rotation: 'Döndürme',
      skewX: 'Eğim X',
      skewY: 'Eğim Y',
      flipH: 'Yatay',
      flipV: 'Dikey',
      center: 'Ortala',
      nudgeTitle: 'Hassas Kaydırma',
      guidesTitle: 'Baskı Kılavuzları & Yapışma',
      grid: 'Izgara',
      thirds: '3lü',
      centerGuides: 'Kılavuz',
      rulers: 'Cetvel',
      safeArea: 'Güvenli',
      bleed: 'Taşma',
      cropMarks: 'Kesim',
      snap: 'Yapış',
      exportsTitle: 'Ekstra Baskı Çıktıları',
      exportPdf: 'Baskı PDF',
      exportSvg: 'SVG Dosya',
      copyClipboard: 'Kopyala',
      copiedNote: 'Yüksek çözünürlüklü poster panoya kopyalandı.',
      printPoster: 'Yazdır',
      uploadDirect: 'Mockup\'a Görsel Yükle',
      undo: 'Geri',
      redo: 'İleri',
      save: 'Kaydet',
      saving: 'Kaydediliyor...',
      sendMockup: 'Mockup (72 DPI JPG)',
      preparing: 'Hazırlanıyor...',
      noSnapshotTitle: 'Posterinizi Stüdyo Tuvaline Getirin',
      noSnapshotDesc: 'Renk ayarı, gren, kağıt dokusu, paspartu, QR kod, kavisli yazı, çıkartma, kılavuz ve PDF/SVG/300 DPI çıktıların tamamını kullanmak için posteri senkronize edin.',
      captureNow: 'Posteri Şimdi Getir',
      selectLayerHint: 'Ayarlamak için tuvalde bir katman seçin.',
      brandBarDefault: 'BASKI NO. 01 · ARŞİV EDİSYON',
      placeholderText: 'BAŞLIĞINIZ BURAYA',
    },
    frames: {
      flat: 'Düz',
      'matte-black': 'Mat Siyah',
      'natural-oak': 'Meşe',
      'gallery-white': 'Beyaz',
      walnut: 'Ceviz',
      'brushed-gold': 'Altın',
    },
  },
  id: {
    switchTool: 'Ganti Pembuat Poster',
    searchTools: 'Cari pembuat poster...',
    noToolsFound: 'Tidak ada alat yang cocok.',
    backToAll: 'Semua Alat',
    expandPanel: 'Perluas Panel',
    collapsePanel: 'Ciutkan Panel',
    tabs: {
      tool: 'Alat',
      fx: 'BG & FX',
      layers: 'Layer',
      add: 'Tambah',
      type: 'Teks',
      align: 'Ratakan',
      size: 'Ukuran',
    },
    stageModes: {
      tool: 'Editor Alat',
      canvas: 'Kanvas Studio',
      refresh: 'Sinkronkan',
      refreshing: 'Menyinkronkan...',
    },
    labels: {
      openToolEditor: 'Konten Alat',
      openCanvasStage: 'Kanvas Studio',
      quickAdd: 'Tambah Cepat',
      themes: 'Tema Siap Pakai',
      shuffle: 'Acak Palet',
      saveLocal: 'Simpan Draf',
      loadLocal: 'Muat Draf',
      resetProject: 'Reset Semua',
      savedNote: 'Draf disimpan secara lokal.',
      loadedNote: 'Draf dipulihkan.',
      bgFill: 'Isian Latar Belakang',
      bgPosterOnly: 'Poster',
      bgSolid: 'Solid',
      bgLinear: 'Linier',
      bgRadial: 'Radial',
      angle: 'Sudut',
      bgImage: 'Foto Latar Belakang',
      uploadBg: 'Unggah BG',
      clearBg: 'Hapus',
      overlayColor: 'Lapisan Warna',
      matTitle: 'Mat / Passepartout',
      matWidth: 'Lebar Mat',
      posterOpacity: 'Opasitas Karya',
      posterFit: 'Penyesuaian',
      adjustTitle: 'Penyesuaian Warna',
      filterPresets: 'Preset Filter',
      brightness: 'Kecerahan',
      contrast: 'Kontras',
      saturation: 'Saturasi',
      hue: 'Hue',
      blur: 'Blur',
      sepia: 'Sepia',
      grayscale: 'Hitam Putih',
      invert: 'Balik Warna',
      textureTitle: 'Tekstur Kertas & Grain',
      grain: 'Grain Film',
      vignette: 'Vignette',
      scratches: 'Debu & Goresan',
      frameTitle: 'Mockup Bingkai',
      resetFx: 'Reset FX',
      emptyLayers: 'Belum ada layer. Tambahkan teks, teks lengkung, QR, barcode, gambar, atau stiker.',
      addText: 'Teks',
      addArcText: 'Lengkung',
      addImage: 'Gambar',
      addBrandBar: 'Bar Merek',
      lockAll: 'Kunci Semua',
      unlockAll: 'Buka Kunci',
      group: 'Grup',
      ungroup: 'Pisah Grup',
      opacity: 'Opasitas',
      blendMode: 'Mode Campur',
      qrTitle: 'Kode QR Asli',
      qrPlaceholder: 'https://open.spotify.com/...',
      addQr: 'Tambah QR',
      barcodeTitle: 'Stiker Barcode',
      barcodeCaption: 'Label Barcode',
      addBarcode: 'Tambah Barcode',
      shapesTitle: 'Bentuk',
      dividersTitle: 'Garis & Bingkai',
      stampsTitle: 'Stempel, Lencana & Ikon',
      textContent: 'Konten Teks',
      arcText: 'Teks Melengkung',
      arcCurve: 'Sudut Lengkung',
      fontTitle: 'Pustaka Font Terpadu (191)',
      weight: 'Ketebalan',
      size: 'Ukuran',
      tracking: 'Spasi',
      lineHeight: 'Tinggi Baris',
      outline: 'Garis Luar Teks',
      boxColors: 'Warna & Kotak Teks',
      padding: 'Padding',
      border: 'Garis Tepi',
      radius: 'Radius',
      shadow: 'Bayangan',
      shadowBlur: 'Blur',
      dominantColors: 'Warna Poster',
      scanColors: 'Pindai Warna Poster',
      eyedropper: 'Ambil',
      eyedropperUnsupported: 'Pemilih warna tidak didukung di browser ini.',
      palettesTitle: 'Preset Palet',
      alignTitle: 'Ratakan ke Kanvas',
      distributeTitle: 'Distribusikan',
      distributeHint: 'Pilih 3+ layer (Shift + Klik) untuk distribusi.',
      transformTitle: 'Transformasi & Skew',
      scale: 'Skala',
      rotation: 'Rotasi',
      skewX: 'Skew X',
      skewY: 'Skew Y',
      flipH: 'Balik H',
      flipV: 'Balik V',
      center: 'Tengah',
      nudgeTitle: 'Geser Halus',
      guidesTitle: 'Panduan Cetak & Snap',
      grid: 'Grid',
      thirds: '3rds',
      centerGuides: 'Panduan',
      rulers: 'Penggaris',
      safeArea: 'Aman',
      bleed: 'Bleed',
      cropMarks: 'Potong',
      snap: 'Snap',
      exportsTitle: 'Ekspor Cetak Tambahan',
      exportPdf: 'PDF Cetak',
      exportSvg: 'File SVG',
      copyClipboard: 'Salin',
      copiedNote: 'Poster resolusi tinggi disalin.',
      printPoster: 'Cetak',
      uploadDirect: 'Unggah ke Mockup',
      undo: 'Urungkan',
      redo: 'Ulangi',
      save: 'Simpan',
      saving: 'Menyimpan...',
      sendMockup: 'Mockup (72 DPI JPG)',
      preparing: 'Menyiapkan...',
      noSnapshotTitle: 'Sinkronkan poster ke Kanvas Studio',
      noSnapshotDesc: 'Tarik karya langsung untuk memakai penyesuaian warna, grain, tekstur kertas, mat, QR, bentuk, font, panduan, dan ekspor cetak.',
      captureNow: 'Sinkronkan Sekarang',
      selectLayerHint: 'Pilih layer di kanvas untuk mengedit propertinya.',
      brandBarDefault: 'EDISI NO. 01 · CETAK ARSIP',
      placeholderText: 'JUDUL ANDA DI SINI',
    },
    frames: {
      flat: 'Datar',
      'matte-black': 'Hitam Doff',
      'natural-oak': 'Ek',
      'gallery-white': 'Putih',
      walnut: 'Kenari',
      'brushed-gold': 'Emas',
    },
  },
};
