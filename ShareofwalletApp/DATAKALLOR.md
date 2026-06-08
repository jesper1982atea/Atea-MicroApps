# Datakällor - Share of Wallet Analys

## Översikt

Appen stödjer nu flera datakällor som kan analyseras separat eller kombinerat. Data lagras i separata mappar och kan väljas via checkboxar i användargränssnittet.

## Mappstruktur

```
public/data/
├── DigitalWorkplace/
│   ├── metadata.json
│   ├── sales-2024.json
│   ├── sales-2025.json
│   └── sales-2026.json
└── HybridPlattforms/
    ├── metadata.json
    ├── sales-2024.json
    ├── sales-2025.json
    └── sales-2026.json
```

## Lägg till Excel-filer

1. **Skapa undermappar** i `data/` (inte `public/data/`):
   ```
   data/
   ├── DigitalWorkplace/
   │   ├── Sales-2024.xlsx
   │   ├── Sales-2025-Jan.xlsx
   │   └── Sales-2025-Feb.xlsx
   └── HybridPlattforms/
       ├── Sales-2024.xlsx
       └── Sales-2025.xlsx
   ```

2. **Konvertera Excel-filer** till JSON:
   ```bash
   npm run convert
   ```

3. **Konverteringsscriptet**:
   - Läser alla Excel-filer från `data/DigitalWorkplace/` och `data/HybridPlattforms/`
   - Skapar separata JSON-filer per år och källa
   - Sparar i `public/data/[källa]/sales-YYYY.json`
   - Genererar metadata för varje källa

## Filnamnskonvention

Excel-filer måste följa detta format:
- `Sales-YYYY.xlsx` för helårsdata
- `Sales-YYYY-Månad.xlsx` för månadsdata

Exempel:
- `Sales-2024.xlsx`
- `Sales-2025-Jan.xlsx`
- `Sales-2025-Feb.xlsx`

## Användning i appen

### Välja datakällor

1. **Öppna appen** på http://localhost:5176/
2. **Hitta "Datakällor"** i kontrollpanelen
3. **Klicka i checkboxar** för de källor du vill inkludera:
   - ✅ DigitalWorkplace
   - ✅ HybridPlattforms

### Kombinera datakällor

När flera datakällor är valda:
- Data **summeras automatiskt** från alla valda källor
- Alla kategorier och tillverkare kombineras
- Omsättning och antal räknas ihop
- Jämförelser mot föregående år inkluderar samma källor

### Exempel på användning

**Scenario 1: Analysera endast DigitalWorkplace**
- Avmarkera "HybridPlattforms"
- Se isolerad data för DigitalWorkplace

**Scenario 2: Jämföra källor**
1. Analysera med endast "DigitalWorkplace" vald
2. Byt till endast "HybridPlattforms"
3. Jämför resultaten

**Scenario 3: Total översikt**
- Markera båda källorna
- Se totala siffror över alla affärsområden

## Teknisk implementation

### Konvertering

`scripts/convert-excel.js` hanterar:
- Separata mappar per datakälla
- Checksum-verifiering per källa (undviker onödig omkonvertering)
- Parallell konvertering av flera källor
- Felhantering om en källa saknas

### Datainläsning

`App.jsx` hanterar:
- Laddar metadata från alla källor parallellt
- Kombinerar år från alla tillgängliga källor
- Hämtar data från valda källor när år väljs
- Summerar data från flera källor automatiskt
- Laddar jämförelsedata från samma källor

### Datastruktur

Varje källa har sin egen struktur:
```json
// public/data/DigitalWorkplace/metadata.json
{
  "2024": {
    "months": ["Full"],
    "totalRows": 1154197,
    "file": "sales-2024.json"
  },
  "2025": {
    "months": ["Jan", "Feb", "Mar"],
    "totalRows": 875432,
    "file": "sales-2025.json"
  }
}
```

## Lägg till fler datakällor

För att lägga till en ny datakälla:

1. **Uppdatera `convert-excel.js`**:
   ```javascript
   const dataSources = ['DigitalWorkplace', 'HybridPlattforms', 'NyKälla'];
   ```

2. **Uppdatera `App.jsx`**:
   ```javascript
   const DATA_SOURCES = ['DigitalWorkplace', 'HybridPlattforms', 'NyKälla'];
   ```

3. **Skapa mapp**:
   ```bash
   mkdir data/NyKälla
   ```

4. **Lägg in Excel-filer** i `data/NyKälla/`

5. **Konvertera**:
   ```bash
   npm run convert
   ```

## Felsökning

### Problem: Ingen data visas
- Kontrollera att Excel-filer ligger i rätt mapp (`data/[källa]/`)
- Kör `npm run convert` för att generera JSON-filer
- Kontrollera konsolen för felmeddelanden

### Problem: Data summeras inte korrekt
- Kontrollera att båda källorna är ikryssade
- Verifiera att samma år finns i båda källorna
- Kontrollera att Excel-filerna har samma kolumnstruktur

### Problem: Långsam prestanda
- Data laddas lazy per år (endast valt år laddas)
- Varje källa laddas separat och parallellt
- Cachning förhindrar onödig omladdning

## Prestanda

**Optimeringar:**
- Lazy loading: Endast valt år laddas
- Parallell inläsning av källor
- Checksum-verifiering undviker onödig konvertering
- Data kombineras i minnet (ingen dubbel lagring)

**Exempel på datastorlekar:**
- DigitalWorkplace 2024: 315MB
- HybridPlattforms 2024: 220MB
- **Total laddning vid val av båda:** 535MB (endast för valt år)
- **Initial laddning:** ~1KB (endast metadata)

## Best Practices

1. **Håll konsekvent filnamnskonvention** mellan källor
2. **Samma kolumnstruktur** i alla Excel-filer
3. **Testa en källa åt gången** innan kombinering
4. **Dokumentera** vad varje datakälla innehåller
5. **Backup** av Excel-filer innan konvertering
