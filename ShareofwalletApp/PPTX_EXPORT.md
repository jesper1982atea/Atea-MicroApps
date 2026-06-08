# 📊 PowerPoint Export - Årssammanställning

## Funktionalitet
Exporterar en komplett PowerPoint-presentation med årlig analys av Digital Workplace och Hybrid Platforms för strategiska partners.

## Innehåll

### 1. Framsida
- Atea branding (grön färg)
- Titel: "Atea Share of Wallet"
- Underrubrik: "Årssammanställning [ÅR]"
- Datum för när presentationen skapades

### 2. Översiktsslide
- **Total omsättning**: Nuvarande år vs föregående år
- **Tillväxt i procent**: Visar om företaget växer eller minskar
- **Antal transaktioner**: Volymändring
- **Top 5 produktgrupper**: Största produktgrupperna med omsättning och andel

### 3. Strategiska partners (en slide per partner)
För varje av de 10 strategiska tillverkarna:
- **Apple**
- **Microsoft**
- **Cisco**
- **Dell**
- **Hewlett Packard Enterprise**
- **HP Inc**
- **IBM**
- **Lenovo**
- **VMware**
- **Broadcom**

Varje slide visar:
- Tillverkarens namn
- Tillväxt i procent (med grön/röd färg och pil)
- Total omsättning nuvarande år
- Total omsättning föregående år
- Tabell med produktgrupper:
  * Produktgruppens namn
  * Omsättning nuvarande år
  * Omsättning föregående år
  * Tillväxt i procent (färgkodad)
- Ranking: Tillverkarens position och andel av totalen

## Produktgruppsfiltrering
Endast de **största produktgrupperna** inkluderas:
- Produktgrupper som representerar minst 5% av total omsättning
- Sorterade efter omsättning (högst först)
- Max 8 produktgrupper per tillverkare visas

## Design
- **Atea färger**:
  * Primär: `#00A758` (grön)
  * Mörk: `#008647` 
  * Ljus: `#00C46A`
- **Tillväxt-indikatorer**:
  * Grön text och ↑ för positiv tillväxt
  * Röd text och ↓ för negativ tillväxt
- **Format**: Wide screen (16:9)

## Användning

### I applikationen
1. Välj ett år från dropdown-menyn
2. Vänta tills data laddas
3. Klicka på **"📊 Exportera PPTX"**-knappen
4. Filen laddas ner automatiskt som: `Atea_ShareOfWallet_[ÅR].pptx`

### Programmatiskt
```javascript
import { exportYearlyPPTX } from './PPTXExport';

// Hämta all data för året
const currentYearData = [...]; // Array med alla rader
const previousYearData = [...]; // Array med alla rader

// Exportera
const fileName = await exportYearlyPPTX(2025, currentYearData, previousYearData);
console.log(`Skapad: ${fileName}`);
```

## Data som inkluderas
- **Alla datakällor**: Digital Workplace + Hybrid Platforms
- **Alla månader**: Hela året kombineras
- **Alla produktgrupper**: Ingen filtrering på produktgrupper
- **Endast strategiska partners**: 10 förutbestämda tillverkare

## Teknisk implementation
- **Bibliotek**: `pptxgenjs` (v3.12+)
- **Filstorlek**: ~50-100 KB beroende på datamängd
- **Format**: Microsoft PowerPoint (.pptx)
- **Kompatibilitet**: PowerPoint 2010+, Google Slides, Keynote

## Filer
- `src/PPTXExport.jsx`: Huvudfunktionalitet för export
- `src/App.jsx`: UI-integration (knapp och state)

## Installation
```bash
npm install pptxgenjs
```

## Exempel på användning
1. Välj år: **2025**
2. Klicka: **📊 Exportera PPTX**
3. Resultat: `Atea_ShareOfWallet_2025.pptx` innehåller:
   - 1 framsida
   - 1 översiktsslide
   - 10 tillverkare-slides (Apple, Microsoft, Cisco, etc.)
   - **Totalt 12 slides**

## Datum: 2026-01-14
Status: ✅ IMPLEMENTERAT
