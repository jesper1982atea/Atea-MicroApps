# ✅ PPTX - Cirkeldiagram och Units Fix

## Problem som fixats

### 1. ❌ Cirkeldiagram visade bara en färg
**Orsak:**
- Fel datastruktur: `chartData` var en array av objekt istället för ett objekt med arrays
- Varje tillverkare skapade ett eget mini-diagram istället av ett samlat diagram

**Före:**
```javascript
const chartData = shareData.map(item => ({
  name: item.name,
  labels: [item.name],  // ❌ En label per objekt
  values: [item.percentage]  // ❌ Ett värde per objekt
}));
```

**Efter:**
```javascript
const chartData = [{
  name: 'Share of Wallet',
  labels: shareData.map(item => item.name),  // ✅ Alla labels tillsammans
  values: shareData.map(item => item.percentage)  // ✅ Alla värden tillsammans
}];
```

**Resultat:**
- Nu visas ALLA tillverkare i ett cirkeldiagram
- Varje tillverkare får sin egen färg
- Tillverkaren som analyseras highlightas i Atea grön
- Övriga får automatiska färger från pptxgenjs

### 2. ❌ Antal units saknades
**Problem:**
- Tabellerna visade bara omsättning och andel
- Ingen information om volym (antal enheter)

**Lösning:**
- Lade till `units` i alla beräkningar
- Uppdaterade både `calculateShareOfWalletForGroup` och `createDWCategorySlide`
- Tabeller har nu 5 kolumner: Rank, Tillverkare, Omsättning, Units, Andel

## Ändringar

### calculateShareOfWalletForGroup
```javascript
// FÖRE
const mfrStats = {};
let totalSales = 0;

groupData.forEach(row => {
  const mfr = row.MfrName || 'Okänd';
  const sales = parseFloat(row.RadbeloppSEK) || 0;
  totalSales += sales;
  
  if (!mfrStats[mfr]) {
    mfrStats[mfr] = 0;
  }
  mfrStats[mfr] += sales;
});

// EFTER
const mfrStats = {};
let totalSales = 0;
let totalUnits = 0;

groupData.forEach(row => {
  const mfr = row.MfrName || 'Okänd';
  const sales = parseFloat(row.RadbeloppSEK) || 0;
  const units = parseFloat(row.Antal) || 0;
  totalSales += sales;
  totalUnits += units;
  
  if (!mfrStats[mfr]) {
    mfrStats[mfr] = { sales: 0, units: 0 };
  }
  mfrStats[mfr].sales += sales;
  mfrStats[mfr].units += units;
});
```

### Tabell-struktur
```javascript
// FÖRE - 4 kolumner
['Rank', 'Tillverkare', 'Omsättning', 'Andel']

// EFTER - 5 kolumner
['Rank', 'Tillverkare', 'Omsättning', 'Units', 'Andel']
```

### Header-text med units
```javascript
// FÖRE
`Total omsättning: ${(totalSales / 1_000_000).toFixed(1)} MSEK`

// EFTER
`Total: ${(totalSales / 1_000_000).toFixed(1)} MSEK | ${totalUnits.toLocaleString('sv-SE')} units`
```

## Visuellt resultat

### Cirkeldiagram - Före vs Efter

**FÖRE:**
```
Bara en stor sektor i Atea grön
(resten av datan saknades)
```

**EFTER:**
```
       ╱────╲
     ╱ Apple ╲  (68.5% - grön)
    │  68%    │
     ╲       ╱
      ╲─────╱╲────╲
              ╲ Samsung ╲ (22% - blå)
               ╲        ╱
                ╲──────╱╲───╲
                         ╲ Lenovo ╲ (5% - orange)
                          ╲──────╱
```

### Tabell - Före vs Efter

**FÖRE:**
```
┌──────┬────────────┬────────────┬────────┐
│ Rank │ Tillverkare│ Omsättning │ Andel  │
├──────┼────────────┼────────────┼────────┤
│ #1   │ Apple      │ 277.2 M    │ 68.5%  │
│ #2   │ Samsung    │ 89.3 M     │ 22.1%  │
└──────┴────────────┴────────────┴────────┘
```

**EFTER:**
```
┌──────┬────────────┬────────────┬──────────┬────────┐
│ Rank │ Tillverkare│ Omsättning │ Units    │ Andel  │
├──────┼────────────┼────────────┼──────────┼────────┤
│ #1   │ Apple      │ 277.2 M    │ 125 432  │ 68.5%  │
│ #2   │ Samsung    │ 89.3 M     │ 45 821   │ 22.1%  │
└──────┴────────────┴────────────┴──────────┴────────┘
```

## Tekniska detaljer

### Cirkeldiagram-färger
```javascript
const chartColors = shareData.map(item => 
  item.name === manufacturer ? ATEA_GREEN : null  // null = auto färg
);
```

**Färgschema:**
- Tillverkaren: `#00A758` (Atea grön)
- Andra: Automatiska färger från pptxgenjs färgpalett

### Chart-konfiguration
```javascript
slide.addChart(pptx.ChartType.pie, chartData, {
  x: 5.2,
  y: 1.9,
  w: 4.3,
  h: 4.3,
  showLegend: true,
  legendPos: 'r',           // Legend till höger
  legendFontSize: 9,
  dataLabelFormatCode: '#0.0"%"',  // Visa procent
  showValue: true,
  showPercent: true,
  chartColors: chartColors  // Custom färger
});
```

## Påverkade slides

Alla följande slide-typer har uppdaterats:

1. **createProductGroupShareSlide**
   - Share of Wallet per produktgrupp
   - Cirkeldiagram + tabell med units

2. **createDWCategorySlide**
   - Digital Workplace nyckelkategorier
   - Cirkeldiagram + tabell med units
   - Header visar totalt units

## Exempel-data

### Mobile Phones
```
Apple: #1 (45.2%)
Total: 618.4 MSEK | 125 432 units

┌──────┬────────────┬────────────┬──────────┬────────┐
│ #1   │ Apple      │ 277.2 M    │ 68 543   │ 45.2%  │
│ #2   │ Samsung    │ 189.7 M    │ 42 198   │ 30.7%  │
│ #3   │ Nokia      │ 98.3 M     │ 10 432   │ 15.9%  │
└──────┴────────────┴────────────┴──────────┴────────┘

[Cirkeldiagram visar alla 3 med Apple i grönt]
```

## Fördelar

✅ **Tydligt cirkeldiagram**: Alla konkurrenter syns nu
✅ **Units synliga**: Volymdata ger bättre förståelse
✅ **Färgkodning**: Tillverkaren highlightad, andra får auto-färger
✅ **Komplett bild**: Både värde och volym visas

## Datum: 2026-01-14
Status: ✅ FIXAT
