import { OrientationMode, PrintRatioKey, ProductTemplate, TemplateId } from '../types/studio';

const SHARED_DIGITAL_FOOTER = `📐 INCLUDED PRINT RATIOS (300 DPI JPG/PDF — PORTRAIT, LANDSCAPE & SQUARE)
• ISO A-Series Size: Strictly A1 (594 × 841 mm / 23.4 × 33.1")
• 2:3 Ratio (40" Shortest Edge): 40 × 60" (Portrait) · 60 × 40" (Landscape)
• 3:4 Ratio (40" Shortest Edge): 40 × 53.3" (Portrait) · 53.3 × 40" (Landscape)
• 4:5 Ratio (40" Shortest Edge): 40 × 50" (Portrait) · 50 × 40" (Landscape)
• 1:1 Square (40" Shortest Edge): 40 × 40" (1016 × 1016 mm)

📦 FILE SPECIFICATIONS
• Resolution: 300 DPI print-ready sharpness for crisp typography and clean 3:4 frames.
• Color Profile: Print-calibrated RGB/CMYK compatible artwork for home or local print shops.
• Recommended Paper: 180–250 g/m² matte fine art paper (220–300 gsm cardstock for cut-out tickets).

⚠️ IMPORTANT NOTES
• Digital product only (no physical print or frame included).
• Colors may vary slightly across monitors and printers.
• Personal use only; digital files are non-refundable once accessed.`;

export const PRODUCT_TEMPLATES: ProductTemplate[] = [
  {
    id: 'dark-100',
    number: 1,
    group: 'A',
    name: 'Top 100 Movies Watchlist — Dark Cinema Edition',
    shortName: 'Top 100 Dark Cinema',
    subtitle: 'A1 & 40" Formats · 10×10 Grid · 3:4 Poster Slots · 5 Hollow Gold Stars',
    price: '$11.99',
    deliveryType: 'Instant Download',
    defaultOrientation: 'portrait',
    defaultFormatLabel: 'A1 Portrait (594 × 841 mm)',
    templateFilename: 'top_100_movies_3x4_A1.pdf',
    counterLabel: 'WATCHED',
    slotCount: 100,
    gridCols: 10,
    gridRows: 10,
    theme: {
      bg: '#0D0E12',
      surface: '#15171E',
      border: '#D4AF37',
      slotBg: '#121319',
      slotBorder: '#8A7228',
      textPrimary: '#F5F1E8',
      textMuted: '#A8A298',
      accent: '#D4AF37',
      starStroke: '#D4AF37',
      starFill: '#D4AF37',
    },
    etsy: {
      title: 'Top 100 Movies Watchlist Poster, Printable 5-Star Rating Tracker Wall Art Gift, Digital Download',
      categoryPath: 'Art & Collectibles > Prints > Digital Prints',
      attributes: 'Type: Digital | Orientation: Vertical / Horizontal / Square | Style: Minimalist / Mid-century | Colors: Obsidian Black / Antique Gold / Cream | Occasion: Birthday, Anniversary, Christmas, New Year',
      materials: ['Digital File', 'JPG', 'PDF', '300 DPI High Resolution', 'Printable Wall Art'],
      tags: [
        'movie bucket list',
        'cinema wall art',
        'gift for cinephile',
        'film checklist print',
        'home theater decor',
        'date night tracker',
        'digital film print',
        'printable movie log',
        'movie buff gift',
        'rate your movies',
        'dark cinema poster',
        'movie room decor',
        'anniversary gift',
      ],
      description: `This printable Top 100 Movies Watchlist Poster is an instant digital download featuring strict 3:4 portrait film slots and five empty outline stars beneath each movie so you can watch, rate, and display your personal cinema journey right on your wall.

Why film lovers choose this 5-star poster:
• Zero scratch-off mess: print fresh anytime and rate films cleanly with gel pens, metallic markers, or tiny star stickers.
• Personal identity decor: showcases both what you watched and how much you genuinely loved each screening.
• Instant last-minute gift: zero shipping wait for birthdays, anniversaries, Christmas, New Year challenges, or housewarmings.
• Large gallery scale: calibrated for A1 (594 × 841 mm) and 40-inch shortest-edge formats in Portrait, Landscape, or Square.

${SHARED_DIGITAL_FOOTER}`,
    },
  },
  {
    id: 'cream-100',
    number: 2,
    group: 'A',
    name: 'Top 100 Movies Watchlist — Cream Retro Edition',
    shortName: 'Top 100 Cream Retro',
    subtitle: 'A1 & 40" Formats · 10×10 Grid · Warm Ivory & Antique Gold',
    price: '$11.99',
    deliveryType: 'Instant Download',
    defaultOrientation: 'portrait',
    defaultFormatLabel: 'A1 Portrait (594 × 841 mm)',
    templateFilename: 'top_100_movies_3x4_cream_A1.pdf',
    counterLabel: 'WATCHED',
    slotCount: 100,
    gridCols: 10,
    gridRows: 10,
    theme: {
      bg: '#F7F3E9',
      surface: '#EFE9DB',
      border: '#B88A38',
      slotBg: '#FBF9F4',
      slotBorder: '#C7B899',
      textPrimary: '#1D1D1F',
      textMuted: '#6E6659',
      accent: '#B88A38',
      starStroke: '#B88A38',
      starFill: '#B88A38',
    },
    etsy: {
      title: 'Cream Top 100 Movies Watchlist Poster, Printable 5-Star Rating Chart, Minimalist Film Download',
      categoryPath: 'Art & Collectibles > Prints > Digital Prints',
      attributes: 'Style: Minimalist, Cream Retro, Mid-century Modern | Colors: Cream / Ivory / Antique Gold | Format: Digital Download (300 DPI PDF/JPG)',
      materials: ['Digital File', 'PDF', 'JPG', '300 DPI High Resolution', 'Printable Wall Art'],
      tags: [
        'movie bucket list',
        'gift for cinephile',
        'cinema wall art',
        'beige movie poster',
        'date night tracker',
        'printable movie log',
        'rate your movies',
        'film checklist art',
        'movie buff present',
        'neutral wall decor',
        'anniversary gift',
        'home theater print',
        'new year watchlist',
      ],
      description: `This Cream Retro Top 100 Movies Watchlist Poster is a printable digital download featuring 100 portrait 3:4 film slots and five empty outline stars beneath each movie title so you can watch, rate, and showcase your cinema journey in a warm, gallery-clean aesthetic.

Why buyers love this design:
• Warm ivory & antique gold palette blends seamlessly with Scandinavian, boho, and neutral living rooms.
• Zero scratch-off foil dust — color neatly with gold pens, black fineliners, colored pencils, or tiny star stickers.
• Crisp 300 DPI A1 and 40"-shortest-edge printable files in Vertical, Horizontal, and Square layouts.
• Instant download makes it an effortless birthday, anniversary, Christmas, or New Year gift.

${SHARED_DIGITAL_FOOTER}`,
    },
  },
  {
    id: 'couples-50',
    number: 3,
    group: 'A',
    name: 'Couples Date-Night 50 Movies Watchlist',
    shortName: 'Couples Date-Night 50',
    subtitle: 'A1 & 40" Formats · 50 Curated Slots · Midnight Plum & Rose Gold',
    price: '$11.99',
    deliveryType: 'Instant Download',
    defaultOrientation: 'landscape',
    defaultFormatLabel: 'A1 Landscape (841 × 594 mm)',
    templateFilename: 'couples_50_movies_3x4_A1.pdf',
    counterLabel: 'WATCHED TOGETHER',
    slotCount: 50,
    gridCols: 10,
    gridRows: 5,
    theme: {
      bg: '#1B1120',
      surface: '#26182D',
      border: '#E2A4A8',
      slotBg: '#211527',
      slotBorder: '#9F6B72',
      textPrimary: '#FAF4EE',
      textMuted: '#C7B2B8',
      accent: '#E2A4A8',
      starStroke: '#E2A4A8',
      starFill: '#E2A4A8',
    },
    etsy: {
      title: 'Couples 50 Date Night Movies Poster, Printable 5-Star Watchlist Tracker, Romantic Film Download',
      categoryPath: 'Art & Collectibles > Prints > Digital Prints',
      attributes: 'Style: Minimalist, Romantic, Modern Cinema | Colors: Midnight Plum / Rose Gold / Cream | Format: Digital Download (300 DPI PDF/JPG)',
      materials: ['Digital File', 'PDF', 'JPG', '300 DPI High Resolution', 'Printable Wall Art'],
      tags: [
        'date night ideas',
        'couples bucket list',
        'gift for boyfriend',
        'gift for girlfriend',
        'anniversary gift',
        'romantic movie art',
        'movie night tracker',
        'valentines day gift',
        'film lover couple',
        'newlywed wall art',
        'printable watchlist',
        'rate your movies',
        'relationship gift',
      ],
      description: `This Couples Date-Night 50 Movies Watchlist Poster is a printable A1 & 40" digital download with a dedicated names line, 50 iconic romantic and feel-good films in strict 3:4 portrait slots, and five empty stars beneath each movie to color together after every screening.

Why buyers love this design:
• Solves the weekly 'what should we watch tonight?' debate with 50 curated date-night favorites.
• Midnight plum and rose-gold styling looks refined in bedrooms, apartments, and cozy media nooks.
• Dedicated couple names line turns a simple checklist into a shared keepsake.
• Instant digital delivery — perfect for last-minute anniversaries, Valentine's Day, weddings, or Christmas.

${SHARED_DIGITAL_FOOTER}`,
    },
  },
  {
    id: 'horror-50',
    number: 4,
    group: 'A',
    name: 'Top 50 Horror Movies Watchlist',
    shortName: 'Top 50 Horror',
    subtitle: 'A1 & 40" Formats · 50 Horror Classics · Obsidian & Blood Crimson',
    price: '$11.99',
    deliveryType: 'Instant Download',
    defaultOrientation: 'landscape',
    defaultFormatLabel: 'A1 Landscape (841 × 594 mm)',
    templateFilename: 'top_50_horror_3x4_A1.pdf',
    counterLabel: 'SURVIVED',
    slotCount: 50,
    gridCols: 10,
    gridRows: 5,
    theme: {
      bg: '#0B090C',
      surface: '#161116',
      border: '#B91C1C',
      slotBg: '#120D11',
      slotBorder: '#7F1D1D',
      textPrimary: '#EFECE6',
      textMuted: '#A89F9F',
      accent: '#DC2626',
      starStroke: '#DC2626',
      starFill: '#DC2626',
    },
    etsy: {
      title: 'Top 50 Horror Movies Watchlist Poster, Printable 5-Star Scary Film Tracker, Digital Download',
      categoryPath: 'Art & Collectibles > Prints > Digital Prints',
      attributes: 'Style: Dark Gothic, Minimalist Cinema | Colors: Obsidian Charcoal / Crimson / Bone | Format: Digital Download (300 DPI PDF/JPG)',
      materials: ['Digital File', 'PDF', 'JPG', '300 DPI High Resolution', 'Printable Wall Art'],
      tags: [
        'horror movie gift',
        'scary movie chart',
        'spooky wall decor',
        'halloween gift idea',
        'horror fan present',
        'slasher film art',
        'movie bucket list',
        'dark cinema decor',
        'film checklist art',
        'printable movie log',
        'october watchlist',
        'rate your movies',
        'home theater decor',
      ],
      description: `This Top 50 Horror Movies Watchlist Poster is a printable digital download featuring 50 essential horror classics—from psychological dread to cult slashers—paired with 3:4 portrait poster slots, five hollow crimson rating stars beneath each film, and a 'SURVIVED: ____ / 50' counter.

Why buyers love this design:
• Curated across eras: classic hauntings, cosmic horror, modern elevated thrillers, and cult favorites.
• Obsidian-black and blood-crimson typography looks sharp in dark home theaters and Halloween displays.
• Clean 5-star hollow outline lets you track scares with red, silver, or gold metallic markers.
• Instant 300 DPI download for spooky season marathons, October challenges, or horror-lover birthdays.

${SHARED_DIGITAL_FOOTER}`,
    },
  },
  {
    id: 'scifi-50',
    number: 5,
    group: 'A',
    name: 'Top 50 Sci-Fi & Mind-Bending Movies',
    shortName: 'Top 50 Sci-Fi',
    subtitle: 'A1 & 40" Formats · 50 Sci-Fi Epics · Midnight Teal & Cyan',
    price: '$11.99',
    deliveryType: 'Instant Download',
    defaultOrientation: 'landscape',
    defaultFormatLabel: 'A1 Landscape (841 × 594 mm)',
    templateFilename: 'top_50_scifi_3x4_A1.pdf',
    counterLabel: 'EXPLORED',
    slotCount: 50,
    gridCols: 10,
    gridRows: 5,
    theme: {
      bg: '#08161E',
      surface: '#0E222E',
      border: '#22D3EE',
      slotBg: '#0B1C26',
      slotBorder: '#155E75',
      textPrimary: '#EAF6FA',
      textMuted: '#8DB3C2',
      accent: '#22D3EE',
      starStroke: '#22D3EE',
      starFill: '#22D3EE',
    },
    etsy: {
      title: 'Top 50 Sci-Fi Movies Watchlist Poster, Printable 5-Star Rating Tracker, Space Film Download',
      categoryPath: 'Art & Collectibles > Prints > Digital Prints',
      attributes: 'Style: Minimalist Futurist, Modern Sci-Fi | Colors: Midnight Teal / Cyan / Ice White | Format: Digital Download (300 DPI PDF/JPG)',
      materials: ['Digital File', 'PDF', 'JPG', '300 DPI High Resolution', 'Printable Wall Art'],
      tags: [
        'sci fi movie gift',
        'space cinema art',
        'nerd gift wall art',
        'movie bucket list',
        'mind bending films',
        'cyberpunk decor',
        'home theater decor',
        'printable movie log',
        'rate your movies',
        'film lover present',
        'office wall poster',
        'digital wall decor',
        'birthday gift him',
      ],
      description: `This Top 50 Sci-Fi Movies Watchlist Poster is a printable A1 & 40" digital download celebrating 50 iconic space epics, cyberpunk masterpieces, and mind-bending thrillers with strict 3:4 slots and five empty cyan outline stars underneath each film.

Why buyers love this design:
• Covers golden-age classics, visionary anime, dystopian noir, and modern time-travel favorites.
• Sleek midnight-teal and silver palette elevates gaming setups, home offices, and theater walls.
• Zero scratch-off dust — fill ratings cleanly with silver, cyan, or white gel pens.
• Instant digital delivery for birthdays, graduations, Christmas, or New Year movie challenges.

${SHARED_DIGITAL_FOOTER}`,
    },
  },
  {
    id: 'nostalgia-50',
    number: 6,
    group: 'A',
    name: 'Top 50 90s & 2000s Classic Movies',
    shortName: 'Top 50 90s & 2000s',
    subtitle: 'A1 & 40" Formats · 50 Throwback Films · Espresso & Amber Gold',
    price: '$11.99',
    deliveryType: 'Instant Download',
    defaultOrientation: 'landscape',
    defaultFormatLabel: 'A1 Landscape (841 × 594 mm)',
    templateFilename: 'top_50_90s_2000s_3x4_A1.pdf',
    counterLabel: 'REWATCHED',
    slotCount: 50,
    gridCols: 10,
    gridRows: 5,
    theme: {
      bg: '#1C1410',
      surface: '#281D17',
      border: '#E09F3E',
      slotBg: '#221813',
      slotBorder: '#9A6B29',
      textPrimary: '#F6ECD9',
      textMuted: '#C5B399',
      accent: '#E09F3E',
      starStroke: '#E09F3E',
      starFill: '#E09F3E',
    },
    etsy: {
      title: '90s and 2000s Movies Watchlist Poster, Printable 5-Star Retro Rating Chart, Digital Download',
      categoryPath: 'Art & Collectibles > Prints > Digital Prints',
      attributes: 'Style: Retro Nostalgia, Warm Cinema | Colors: Espresso / Amber Gold / Vintage Cream | Format: Digital Download (300 DPI PDF/JPG)',
      materials: ['Digital File', 'PDF', 'JPG', '300 DPI High Resolution', 'Printable Wall Art'],
      tags: [
        '90s movie poster',
        '2000s film gift',
        'nostalgia wall art',
        'millennial gift',
        'movie bucket list',
        'retro cinema print',
        'rewatch checklist',
        'printable movie log',
        'rate your movies',
        'dorm room decor',
        'throwback film art',
        'home theater decor',
        'birthday gift idea',
      ],
      description: `This 90s and 2000s Movies Watchlist Poster is a printable A1 & 40" digital download celebrating 50 nostalgic comfort classics, cult comedies, and defining dramas with five hollow gold outline stars underneath each film and a 'REWATCHED: ____ / 50' counter.

Why buyers love this design:
• Built for millennials, 90s kids, and throwback movie-night hosts who love rewatching favorites.
• Warm espresso and amber gold tones pair naturally with wood frames and retro living rooms.
• Clean hollow stars let you rate every nostalgic rewatch cleanly without scratching or tearing.
• Instant 300 DPI download ready for large A1 framing or 40"-shortest-edge gallery sizes.

${SHARED_DIGITAL_FOOTER}`,
    },
  },
  {
    id: 'top4-ticket',
    number: 7,
    group: 'B',
    name: 'Custom Top 4 Favorite Movies Cinema Ticket Print',
    shortName: 'Top 4 Cinema Ticket',
    subtitle: '40×53.3" & A1 Poster · 4 Perforated Stubs · Barcode & 5 Stars',
    price: '$13.99',
    deliveryType: 'Custom Digital (24-48h)',
    defaultOrientation: 'portrait',
    defaultFormatLabel: '3:4 Portrait Poster (40 × 53.3")',
    templateFilename: 'custom_top4_cinema_ticket_3x4.pdf',
    counterLabel: 'FAVORITES',
    slotCount: 4,
    gridCols: 1,
    gridRows: 4,
    theme: {
      bg: '#F4EFE4',
      surface: '#EAE2D2',
      border: '#2B2723',
      slotBg: '#FAF7F0',
      slotBorder: '#8D8374',
      textPrimary: '#1D1B18',
      textMuted: '#6A6358',
      accent: '#B43E2D',
      starStroke: '#B48228',
      starFill: '#B48228',
    },
    etsy: {
      title: 'Custom Top 4 Movies Ticket Print, Personalized Favorite Film Wall Art, Digital Download',
      categoryPath: 'Art & Collectibles > Prints > Digital Prints',
      attributes: 'Type: Digital Download (Custom Made-to-Order) | Orientation: Vertical / Horizontal / Square | Style: Vintage, Retro, Minimalist | Primary Color: Cream / Charcoal | Personalization: 4 movie titles + years + optional quote',
      materials: ['Digital File', 'JPG', 'PDF', '300 DPI High Resolution', 'Custom Printable Art'],
      tags: [
        'cinema ticket art',
        'gift for cinephile',
        'movie lover gift',
        'film buff present',
        'custom movie poster',
        'vintage ticket stub',
        'retro cinema print',
        'home theater decor',
        'movie room wall art',
        'couples movie gift',
        'anniversary gift',
        'four favorite films',
        'personalized print',
      ],
      description: `This Custom Top 4 Movies Ticket Print is a personalized digital download that transforms your four favorite films into a sleek vintage cinema ticket poster ready to print and frame. Each stub pairs a 3:4 poster frame with director, year, quote, perforated stub edge, barcode, and 5-star rating.

Why buyers love this custom ticket print:
• 100% personalized to your exact 4 films, release years, and optional name, date, or favorite quote.
• Fast 24–48 hour digital delivery straight to your Etsy inbox and account downloads.
• Clean vintage cinema ticket typography designed to stay razor sharp even at 40×60" or A1.

📥 HOW TO PERSONALIZE & ORDER
1- Select your preferred aspect ratio and orientation.
2- Enter your 4 favorite movie titles + release years + optional name/quote.
3- Receive your 300 DPI JPG & PDF files within 24–48 hours.

${SHARED_DIGITAL_FOOTER}`,
    },
  },
  {
    id: 'top4-receipt',
    number: 8,
    group: 'B',
    name: 'Custom Top 4 Minimalist Receipt Print',
    shortName: 'Top 4 Cinema Receipt',
    subtitle: '40×53.3" & A1 Poster · Brutalist Thermal Receipt · Runtime Total',
    price: '$13.99',
    deliveryType: 'Custom Digital (24-48h)',
    defaultOrientation: 'portrait',
    defaultFormatLabel: '3:4 Portrait Poster (40 × 53.3")',
    templateFilename: 'custom_top4_receipt_3x4.pdf',
    counterLabel: 'TOTAL ITEMS',
    slotCount: 4,
    gridCols: 1,
    gridRows: 4,
    theme: {
      bg: '#F8F7F4',
      surface: '#EFECE6',
      border: '#18181B',
      slotBg: '#FFFFFF',
      slotBorder: '#A1A1AA',
      textPrimary: '#111113',
      textMuted: '#52525B',
      accent: '#18181B',
      starStroke: '#18181B',
      starFill: '#18181B',
    },
    etsy: {
      title: 'Custom Top 4 Movies Receipt Print, Personalized Film Lover Wall Art, Digital Download',
      categoryPath: 'Art & Collectibles > Prints > Digital Prints',
      attributes: 'Style: Minimalist, Typography, Brutalist Editorial | Colors: Thermal White / Soft Stone / Matte Black | Format: Digital Download (300 DPI PDF/JPG)',
      materials: ['Digital File', 'PDF', 'JPG', '300 DPI High Resolution', 'Printable Wall Art'],
      tags: [
        'movie receipt art',
        'gift for cinephile',
        'custom movie poster',
        'four favorite films',
        'film buff present',
        'minimalist wall art',
        'personalized print',
        'cinema wall decor',
        'black white poster',
        'couples movie gift',
        'anniversary gift',
        'dorm room poster',
        'birthday film gift',
      ],
      description: `This Custom Top 4 Movies Receipt Print is a personalized digital download styled like a crisp minimalist cinema receipt featuring your four favorite films in 3:4 frames, directors, runtimes, personal notes, barcode graphic, and five-star ratings.

Why buyers love this design:
• Modern thermal-receipt aesthetic stands out cleanly in minimalist apartments, dorms, and offices.
• Fully customized with your exact 4 movie titles, years, directors, notes, and total runtime.
• Fast 24–48 hour digital turnaround delivered straight to your Etsy inbox.

${SHARED_DIGITAL_FOOTER}`,
    },
  },
  {
    id: 'top4-pantone',
    number: 9,
    group: 'B',
    name: 'Custom Top 4 Pantone-Style Color Grid',
    shortName: 'Top 4 Swatch Grid',
    subtitle: '40×53.3" & A1 Poster · Museum Swatch Grid · HEX Palettes',
    price: '$14.99',
    deliveryType: 'Custom Digital (24-48h)',
    defaultOrientation: 'portrait',
    defaultFormatLabel: '3:4 Portrait Poster (40 × 53.3")',
    templateFilename: 'custom_top4_pantone_3x4.pdf',
    counterLabel: 'SWATCHES',
    slotCount: 4,
    gridCols: 2,
    gridRows: 2,
    theme: {
      bg: '#FFFFFF',
      surface: '#F4F4F2',
      border: '#18181B',
      slotBg: '#F9F9F8',
      slotBorder: '#D4D4D8',
      textPrimary: '#141416',
      textMuted: '#63636A',
      accent: '#B45309',
      starStroke: '#141416',
      starFill: '#B45309',
    },
    etsy: {
      title: 'Custom Top 4 Films Color Swatch Poster, Personalized Minimalist Movie Art, Digital Download',
      categoryPath: 'Art & Collectibles > Prints > Digital Prints',
      attributes: 'Style: Modern Gallery, Swatch Grid, Minimalist | Colors: Crisp White / Warm Gray / Matte Black | Format: Digital Download (300 DPI PDF/JPG)',
      materials: ['Digital File', 'PDF', 'JPG', '300 DPI High Resolution', 'Printable Wall Art'],
      tags: [
        'color swatch poster',
        'custom movie print',
        'gift for cinephile',
        'four favorite films',
        'modern cinema art',
        'gallery wall print',
        'personalized poster',
        'film buff present',
        'aesthetic wall art',
        'couples movie gift',
        'anniversary gift',
        'living room print',
        'birthday gift idea',
      ],
      description: `This Custom Top 4 Films Color Swatch Poster is a personalized digital download arranging your four favorite movies inside a clean museum swatch grid complete with 3:4 frames, titles, directors, years, signature HEX color codes, and five-star ratings.

Why buyers love this design:
• Museum-grade gallery look blends seamlessly into modern living rooms and design studios.
• Highlights the iconic color palette behind each of your four favorite films with custom HEX codes.
• Delivered in crisp 300 DPI within 24–48 hours—zero shipping delay or framing restrictions.

${SHARED_DIGITAL_FOOTER}`,
    },
  },
  {
    id: 'top10-filmstrip',
    number: 10,
    group: 'B',
    name: 'Custom Top 10 Film Strip Poster',
    shortName: 'Top 10 35mm Film Strip',
    subtitle: 'A1 & 40" Formats · 35mm Sprocket Strips · 10 3:4 Frames',
    price: '$15.99',
    deliveryType: 'Custom Digital (24-48h)',
    defaultOrientation: 'landscape',
    defaultFormatLabel: 'A1 Landscape (841 × 594 mm)',
    templateFilename: 'custom_top10_filmstrip_3x4_A1.pdf',
    counterLabel: 'ARCHIVE REEL',
    slotCount: 10,
    gridCols: 5,
    gridRows: 2,
    theme: {
      bg: '#0E0E10',
      surface: '#19191D',
      border: '#D4AF37',
      slotBg: '#121215',
      slotBorder: '#8D732A',
      textPrimary: '#F5F1E8',
      textMuted: '#A19D94',
      accent: '#D4AF37',
      starStroke: '#D4AF37',
      starFill: '#D4AF37',
    },
    etsy: {
      title: 'Custom Top 10 Movies Film Strip Poster, Personalized 35mm Cinema Art, Digital Download',
      categoryPath: 'Art & Collectibles > Prints > Digital Prints',
      attributes: 'Style: 35mm Archive, Vintage Cinema, Dark Minimalist | Colors: Obsidian Black / Antique Gold / Cream | Format: Digital Download (300 DPI PDF/JPG)',
      materials: ['Digital File', 'PDF', 'JPG', '300 DPI High Resolution', 'Printable Wall Art'],
      tags: [
        '35mm film strip art',
        'top 10 movies gift',
        'custom movie poster',
        'gift for cinephile',
        'home theater decor',
        'personalized print',
        'cinema archive art',
        'film buff present',
        'anniversary gift',
        'movie room wall art',
        'couples film gift',
        'dark aesthetic art',
        'birthday gift idea',
      ],
      description: `This Custom Top 10 Movies Film Strip Poster is a personalized A1 & 40" digital download displaying your ten all-time favorite films inside authentic 35mm sprocket-hole film strips with strict 3:4 portrait slots, crisp antique gold borders, and five-star ratings.

Why buyers love this design:
• Fits 10 full portrait 3:4 movie frames comfortably—ideal when picking only 4 favorites feels impossible.
• Authentic 35mm archive design adds instant focal-point drama above sofas or home theater screens.
• Made-to-order with your exact 10 movies and delivered as 300 DPI print files within 24–48 hours.

${SHARED_DIGITAL_FOOTER}`,
    },
  },
  {
    id: 'review-log-a4',
    number: 11,
    group: 'C',
    name: 'Printable Movie Review Log Sheet (A1 Companion)',
    shortName: 'Movie Review Log A1',
    subtitle: 'A1 & 40" Formats · 12 Screening Rows · Notes & 5 Gold Stars',
    price: '$4.99',
    bundlePrice: '$16.99 Bundle',
    deliveryType: 'Instant Download',
    defaultOrientation: 'portrait',
    defaultFormatLabel: 'A1 Portrait (594 × 841 mm)',
    templateFilename: 'movie_review_log_sheet_A1.pdf',
    counterLabel: 'LOGGED FILMS',
    slotCount: 12,
    gridCols: 1,
    gridRows: 12,
    theme: {
      bg: '#FAF7F0',
      surface: '#F1ECE0',
      border: '#B88A38',
      slotBg: '#FFFFFF',
      slotBorder: '#D4CBB8',
      textPrimary: '#1D1D1F',
      textMuted: '#6A645B',
      accent: '#B88A38',
      starStroke: '#B88A38',
      starFill: '#B88A38',
    },
    etsy: {
      title: 'Printable Movie Review Log Sheet, A1 Film Tracker Wall Chart, 5-Star Digital Download',
      categoryPath: 'Art & Collectibles > Prints > Digital Prints',
      attributes: 'Style: Minimalist Editorial, Functional Printable | Colors: Warm Cream / Antique Gold / Charcoal | Format: Digital Download (300 DPI PDF/JPG)',
      materials: ['Digital File', 'PDF', 'JPG', '300 DPI High Resolution', 'Printable Wall Art'],
      tags: [
        'movie journal page',
        'film review tracker',
        'printable watchlist',
        'cinema diary pdf',
        '5 star rating log',
        'movie buff planner',
        'gift for cinephile',
        'lettering log sheet',
        'a1 printable pdf',
        'movie club sheet',
        'film study notes',
        'date night journal',
        'new year tracker',
      ],
      description: `This Printable Movie Review Log Sheet is an instant A1 & 40" digital download featuring 12 clean entry rows with space for film title, year, director, watch date, favorite-scene notes, and five hollow gold outline stars to color after every screening.

Why buyers love this design:
• Large-format A1 wall log for a personal cinema club, screening room, or couple's film diary.
• Designed in clean cream and antique gold typography that writes smoothly with ballpoint or gel pens.
• Pairs perfectly as a companion sheet with our Top 100 and Top 50 5-star watchlist posters.

${SHARED_DIGITAL_FOOTER}`,
    },
  },
  {
    id: 'movie-night-tickets-a4',
    number: 12,
    group: 'C',
    name: 'Printable Movie Night Ticket Set (4 Cut-Out Tickets · A1)',
    shortName: 'Movie Night Passes A1',
    subtitle: 'A1 & 40" Formats · 4 Dashed Cut-Out VIP Passes · Admit Two',
    price: '$5.99',
    deliveryType: 'Instant Download',
    defaultOrientation: 'portrait',
    defaultFormatLabel: 'A1 Portrait (594 × 841 mm)',
    templateFilename: 'printable_movie_night_tickets_A1.pdf',
    counterLabel: 'PASSES RATED',
    slotCount: 4,
    gridCols: 1,
    gridRows: 4,
    theme: {
      bg: '#F8F4EA',
      surface: '#EFE7D6',
      border: '#991B1B',
      slotBg: '#FBF8F1',
      slotBorder: '#B88A38',
      textPrimary: '#1D1A17',
      textMuted: '#6A5E53',
      accent: '#991B1B',
      starStroke: '#B88A38',
      starFill: '#B88A38',
    },
    etsy: {
      title: 'Printable Movie Night Ticket Set, 4 Vintage Date Pass Cards, Gift Digital Download',
      categoryPath: 'Paper & Party Supplies > Paper > Invitations & Announcements',
      attributes: 'Style: Vintage Cinema Pass, Classic Retro | Colors: Cream / Crimson / Antique Gold | Format: Digital Download (300 DPI PDF/JPG)',
      materials: ['Digital File', 'PDF', 'JPG', '300 DPI High Resolution', 'Printable Wall Art'],
      tags: [
        'movie night ticket',
        'date night voucher',
        'printable coupon',
        'couples gift idea',
        'surprise gift card',
        'stocking stuffer',
        'cinema pass pdf',
        'anniversary ticket',
        'valentines coupon',
        'diy gift printable',
        'admit two ticket',
        'family movie night',
        'instant download',
      ],
      description: `This Printable Movie Night Ticket Set is an instant A1 & 40" digital download containing four large vintage cut-out VIP passes—Friday Date Night, Double Feature, Cozy Marathon, and Surprise Screening—with fill-in lines for film, date, snacks, notes, and five-star ratings.

Why buyers love this design:
• Turns a simple movie night at home into a tangible, thoughtful keepsake voucher.
• Includes dashed cut lines, barcode details, 'ADMIT TWO' vintage header, and five-star stub rating.
• Print on 220–300 gsm cardstock at a print shop for crisp jumbo keepsake passes.

${SHARED_DIGITAL_FOOTER}`,
    },
  },
];

export const PRINT_RATIOS: {
  key: PrintRatioKey;
  label: string;
  mmPortrait: [number, number];
  inchesLabel: string;
  sizesNote: string;
}[] = [
  {
    key: 'A1',
    label: 'A1 (594 × 841 mm)',
    mmPortrait: [594, 841],
    inchesLabel: '23.4 × 33.1"',
    sizesNote: 'Sole ISO A-size · 594 × 841 mm (7016 × 9933 px @ 300 DPI)',
  },
  {
    key: '2:3',
    label: '2:3 Ratio (40 × 60" · Printify 12×18 / 24×36)',
    mmPortrait: [1016, 1524],
    inchesLabel: '40 × 60"',
    sizesNote: 'Shortest edge 40" · 1016 × 1524 mm · Printify 8×12, 12×18, 16×24, 20×30, 24×36"',
  },
  {
    key: '3:4',
    label: '3:4 Ratio (40 × 53.3" · Printify 12×16 / 18×24)',
    mmPortrait: [1016, 1354.7],
    inchesLabel: '40 × 53.3"',
    sizesNote: 'Shortest edge 40" · 1016 × 1355 mm · Printify 6×8, 9×12, 12×16, 18×24"',
  },
  {
    key: '4:5',
    label: '4:5 Ratio (40 × 50" · Printify 8×10 / 16×20)',
    mmPortrait: [1016, 1270],
    inchesLabel: '40 × 50"',
    sizesNote: 'Shortest edge 40" · 1016 × 1270 mm · Printify 8×10, 16×20"',
  },
  {
    key: '5:7',
    label: '5:7 Ratio (40 × 56" · Printify 5×7 / 10×14)',
    mmPortrait: [1016, 1422.4],
    inchesLabel: '40 × 56"',
    sizesNote: 'Shortest edge 40" · 1016 × 1422 mm · Printify 5×7, 10×14, 20×28"',
  },
  {
    key: '11:14',
    label: '11:14 Ratio (40 × 50.9" · Printify 11×14)',
    mmPortrait: [1016, 1293.1],
    inchesLabel: '40 × 50.9"',
    sizesNote: 'Shortest edge 40" · 1016 × 1293 mm · Printify non-standard 11×14"',
  },
  {
    key: '9:11',
    label: '9:11 Ratio (40 × 48.9" · Printify 9×11)',
    mmPortrait: [1016, 1241.8],
    inchesLabel: '40 × 48.9"',
    sizesNote: 'Shortest edge 40" · 1016 × 1242 mm · Printify non-standard 9×11"',
  },
  {
    key: '10:13',
    label: '10:13 Ratio (40 × 52" · Printify 10×13)',
    mmPortrait: [1016, 1320.8],
    inchesLabel: '40 × 52"',
    sizesNote: 'Shortest edge 40" · 1016 × 1321 mm · Printify non-standard 10×13"',
  },
  {
    key: '7:9',
    label: '7:9 Ratio (40 × 51.4" · Printify 14×18)',
    mmPortrait: [1016, 1306.3],
    inchesLabel: '40 × 51.4"',
    sizesNote: 'Shortest edge 40" · 1016 × 1306 mm · Printify non-standard 14×18 / 7×9"',
  },
  {
    key: '5:6',
    label: '5:6 Ratio (40 × 48" · Printify 10×12 / 20×24)',
    mmPortrait: [1016, 1219.2],
    inchesLabel: '40 × 48"',
    sizesNote: 'Shortest edge 40" · 1016 × 1219 mm · Printify 10×12 / 20×24"',
  },
  {
    key: '1:1',
    label: '1:1 Square (40 × 40" · Printify 10×10 / 24×24)',
    mmPortrait: [1016, 1016],
    inchesLabel: '40 × 40"',
    sizesNote: 'Square · Shortest edge 40" · 1016 × 1016 mm · Printify 8×8, 10×10, 12×12, 16×16, 24×24"',
  },
];

export function resolvePageSpec(
  ratioKey: PrintRatioKey,
  orientation: OrientationMode
): {
  widthMm: number;
  heightMm: number;
  aspectCss: string;
  displayLabel: string;
} {
  const spec = PRINT_RATIOS.find((r) => r.key === ratioKey) || PRINT_RATIOS[0];
  const [shortMm, longMm] = spec.mmPortrait;

  if (orientation === 'square') {
    const sideMm = ratioKey === 'A1' ? shortMm : 1016;
    const inchNote = ratioKey === 'A1' ? '23.4 × 23.4"' : '40 × 40"';
    return {
      widthMm: sideMm,
      heightMm: sideMm,
      aspectCss: '1 / 1',
      displayLabel:
        ratioKey === 'A1'
          ? `A1 Square (${Math.round(sideMm)} × ${Math.round(sideMm)} mm)`
          : `1:1 Square (${inchNote})`,
    };
  }

  if (orientation === 'landscape') {
    const labelSuffix =
      ratioKey === 'A1'
        ? 'A1 Landscape (841 × 594 mm)'
        : `${ratioKey} Landscape (${spec.inchesLabel.split('×').reverse().join('×').trim()})`;
    return {
      widthMm: longMm,
      heightMm: shortMm,
      aspectCss: `${longMm} / ${shortMm}`,
      displayLabel: labelSuffix,
    };
  }

  return {
    widthMm: shortMm,
    heightMm: longMm,
    aspectCss: `${shortMm} / ${longMm}`,
    displayLabel:
      ratioKey === 'A1'
        ? 'A1 Portrait (594 × 841 mm)'
        : `${ratioKey} Portrait (${spec.inchesLabel})`,
  };
}

export function resolveAdaptiveGrid(
  templateId: TemplateId,
  slotCount: number,
  orientation: OrientationMode
): { cols: number; rows: number } {
  if (slotCount === 100) {
    if (orientation === 'landscape') return { cols: 20, rows: 5 };
    return { cols: 10, rows: 10 };
  }
  if (slotCount === 50) {
    if (orientation === 'portrait') return { cols: 5, rows: 10 };
    return { cols: 10, rows: 5 };
  }
  if (slotCount === 20) {
    if (orientation === 'portrait') return { cols: 4, rows: 5 };
    return { cols: 5, rows: 4 };
  }
  if (templateId === 'top10-filmstrip' || slotCount === 10) {
    if (orientation === 'portrait') return { cols: 2, rows: 5 };
    return { cols: 5, rows: 2 };
  }
  if (templateId === 'top4-pantone') {
    if (orientation === 'landscape') return { cols: 4, rows: 1 };
    return { cols: 2, rows: 2 };
  }
  if (templateId === 'top4-ticket' || templateId === 'top4-receipt' || templateId === 'movie-night-tickets-a4') {
    if (orientation === 'portrait') return { cols: 1, rows: 4 };
    return { cols: 2, rows: 2 };
  }
  if (templateId === 'review-log-a4') {
    if (orientation === 'portrait') return { cols: 1, rows: 12 };
    return { cols: 2, rows: 6 };
  }
  return { cols: 1, rows: slotCount };
}

export function getDefaultTemplateTitle(
  template: ProductTemplate,
  overrideCount?: number
): string {
  const effectiveCount = overrideCount ?? template.slotCount;
  switch (template.id) {
    case 'top4-ticket':
      return 'All-Time Favorites';
    case 'top4-receipt':
      return 'Cinema Archive Receipt';
    case 'top4-pantone':
      return 'All-Time Favorites';
    case 'top10-filmstrip':
      return effectiveCount === 10 ? 'Top 10 Favorites' : `Top ${effectiveCount} Favorites`;
    case 'review-log-a4':
      return 'Movie Review & Rating Log';
    case 'movie-night-tickets-a4':
      return 'VIP Movie Night Passes';
    case 'couples-50':
      return `Couples Date-Night ${effectiveCount} Watchlist`;
    case 'horror-50':
      return `Top ${effectiveCount} Horror Classics`;
    case 'scifi-50':
      return `Top ${effectiveCount} Sci-Fi Watchlist`;
    case 'nostalgia-50':
      return `Top ${effectiveCount} 90s & 2000s Movies`;
    default:
      return `Top ${effectiveCount} Movies Watchlist`;
  }
}

export const ALL_DEFAULT_TEMPLATE_TITLES = new Set<string>([
  ...PRODUCT_TEMPLATES.map((t) => getDefaultTemplateTitle(t)),
  ...PRODUCT_TEMPLATES.flatMap((t) =>
    [10, 20, 50, 100].map((c) => getDefaultTemplateTitle(t, c))
  ),
]);


