# ✅ PPTX Export - Nya förbättringar

## Nya funktioner

### 1. 📊 Tydlig uppdelning av datakällor

**Översiktsslide visar nu:**
```
┌────────────────────────────────────────────────────┐
│ Datakälla           │ 2025      │ 2024      │ Tillväxt │
├────────────────────────────────────────────────────┤
│ Digital Workplace   │ 845.2 M   │ 798.3 M   │ +5.9%    │
│ Hybrid Platforms    │ 332.1 M   │ 289.7 M   │ +14.6%   │
│ TOTALT              │ 1177.3 M  │ 1088.0 M  │ +8.2%    │
│ Antal transaktioner │ 1 285 202 │ 1 238 185 │ +3.8%    │
└────────────────────────────────────────────────────┘
```

**Hur det fungerar:**
- Identifierar datakälla baserat på `ProduktKategori` och `UnderProduktgrupp`
- HybridPlattforms: AVTAL, LICENS, KONSTJÄNST, Datacenter, Networking, etc.
- DigitalWorkplace: Övriga produktkategorier

### 2. 📋 Kategorier per produktgrupp

För varje tillverkares **top 3 produktgrupper** skapas en slide som visar:
- Top 10 kategorier inom produktgruppen
- Omsättning per kategori
- Antal transaktioner
- Procentuell andel

**Exempel: Apple - Mobile Devices**
```
┌─────────────────────────────────────────────────────────┐
│ Kategori                              │ Omsättning │ Andel │
├─────────────────────────────────────────────────────────┤
│ Portable data processing units (432)  │ 125.3 M    │ 45.2% │
│ Cellular telephones (43191515)        │ 98.7 M     │ 35.6% │
│ Tablet computers (43211509)           │ 42.1 M     │ 15.2% │
│ ...                                   │            │       │
└─────────────────────────────────────────────────────────┘
```

### 3. 🥧 Share of Wallet diagram per produktgrupp

Efter kategori-sliden kommer en Share of Wallet-slide som visar:
- Top 10 tillverkare inom produktgruppen
- Ranking (#1, #2, etc.)
- Omsättning och marknadsandel
- **Aktuell tillverkare highlightad i Atea grön**

**Exempel: Share of Wallet - Mobile Devices**
```
┌──────────────────────────────────────────────────────┐
│ Apple: #1 (68.5%)                                    │
├──────────────────────────────────────────────────────┤
│ Rank │ Tillverkare │ Omsättning │ Andel               │
├──────────────────────────────────────────────────────┤
│ #1   │ Apple       │ 277.2 M    │ 68.5%  ← GRÖN      │
│ #2   │ Samsung     │ 89.3 M     │ 22.1%              │
│ #3   │ Lenovo      │ 21.4 M     │ 5.3%               │
│ ...  │             │            │                    │
└──────────────────────────────────────────────────────┘
```

## Struktur på presentationen

### Tidigare (12 slides)
1. Framsida
2. Översikt
3-12. En slide per tillverkare (10 st)

### Nu (upp till 72 slides!)
1. **Framsida**
2. **Översikt** (med DW/HP uppdelning)
3-12. **Tillverkare huvudslide** (10 st)
   - För varje tillverkare:
     - Top 3 produktgrupper identifieras
     - För varje produktgrupp (3 × 2 = 6 slides):
       - Kategorier inom produktgruppen
       - Share of Wallet för produktgruppen

**Total antal slides:**
- 2 (framsida + översikt)
- 10 tillverkare × 7 slides (1 huvud + 3 grupper × 2)
- = **72 slides totalt**

## Tekniska förbättringar

### Nya funktioner i PPTXExport.jsx

**identifyDataSource(row)**
- Identifierar om rad kommer från DW eller HP
- Baserat på ProduktKategori och UnderProduktgrupp

**separateDataBySources(data)**
- Delar upp data i { DigitalWorkplace, HybridPlattforms }

**getCategoriesForProductGroup(data, productGroup)**
- Returnerar top 10 kategorier för en produktgrupp
- Sorterat efter omsättning

**calculateShareOfWalletForGroup(data, productGroup, manufacturer)**
- Beräknar marknadsandelar per tillverkare inom produktgrupp
- Returnerar top 10 tillverkare

**createProductGroupCategoriesSlide(pptx, manufacturer, productGroup, year, currentData)**
- Skapar slide med kategorier

**createProductGroupShareSlide(pptx, manufacturer, productGroup, year, currentData)**
- Skapar Share of Wallet-slide med ranking

## Exempel-flöde för Apple

1. **Apple - Huvudslide**
   - Totaler och tillväxt
   - Top produktgrupper

2. **Apple - Mobile Devices - Kategorier**
   - Top 10 kategorier inom Mobile Devices
   - Omsättning per kategori

3. **Apple - Mobile Devices - Share of Wallet**
   - Apple's ranking (#1 med 68.5%)
   - Top 10 konkurrenter

4. **Apple - Computers & Tablets - Kategorier**
   - Top 10 kategorier inom Computers & Tablets

5. **Apple - Computers & Tablets - Share of Wallet**
   - Apple's ranking och konkurrenter

6. **Apple - Audio & Video - Kategorier**
   - ...och så vidare

## Visuell design

### Färgkodning
- **Atea grön**: Highlightar aktuell tillverkare
- **Grön text**: Positiv tillväxt
- **Röd text**: Negativ tillväxt

### Tabeller
- **Header**: Atea färger (grön eller mörkgrön)
- **Data**: Vita rader med grå borders
- **Highlight**: Fetstil och grön färg för aktuell tillverkare

## Fördelar

✅ **Mer detaljer**: 6× fler slides med djupare analys
✅ **Tydlig källa**: DW vs HP är nu separerat
✅ **Produktgrupp-fokus**: Top 3 grupper per tillverkare
✅ **Kategori-insikt**: Ser exakt vilka produkter som säljs
✅ **Konkurrens-analys**: Share of Wallet per produktgrupp
✅ **Visuell highlight**: Aktuell tillverkare framhävs

## Datum: 2026-01-14
Status: ✅ IMPLEMENTERAT
