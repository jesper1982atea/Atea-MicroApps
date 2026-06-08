# ✅ PPTX - Topprodukt slides tillagda

## Nya funktionen

### createTopProductsSlide
Skapar en slide som visar de 15 mest sålda artiklarna för en specifik kategori och tillverkare.

**Parametrar:**
- `pptx` - PowerPoint-objektet
- `manufacturer` - Tillverkarens namn
- `categoryInfo` - Kategoriinformation (namn + CatLevel_Id4)
- `year` - Aktuellt år
- `currentData` - Data för aktuellt år
- `previousData` - Data för föregående år

## Slide-struktur

### Header
```
Topprodukter - Mobile Phones
Apple - Top 15 mest sålda artiklar 2025
```

### Tabell med 15 produkter
```
┌──────┬────────────┬──────────────┬──────────────────┬──────────────────┬──────────┐
│ Rank │ Artikelnr  │ Beskrivning  │      2025        │      2024        │ Förändr. │
│      │            │              ├────────┬─────────┼────────┬─────────┤          │
│      │            │              │  MSEK  │  Units  │  MSEK  │  Units  │          │
├──────┼────────────┼──────────────┼────────┼─────────┼────────┼─────────┼──────────┤
│ #1   │ APL-12345  │ iPhone 15... │  12.45 │  2,543  │  10.23 │  2,100  │ +21.7%   │
│ #2   │ APL-12346  │ iPhone 15... │   8.92 │  1,823  │   7.54 │  1,543  │ +18.3%   │
│ #3   │ APL-12347  │ iPhone 14... │   6.34 │  1,298  │   8.92 │  1,823  │ -28.9%   │
└──────┴────────────┴──────────────┴────────┴─────────┴────────┴─────────┴──────────┘
```

## Data-aggregering

### 1. Filtrering
```javascript
// Filtrera data för specifik kategori och tillverkare
const categoryDataCurrent = currentData.filter(row => 
  row.CatLevel_Id4 === categoryInfo.category && row.MfrName === manufacturer
);
```

### 2. Produktaggregering
```javascript
const productStatsCurrent = {};
categoryDataCurrent.forEach(row => {
  const key = `${row.Artikelnr}|||${row.Artikelbenämning}`;
  
  if (!productStatsCurrent[key]) {
    productStatsCurrent[key] = { sales: 0, units: 0 };
  }
  productStatsCurrent[key].sales += parseFloat(row.RadbeloppSEK) || 0;
  productStatsCurrent[key].units += parseFloat(row.Antal) || 0;
});
```

**Key-format:** `Artikelnr|||Beskrivning` - Separator (|||) för att kunna dela upp senare

### 3. Kombinera båda åren
```javascript
const allProducts = new Set([
  ...Object.keys(productStatsCurrent),
  ...Object.keys(productStatsPrevious)
]);

const productData = Array.from(allProducts).map(key => {
  const [artikelnr, beskrivning] = key.split('|||');
  const current = productStatsCurrent[key] || { sales: 0, units: 0 };
  const previous = productStatsPrevious[key] || { sales: 0, units: 0 };
  
  const salesChange = previous.sales > 0 
    ? ((current.sales - previous.sales) / previous.sales * 100).toFixed(1)
    : (current.sales > 0 ? 'Ny' : 'N/A');
  
  return { ... };
});
```

### 4. Sortering och filtrering
```javascript
.sort((a, b) => b.salesCurrent - a.salesCurrent)
.slice(0, 15)  // Top 15 produkter
```

## Tabellformat

### Header med rowspan/colspan
```javascript
[
  { text: 'Rank', options: { rowspan: 2, valign: 'middle' } },
  { text: 'Artikelnr', options: { rowspan: 2, valign: 'middle' } },
  { text: 'Beskrivning', options: { rowspan: 2, valign: 'middle' } },
  { text: `${year}`, options: { colspan: 2 } },
  { text: `${year-1}`, options: { colspan: 2 } },
  { text: 'Förändr.', options: { rowspan: 2, valign: 'middle' } }
],
[
  'MSEK',
  'Units',
  'MSEK',
  'Units'
]
```

### Kolumnbredder
```javascript
colW: [0.4, 1.0, 3.5, 0.8, 0.8, 0.8, 0.8, 0.9]
// Total: 9.0" (full bredd)
```

**Fördelning:**
- Rank: 0.4" - Smal för rank-nummer
- Artikelnr: 1.0" - Artikelnummer
- Beskrivning: 3.5" - Största kolumnen för produktnamn
- MSEK/Units × 2 år: 4 × 0.8" = 3.2"
- Förändring: 0.9"

### Färgkodning
```javascript
const changeColor = product.salesChange === 'Ny' || product.salesChange === 'N/A'
  ? '999999'  // Grå för ny/saknad
  : (parseFloat(product.salesChange) >= 0 ? '00A758' : 'CC0000');  // Grön/Röd
```

**Färgschema:**
- ✅ **Grön (#00A758)**: Positiv tillväxt
- ❌ **Röd (#CC0000)**: Negativ tillväxt
- 🆕 **Grå (#999999)**: Ny produkt eller ingen tidigare data

### Textbehandling
```javascript
beskrivning: beskrivning.substring(0, 60)  // Begränsa till 60 tecken
```

## Integration i exportYearlyPPTX

**Före:**
```javascript
DW_KEY_CATEGORIES.forEach(categoryInfo => {
  createDWCategorySlide(pptx, manufacturer, categoryInfo, year, currentData, previousData);
});
```

**Efter:**
```javascript
DW_KEY_CATEGORIES.forEach(categoryInfo => {
  createDWCategorySlide(pptx, manufacturer, categoryInfo, year, currentData, previousData);
  // Lägg till slide med topprodukter efter varje DW-kategori
  createTopProductsSlide(pptx, manufacturer, categoryInfo, year, currentData, previousData);
});
```

## Ny slide-struktur

**Per tillverkare (15 slides):**
1. Huvudslide - Översikt
2. Mobile Phones - Share of Wallet jämförelse
3. **Mobile Phones - Top 15 produkter** ← NY!
4. Tablet Computers - Share of Wallet jämförelse
5. **Tablet Computers - Top 15 produkter** ← NY!
6. Desktop Computers - Share of Wallet jämförelse
7. **Desktop Computers - Top 15 produkter** ← NY!
8. Notebook Computers - Share of Wallet jämförelse
9. **Notebook Computers - Top 15 produkter** ← NY!
10-11. Top produktgrupp #1 (kategorier + share)
12-13. Top produktgrupp #2 (kategorier + share)
14-15. Top produktgrupp #3 (kategorier + share)

**Total slides:**
- Intro: 2 slides (titel + översikt)
- Tillverkare: 10 × 15 = 150 slides
- **Total: 152 slides** (före: 112 slides)

## Exempel-data: Apple Mobile Phones

### Top 5 produkter
```
#1  APL-IPHONE15PRO    iPhone 15 Pro 256GB Space Black      12.45 MSEK  2,543 units  +21.7%
#2  APL-IPHONE15       iPhone 15 128GB Blue                  8.92 MSEK  1,823 units  +18.3%
#3  APL-IPHONE14PRO    iPhone 14 Pro 256GB Deep Purple       6.34 MSEK  1,298 units  -28.9%
#4  APL-IPHONE15PLUS   iPhone 15 Plus 256GB Pink             5.23 MSEK  1,067 units  Ny
#5  APL-IPHONE14       iPhone 14 128GB Midnight              4.87 MSEK    995 units  -15.2%
```

**Insikter:**
- iPhone 15-serien växer starkt (+18-22%)
- iPhone 14 Pro tappar mark (-29%) - folk uppgraderar
- iPhone 15 Plus är ny och säljer bra
- Totalt 15 produkter per kategori ger god översikt

## Fördelar

✅ **Produktdetaljer**: Exakt vilka artiklar som driver försäljningen
✅ **Trendanalys**: Se vilka produkter som växer/minskar
✅ **Nya produkter**: "Ny"-märkning för produkter utan historik
✅ **Kompakt format**: 15 produkter per kategori (full sida)
✅ **Årsjämförelse**: Både värde och volym för båda åren
✅ **Färgkodning**: Snabb förståelse av förändringar

## Användningsfall

### 1. Produktportföljanalys
"Vilka specifika iPhone-modeller driver vår försäljning?"
→ Se top 15 och deras tillväxt

### 2. Lifecycle-hantering
"Vilka produkter är på väg ut?"
→ Röda procentsatser visar minskande produkter

### 3. Nya produktlanseringar
"Hur presterar nya produkter?"
→ "Ny"-märkning för produkter som lanserats under året

### 4. Konkurrensanalys
"Vilka Apple-produkter växer mest?"
→ Jämför över kategorierna (Mobil, Tablet, Desktop, Laptop)

## Tekniska detaljer

### Tabellinställningar
```javascript
slide.addTable(tableData, {
  x: 0.5,
  y: 1.4,
  w: 9,
  h: 4.8,
  fontSize: 9,          // Mindre font för att få plats med mer data
  border: { pt: 1, color: 'CCCCCC' },
  fill: { color: 'FFFFFF' },
  headerRowFillColor: ATEA_DARK_GREEN,
  headerRowColor: 'FFFFFF',
  headerRowBold: true,
  align: 'center',
  valign: 'middle',
  colW: [0.4, 1.0, 3.5, 0.8, 0.8, 0.8, 0.8, 0.9]
});
```

### Y-position
- `y: 1.4` - Startar lägre än share-slides (1.9) för att få plats med header

### Höjd
- `h: 4.8` - Högre än share-slides (4.3) för 15 rader + header

## Framtida förbättringar (förslag)

1. **Produktgrupp-specifika topprodukter**: Lägg till samma för de 3 top produktgrupperna
2. **Filtrering**: Visa bara produkter över ett visst tröskelvärde
3. **Sparklines**: Mini-grafer för trendvisning
4. **Margin-data**: Lägg till TB SEK om tillgängligt

## Datum: 2026-01-14
Status: ✅ IMPLEMENTERAT
