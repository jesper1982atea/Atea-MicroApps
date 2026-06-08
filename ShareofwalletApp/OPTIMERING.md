# Prestandaoptimeringar

## Problem
Med flera års data (2024-2026) blev appen seg på grund av:
- 670MB total JSON-fil som laddades vid start
- All data laddades samtidigt oavsett valt år
- Långsam initial laddningstid och minnesanvändning

## Lösning: Uppdelad datainläsning per år

### Hur det fungerar nu:

1. **Metadata-fil (611 bytes)**
   - Liten fil som laddar snabbt vid start
   - Innehåller information om tillgängliga år och månader
   - `/data/metadata.json`

2. **Separata årsfiler**
   - 2024: 315MB (`/data/sales-2024.json`)
   - 2025: 349MB (`/data/sales-2025.json`)
   - 2026: 5.8MB (`/data/sales-2026.json`)
   - Endast valt år laddas i webbläsaren

3. **Dynamisk laddning**
   - Initial sidladdning: ~1KB (endast metadata)
   - När användaren väljer år: ladda endast det året
   - Byte av år: ladda nytt år dynamiskt
   - **Årsjämförelse:** Laddar automatiskt föregående år när jämförelse-vyn öppnas

### Resultat:

| Före | Efter |
|------|-------|
| 670MB vid start | ~1KB vid start |
| Alla år laddas | Endast valt år |
| Seg initial laddning | Snabb start, data laddas på begäran |
| N/A | Årsjämförelse laddar endast 2 år |

### Årsjämförelse-funktionen:

- Aktiveras automatiskt när du klickar på "📊 Jämförelse"
- Laddar föregående år i bakgrunden (t.ex. 2024 om 2025 är valt)
- Visar loading-indikator medan data laddas
- Cachar laddad data så länge samma år är valt
- Rensar cache vid byte av huvudår

### Framtida förbättringar (ej implementerade):

1. **Månadsvisa filer** - Ladda endast valda månader
2. **IndexedDB-cachning** - Spara laddad data lokalt mellan sessioner
3. **Web Workers** - Beräkningar i bakgrunden
4. **Server-side aggregering** - Förberäknad statistik
5. **Komprimering** - Gzip-komprimerade filer

### Teknisk implementering:

```javascript
// App.jsx
- Laddar metadata.json vid start (snabbt)
- Laddar sales-YYYY.json när år väljs
- Laddar föregående år när comparison-vyn aktiveras
- useState för yearData (nuvarande år) och comparisonYearData (föregående år)
- useEffect för att ladda år dynamiskt
```

```javascript
// convert-excel.js
- Skapar separata filer per år
- Skapar metadata.json med översikt
- Checksum för att undvika onödig konvertering
```

### Användning:

Appen fungerar som tidigare, men är nu mycket snabbare!
- Välj år → Data laddas automatiskt
- Växla mellan år → Laddar bara det nya året
- Klicka på "📊 Jämförelse" → Föregående år laddas automatiskt
- Alla andra funktioner fungerar som tidigare
