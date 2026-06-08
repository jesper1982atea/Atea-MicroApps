# ✅ PPTX Export - V3 Förbättringar

## Nya funktioner

### 1. 🥧 Cirkeldiagram för Share of Wallet

Alla Share of Wallet-slides har nu ett **cirkeldiagram** bredvid tabellen:
- **Tabell till vänster** (50% av utrymmet)
- **Cirkeldiagram till höger** (50% av utrymmet)
- Aktuell tillverkare highlightad i **Atea grön** i både tabell och diagram
- Visar procentuell fördelning visuellt

```
┌─────────────────────────────────────────────────────────────┐
│ Share of Wallet - Mobile Devices                           │
├────────────────────────┬────────────────────────────────────┤
│ TABELL                 │ CIRKELDIAGRAM                      │
│ ┌────────────────────┐ │         ╱╲                        │
│ │ #1 Apple  68.5%   │ │       ╱    ╲   Apple (grön)      │
│ │ #2 Samsung 22.1%  │ │      │  68% │                      │
│ │ #3 Lenovo   5.3%  │ │      ╲    ╱                        │
│ │ ...               │ │        ╲╱                          │
│ └────────────────────┘ │   Samsung  Lenovo  Others         │
└────────────────────────┴────────────────────────────────────┘
```

### 2. 📱 Digital Workplace Nyckelkategorier

För varje tillverkare skapas **4 DW-specifika slides**:

**Kategorierna:**
1. **Mobile Phones** - `Mobile phones (43191501)`
2. **Tablet Computers** - `Tablet computers (43211509)`
3. **Desktop Computers** - `Desktop computers (43211507)`
4. **Notebook Computers** - `Notebook computers (43211503)`

**Varje slide visar:**
- Tillverkarens ranking (#1, #2, etc.)
- Tillverkarens marknadsandel i procent
- Total omsättning för kategorin
- Top 10 tillverkare i tabell
- Cirkeldiagram med visuell representation
- **Tillverkaren highlightad i Atea grön**

### 3. 📊 Komplett struktur per tillverkare

För varje strategisk partner (t.ex. Apple):

**TIDIGARE:**
1. Huvudslide
2. Top 3 produktgrupper × 2 slides (kategorier + share of wallet)
= **7 slides per tillverkare**

**NU:**
1. **Huvudslide** - Översikt
2. **4 DW-kategorier** - Mobile/Tablet/Desktop/Notebook
3. **Top 3 produktgrupper × 2** - Kategorier + Share of Wallet
= **11 slides per tillverkare**

## Presentation-struktur

### Total antal slides

**TIDIGARE:** ~72 slides
- 2 (framsida + översikt)
- 10 tillverkare × 7 slides = 70

**NU:** ~112 slides
- 2 (framsida + översikt)
- 10 tillverkare × 11 slides = 110

### Exempel för Apple (11 slides)

1. **Apple - Huvudslide**
   - Totaler och tillväxt per produktgrupp

2. **DW: Mobile Phones**
   - Apple #1 med 45.2%
   - Top 10 konkurrenter
   - Cirkeldiagram

3. **DW: Tablet Computers**
   - Apple #1 med 78.3%
   - Top 10 konkurrenter
   - Cirkeldiagram

4. **DW: Desktop Computers**
   - Apple ranking och andel
   - Top 10 konkurrenter
   - Cirkeldiagram

5. **DW: Notebook Computers**
   - Apple #2 med 32.1%
   - Top 10 konkurrenter
   - Cirkeldiagram

6. **Mobile Devices - Kategorier**
   - Top 10 kategorier inom produktgruppen

7. **Mobile Devices - Share of Wallet**
   - Tabell + cirkeldiagram
   - Apple highlightad

8. **Computers & Tablets - Kategorier**
   - Top 10 kategorier

9. **Computers & Tablets - Share of Wallet**
   - Tabell + cirkeldiagram

10. **Audio & Video - Kategorier**
    - Top 10 kategorier

11. **Audio & Video - Share of Wallet**
    - Tabell + cirkeldiagram

## Tekniska detaljer

### Cirkeldiagram-implementation

```javascript
slide.addChart(pptx.ChartType.pie, chartData, {
  x: 5.2,
  y: 1.9,
  w: 4.3,
  h: 4.3,
  showLegend: true,
  legendPos: 'r',
  legendFontSize: 10,
  dataLabelFormatCode: '#0.0"%"',
  showValue: true,
  chartColors: chartColors  // Atea grön för tillverkaren
});
```

### DW Nyckelkategorier

```javascript
const DW_KEY_CATEGORIES = [
  { name: 'Mobile Phones', category: 'Mobile phones (43191501)' },
  { name: 'Tablet Computers', category: 'Tablet computers (43211509)' },
  { name: 'Desktop Computers', category: 'Desktop computers (43211507)' },
  { name: 'Notebook Computers', category: 'Notebook computers (43211503)' }
];
```

### Layout-fördelning

**Share of Wallet slides:**
- Tabell: `x: 0.5, w: 4.5` (vänster halva)
- Cirkeldiagram: `x: 5.2, w: 4.3` (höger halva)
- Båda: `h: 4.3` (samma höjd)

## Visuell design

### Färger i cirkeldiagram
- **Tillverkaren**: Atea grön (#00A758)
- **Andra tillverkare**: Automatiska färger från pptxgenjs

### Highlight-system
- **Tabell**: Fetstil + grön text för tillverkaren
- **Cirkeldiagram**: Grön sektor för tillverkaren
- **Header-text**: Grön för tillverkarens ranking

## Användningsområden

### DW-kategorier perfekta för:
- Jämföra tillverkares styrka inom specifika produkttyper
- Se exakt marknadsposition för mobiler, tablets, desktops, notebooks
- Identifiera konkurrenter inom varje kategori

### Cirkeldiagram perfekta för:
- Visuell förståelse av marknadsandelar
- Snabb identifiering av dominans
- Presentationer för ledning och kunder

## Fördelar

✅ **Visuell förståelse**: Cirkeldiagram gör det enklare att se marknadsandelar
✅ **DW-fokus**: 4 nyckelkategorier ger djupare insikt
✅ **Komplett bild**: Både produktgrupper och specifika kategorier
✅ **Professional**: Kombinationen tabell + diagram är branschstandard
✅ **Highlighted**: Tydligt vilken tillverkare som analyseras

## Datum: 2026-01-14
Status: ✅ IMPLEMENTERAT
