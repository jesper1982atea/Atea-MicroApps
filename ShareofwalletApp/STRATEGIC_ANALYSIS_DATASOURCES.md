# ✅ Strategisk Analys - Datakälla-uppdelning

## Översikt

Tillverkare visas nu med uppdelning per datakälla:
- **Total** - Sammanlagd summa
- **Digital Workplace** - Data från DigitalWorkplace-källa
- **Hybrid Platforms** - Data från HybridPlattforms-källa

## Ny funktionalitet

### identifyDataSource
Identifierar vilken datakälla en rad kommer från baserat på:
1. **ProduktKategori**: AVTAL, LICENS, KONSTJÄNST = HybridPlattforms
2. **UnderProduktgrupp**: Datacenter, Networking, etc. = HybridPlattforms
3. **Default**: DigitalWorkplace

```javascript
const identifyDataSource = (row) => {
  const kategori = row.ProduktKategori;
  if (kategori === 'AVTAL' || kategori === 'LICENS' || kategori === 'KONSTJÄNST') {
    return 'HybridPlattforms';
  }
  const hpGroups = ['Datacenter', 'Networking', 'Server Storage Supplies', 'HP Cloud', 'HP Security'];
  if (hpGroups.includes(row.UnderProduktgrupp)) {
    return 'HybridPlattforms';
  }
  return 'DigitalWorkplace';
};
```

## Beräkningar per datakälla

### Nuvarande år
```javascript
const currentBySource = {
  DigitalWorkplace: { omsattning: 0, antal: 0 },
  HybridPlattforms: { omsattning: 0, antal: 0 }
};

currentMfrData.forEach(row => {
  const source = identifyDataSource(row);
  currentBySource[source].omsattning += parseFloat(row.RadbeloppSEK) || 0;
  currentBySource[source].antal += parseFloat(row.Antal) || 0;
});
```

### Föregående år
```javascript
const previousBySource = {
  DigitalWorkplace: { omsattning: 0, antal: 0 },
  HybridPlattforms: { omsattning: 0, antal: 0 }
};

previousMfrData.forEach(row => {
  const source = identifyDataSource(row);
  previousBySource[source].omsattning += parseFloat(row.RadbeloppSEK) || 0;
  previousBySource[source].antal += parseFloat(row.Antal) || 0;
});
```

### Jämförelse och förändring
```javascript
const dataSourceComparison = ['DigitalWorkplace', 'HybridPlattforms'].map(source => {
  const current = currentBySource[source];
  const previous = previousBySource[source];
  
  const omsChange = current.omsattning - previous.omsattning;
  const omsChangePercent = previous.omsattning > 0 
    ? ((omsChange / previous.omsattning) * 100) 
    : (current.omsattning > 0 ? 100 : 0);
  
  const antalChange = current.antal - previous.antal;
  const antalChangePercent = previous.antal > 0 
    ? ((antalChange / previous.antal) * 100) 
    : (current.antal > 0 ? 100 : 0);
  
  return {
    source,
    current,
    previous,
    omsattningChange: omsChange,
    omsattningChangePercent: omsChangePercent,
    antalChange,
    antalChangePercent
  };
});
```

## UI-struktur

### Datakälla-kort
```jsx
<details className="data-source-breakdown" open>
  <summary className="data-source-summary">
    📊 Visa uppdelning per datakälla (Digital Workplace / Hybrid Platforms)
  </summary>
  <div className="data-source-grid">
    {mfr.dataSources.map((ds) => (
      <div key={ds.source} className={`data-source-card ${getChangeClass(ds.omsattningChangePercent)}`}>
        <div className="data-source-header">
          <h4>{ds.source === 'DigitalWorkplace' ? '💻 Digital Workplace' : '☁️ Hybrid Platforms'}</h4>
        </div>
        <div className="data-source-stats">
          {/* Stats rows */}
        </div>
      </div>
    ))}
  </div>
</details>
```

### Grid-layout
```css
.data-source-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: 20px;
}
```

**Resultat:** 
- Två kort bredvid varandra på stora skärmar
- Stack vertikalt på mindre skärmar
- Automatisk anpassning med `auto-fit`

## Statistik per kort

Varje datakälla visar:
1. **Omsättning nuvarande år** - Med full siffra
2. **Omsättning föregående år** - Gråmarkerad
3. **Omsättningsförändring** - Med procent och absolut belopp (MSEK)
4. **Antal nuvarande år** - Med full siffra
5. **Antal föregående år** - Gråmarkerad
6. **Antalförändring** - Med procent och absolut antal

### Exempel: Apple - Digital Workplace
```
💻 Digital Workplace

Omsättning 2025:        4,320.2 MSEK
Omsättning 2024:        3,750.5 MSEK
Förändring:             📈 +15.2% (+569.7 MSEK)

Antal 2025:             125,432 st
Antal 2024:             108,932 st
Förändring:             📈 +15.1% (+16,500 st)
```

### Exempel: Microsoft - Hybrid Platforms
```
☁️ Hybrid Platforms

Omsättning 2025:        8,923.4 MSEK
Omsättning 2024:        7,234.1 MSEK
Förändring:             📈 +23.4% (+1,689.3 MSEK)

Antal 2025:             42,198 st
Antal 2024:             35,432 st
Förändring:             📈 +19.1% (+6,766 st)
```

## CSS-styling

### Kort med färgkodad kant
```css
.data-source-card {
  background: white;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

/* Färgkodad vänster kant baserat på förändring */
.data-source-card.positive-change {
  border-left: 4px solid #00A758;  /* Atea grön */
}

.data-source-card.negative-change {
  border-left: 4px solid #dc3545;  /* Röd */
}

.data-source-card.neutral-change {
  border-left: 4px solid #6c757d;  /* Grå */
}
```

### Hover-effekt
```css
.data-source-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0,0,0,0.1);
}
```

### Statistik-rader
```css
.stat-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #f0f0f0;
}

.stat-row.previous {
  opacity: 0.7;        /* Tona ner föregående år */
  font-size: 0.9em;
}

.stat-row.change {
  font-weight: bold;
  background-color: #f9f9f9;
  padding: 12px 10px;
  border-radius: 4px;
}
```

## Uppdaterad datastruktur

### manufacturerData
```javascript
{
  manufacturer: 'Apple',
  currentTotal: { omsattning: X, antal: Y },
  previousTotal: { omsattning: X, antal: Y },
  omsattningChange: Z,
  omsattningChangePercent: W,
  antalChange: Z,
  antalChangePercent: W,
  dataSources: [  // ← NYTT
    {
      source: 'DigitalWorkplace',
      current: { omsattning: X, antal: Y },
      previous: { omsattning: X, antal: Y },
      omsattningChange: Z,
      omsattningChangePercent: W,
      antalChange: Z,
      antalChangePercent: W
    },
    {
      source: 'HybridPlattforms',
      current: { omsattning: X, antal: Y },
      previous: { omsattning: X, antal: Y },
      omsattningChange: Z,
      omsattningChangePercent: W,
      antalChange: Z,
      antalChangePercent: W
    }
  ],
  productGroups: [...],
  hasData: true
}
```

## Visuell representation

### Layout
```
┌─────────────────────────────────────────────────────────────────┐
│ #1 Apple                                        📥 Exportera    │
│                                                                  │
│ Total Omsättning: 13,243.6 MSEK (+17.8%)                       │
│ Totalt Antal: 167,630 st (+16.4%)                              │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────┐
│ 📊 Visa uppdelning per datakälla                      [▼]        │
├──────────────────────────────────┬───────────────────────────────┤
│ 💻 Digital Workplace             │ ☁️ Hybrid Platforms           │
│                                  │                               │
│ Omsättning 2025: 4,320.2 MSEK  │ Omsättning 2025: 8,923.4 MSEK│
│ Omsättning 2024: 3,750.5 MSEK  │ Omsättning 2024: 7,234.1 MSEK│
│ Förändring: 📈 +15.2%           │ Förändring: �� +23.4%         │
│   (+569.7 MSEK)                 │   (+1,689.3 MSEK)             │
│                                  │                               │
│ Antal 2025: 125,432 st          │ Antal 2025: 42,198 st         │
│ Antal 2024: 108,932 st          │ Antal 2024: 35,432 st         │
│ Förändring: 📈 +15.1%           │ Förändring: 📈 +19.1%         │
│   (+16,500 st)                  │   (+6,766 st)                 │
└──────────────────────────────────┴───────────────────────────────┘
```

## Fördelar

✅ **Tydlig uppdelning**: Se snabbt hur varje datakälla bidrar
✅ **Jämförelsebar**: Båda åren visas för varje källa
✅ **Visuell feedback**: Färgkodade kanter och ikoner
✅ **Absoluta tal**: Både procent och faktiska belopp
✅ **Responsiv**: Fungerar på alla skärmstorlekar
✅ **Expanderbar**: Kan döljas om man inte behöver detaljerna

## Användningsfall

### 1. Identifiera tillväxtområden
"Var växer Apple mest - Digital Workplace eller Hybrid Platforms?"
→ Jämför procentuell förändring mellan korten

### 2. Volymmässig förståelse
"Hur många enheter säljer vi egentligen?"
→ Se både omsättning och antal units per källa

### 3. Strategisk planering
"Ska vi fokusera mer på cloud-lösningar?"
→ Se Hybrid Platforms-tillväxt för olika tillverkare

### 4. Budget-uppföljning
"Håller vi budget per datakälla?"
→ Absoluta belopp visar faktisk förändring i MSEK

## State-hantering

### Ny state
```javascript
const [expandedDataSources, setExpandedDataSources] = useState({});
```

### Toggle-funktion
```javascript
const toggleDataSource = (manufacturer) => {
  const key = manufacturer;
  setExpandedDataSources(prev => ({
    ...prev,
    [key]: !prev[key]
  }));
};
```

**Användning:** Kan användas för framtida expandering, t.ex. för att visa produktgrupper per datakälla.

## Framtida förbättringar (förslag)

1. **Filtrera produktgrupper per datakälla**: Visa vilka produktgrupper som tillhör varje källa
2. **Sparklines**: Mini-grafer för trendvisning över tid
3. **Export per datakälla**: Separata Excel-filer för DW och HP
4. **Jämförelsediagram**: Visualisera fördelningen mellan källorna

## Datum: 2026-01-15
Status: ✅ IMPLEMENTERAT
