# ✅ PPTX - Jämförelsetabell 2025 vs 2024

## Ändringar

### 1. Cirkeldiagram borttaget
**Orsak:** Diagrammet visade inte alla tillverkare tydligt

**Åtgärd:**
- Tog bort alla cirkeldiagram från båda slide-typerna
- Tabeller använder nu full bredd (9" istället för 4.5")
- Större och tydligare presentation av data

### 2. Digital Workplace slides - Årsjämförelse

**Före:**
```
┌──────┬────────────┬────────────┬────────┬────────┐
│ Rank │ Tillverkare│ Omsättning │ Units  │ Andel  │
├──────┼────────────┼────────────┼────────┼────────┤
│ #1   │ Apple      │ 277.2 M    │ 68 543 │ 45.2%  │
└──────┴────────────┴────────────┴────────┴────────┘
```

**Efter:**
```
┌──────┬────────────┬────────────────────┬────────────────────┬────────────┐
│ Rank │ Tillverkare│ Omsättning 2025    │ Omsättning 2024    │ Förändring │
│      │            ├──────────┬─────────┼──────────┬─────────┤            │
│      │            │ MSEK     │ Units   │ MSEK     │ Units   │            │
├──────┼────────────┼──────────┼─────────┼──────────┼─────────┼────────────┤
│ #1   │ Apple      │ 277.2    │ 68 543  │ 245.8    │ 62 100  │ +12.8%     │
│ #2   │ Samsung    │ 189.7    │ 42 198  │ 198.3    │ 45 200  │ -4.3%      │
└──────┴────────────┴──────────┴─────────┴──────────┴─────────┴────────────┘
```

### 3. Struktur med rowspan/colspan

**Header-rad med sammanslagna celler:**
```javascript
[
  { text: 'Rank', options: { rowspan: 2, valign: 'middle' } },
  { text: 'Tillverkare', options: { rowspan: 2, valign: 'middle' } },
  { text: `Omsättning ${year}`, options: { colspan: 2 } },
  { text: `Omsättning ${year-1}`, options: { colspan: 2 } },
  { text: 'Förändring', options: { rowspan: 2, valign: 'middle' } }
],
[
  'MSEK',
  'Units',
  'MSEK',
  'Units',
]
```

**Resultat:**
- Två header-rader med sammanslagna celler
- Tydlig separation mellan åren
- Förändring i procent sist

### 4. Färgkodning för förändring

```javascript
const salesChange = item.salesPrevious > 0 
  ? ((item.salesCurrent - item.salesPrevious) / item.salesPrevious * 100).toFixed(1)
  : 'N/A';
  
const changeColor = salesChange === 'N/A' 
  ? '999999'  // Grå för N/A
  : (parseFloat(salesChange) >= 0 ? '00A758' : 'CC0000');  // Grön/Röd
```

**Färgschema:**
- ✅ **Grön (#00A758)**: Positiv tillväxt
- ❌ **Röd (#CC0000)**: Negativ tillväxt
- ⚪ **Grå (#999999)**: Ingen data föregående år (N/A)

### 5. Header med summering

**Tillverkarens position:**
```javascript
`${manufacturer}: #${mfrRank} (${currentSharePct}% ${year}, ${previousSharePct}% ${year-1}) ${changeStr}`
```

**Exempel:**
```
Apple: #1 (45.2% 2025, 42.8% 2024) +2.4%
```

**Totaler (två rader):**
```
Total 2025: 618.4 MSEK | 125 432 units
Total 2024: 584.2 MSEK | 118 903 units
```

## Påverkade funktioner

### createDWCategorySlide
- **Före:** Tog emot `(pptx, manufacturer, categoryInfo, year, currentData)`
- **Efter:** Tar emot `(pptx, manufacturer, categoryInfo, year, currentData, previousData)`

**Nya beräkningar:**
```javascript
// Aktuellt år
const mfrStatsCurrent = {};
let totalSalesCurrent = 0;
let totalUnitsCurrent = 0;

// Föregående år
const mfrStatsPrevious = {};
let totalSalesPrevious = 0;
let totalUnitsPrevious = 0;

// Kombinera
const allManufacturers = new Set([
  ...Object.keys(mfrStatsCurrent),
  ...Object.keys(mfrStatsPrevious)
]);
```

### createProductGroupShareSlide
- **Före:** Tabell 4.5" bred + cirkeldiagram 4.3" bred
- **Efter:** Tabell 9" bred (full bredd)
- Cirkeldiagram borttaget

## Visuell jämförelse

### Mobile Phones exempel

**Header:**
```
Digital Workplace - Mobile phones
Apple vs Konkurrenter - Jämförelse 2024 vs 2025

Apple: #1 (45.2% 2025, 42.8% 2024) +2.4%

Total 2025: 618.4 MSEK | 125 432 units
Total 2024: 584.2 MSEK | 118 903 units
```

**Tabell (full-bredd):**
```
┌──────┬────────────┬───────────────────────────────────────────────────────┬────────────┐
│      │            │          Omsättning 2025    │    Omsättning 2024      │            │
│ Rank │ Tillverkare│     MSEK    │    Units      │    MSEK    │   Units    │ Förändring │
├──────┼────────────┼─────────────┼───────────────┼────────────┼────────────┼────────────┤
│ #1   │ Apple      │ 277.2       │ 68 543        │ 245.8      │ 62 100     │ +12.8%     │
│ #2   │ Samsung    │ 189.7       │ 42 198        │ 198.3      │ 45 200     │ -4.3%      │
│ #3   │ Nokia      │ 98.3        │ 10 432        │ 95.1       │ 9 876      │ +3.4%      │
│ #4   │ OnePlus    │ 45.2        │ 3 259         │ 38.9       │ 2 845      │ +16.2%     │
│ #5   │ Motorola   │ 7.9         │ 398           │ 5.9        │ 287        │ +33.9%     │
└──────┴────────────┴─────────────┴───────────────┴────────────┴────────────┴────────────┘
```

**Insikter från tabellen:**
- Apple växer starkt: +12.8%
- Samsung tappar mark: -4.3%
- Små tillverkare växer snabbt: OnePlus +16%, Motorola +34%
- Både värde (MSEK) och volym (Units) synligt

## Fördelar

✅ **Klarare översikt**: All data i en tabell istället för uppdelad
✅ **Årsjämförelse**: Direkt jämförelse 2025 vs 2024
✅ **Färgkodning**: Snabb visuell förståelse av trend
✅ **Full data**: Både omsättning och units för båda åren
✅ **Mer utrymme**: Tabellen tar nu full bredd (9" bred)
✅ **Bättre läsbarhet**: Större font (10pt → 12pt i produktgrupp-slides)

## Tekniska detaljer

### Tabellstorlek
```javascript
// Digital Workplace slides
slide.addTable(tableData, {
  x: 0.5,
  y: 1.9,
  w: 9,      // Full bredd
  h: 4.3,
  fontSize: 10,
  ...
});

// Produktgrupp slides  
slide.addTable(tableData, {
  x: 0.5,
  y: 1.9,
  w: 9,      // Full bredd (före: 4.5)
  h: 4.3,
  fontSize: 12,  // Större font (före: 11)
  ...
});
```

### Data-struktur
```javascript
const compareData = Array.from(allManufacturers).map(name => {
  const current = mfrStatsCurrent[name] || { sales: 0, units: 0 };
  const previous = mfrStatsPrevious[name] || { sales: 0, units: 0 };
  
  return {
    name,
    salesCurrent: current.sales,
    unitsCurrent: current.units,
    salesPrevious: previous.sales,
    unitsPrevious: previous.units,
    percentageCurrent: (current.sales / totalSalesCurrent) * 100,
    percentagePrevious: (previous.sales / totalSalesPrevious) * 100
  };
}).sort((a, b) => b.salesCurrent - a.salesCurrent).slice(0, 10);
```

## Påverkade slides

**Per tillverkare (10 st):**
1. Huvudslide - oförändrad
2-5. **Digital Workplace slides (4 st)** - Uppdaterade med jämförelsetabell
6-11. **Produktgrupp slides (6 st = 3×2)** - Cirkeldiagram borttaget, tabell full-bredd

**Totalt:**
- 40 DW slides uppdaterade (10 tillverkare × 4 kategorier)
- 30 produktgrupp-slides förbättrade (10 tillverkare × 3 grupper)

## Datum: 2026-01-14
Status: ✅ IMPLEMENTERAT
