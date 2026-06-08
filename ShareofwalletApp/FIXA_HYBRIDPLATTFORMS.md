# 🔧 Fixa HybridPlattforms Excel-filer

## Problem
Filen `Sales-2025.xlsx` kan öppnas i Excel men inte läsas av Node.js XLSX-biblioteket.

**Orsak:** Filen har ett specialformat utan `sharedStrings.xml`

## ✅ Lösning: Spara om i Excel

### Steg-för-steg guide:

#### 1️⃣ Hitta filen
```
Mappen är redan öppnad i Finder!
Eller navigera till:
/Users/jesper.andersson/devprojects/node/ShareofwalletApp/data/HybridPlattforms.broken
```

#### 2️⃣ Öppna i Excel
- Dubbelklicka på `Sales-2025.xlsx`
- Filen öppnas i Microsoft Excel
- Vänta tills all data laddats (331,000+ rader)

#### 3️⃣ Spara om filen

**I Excel:**

```
Arkiv (File)
  ↓
Spara som (Save As)
  ↓
Välj destination: 
  /Users/jesper.andersson/devprojects/node/ShareofwalletApp/data/HybridPlattforms/
  ↓
Filnamn: Sales-2025.xlsx
  ↓
Format: Excel-arbetsbok (.xlsx)
  ↓
[Spara]
```

**OBS:** 
- Spara till mappen `HybridPlattforms` (INTE `HybridPlattforms.broken`)
- Behåll filnamnet `Sales-2025.xlsx`
- Välj standardformat "Excel-arbetsbok"

#### 4️⃣ Verifiera
Efter att du sparat filen, kör:

```bash
cd /Users/jesper.andersson/devprojects/node/ShareofwalletApp
node scripts/check-excel.js
```

**Förväntat resultat:**
```
📊 Analyserar Excel-fil från HybridPlattforms: Sales-2025.xlsx

Antal ark: 1
Aktivt ark: Sheet1
Antal rader: 331359

=== ALLA KOLUMNNAMN ===
1. "Fakturans Bokföringsdatum"
...
13. "Under produktgrupp"
...
21. "MfrName"
...

✓ Under produktgrupp finns: true
✓ MfrName finns: true
```

#### 5️⃣ Konvertera till JSON
```bash
npm run convert
```

**Förväntat resultat:**
```
📊 Konverterar 2 datakällor...

🔄 Konverterar DigitalWorkplace...
   ✓ Sparad 2024: 1,154,197 rader
   ✓ Sparad 2025: 1,285,214 rader
   ✓ Sparad 2026: 21,145 rader

🔄 Konverterar HybridPlattforms...
   Läser Sales-2025.xlsx...
   ✓ 331,359 rader → 2025-Full
   ✓ Sparad 2025: 331,359 rader → sales-2025.json

✅ Alla datakällor konverterade!
```

#### 6️⃣ Starta appen
```bash
npm run dev
```

Öppna: http://localhost:5176/

**I appen:**
- Gå till kontrollpanelen
- Se "Datakällor"
- Båda checkboxar ska fungera:
  - ☑️ DigitalWorkplace (1.3M rader)
  - ☑️ HybridPlattforms (331k rader)

---

## 🔍 Teknisk förklaring

**Varför fungerar inte originalfilen?**

Filen har ett ovanligt Excel-format där:
- All text är "inline" i `xl/worksheets/sheet1.xml` (722 MB)
- Ingen `xl/sharedStrings.xml` fil finns
- XLSX.js förväntar sig sharedStrings för stora datafiler

**Vad händer när man sparar om?**

Excel skapar automatiskt:
- `xl/sharedStrings.xml` med alla unika textsträngar
- `xl/worksheets/sheet1.xml` med referenser till sharedStrings
- Detta är standardformatet som alla verktyg förväntar sig

**Går data förlorad?**

Nej! Ingen data ändras eller förloras. Endast filstrukturen optimeras.

---

## 🆘 Om du inte har Microsoft Excel

### Alternativ 1: LibreOffice Calc (Gratis)
1. Ladda ner från: https://www.libreoffice.org
2. Öppna filen i LibreOffice Calc
3. Fil → Spara som
4. Format: "Microsoft Excel 2007-365 (.xlsx)"
5. Spara till `data/HybridPlattforms/Sales-2025.xlsx`

### Alternativ 2: Numbers (macOS)
1. Öppna filen i Numbers
2. Fil → Exportera → Excel
3. Spara till `data/HybridPlattforms/Sales-2025.xlsx`

### Alternativ 3: Google Sheets
1. Ladda upp till Google Sheets
2. Fil → Ladda ner → Microsoft Excel (.xlsx)
3. Flytta filen till `data/HybridPlattforms/Sales-2025.xlsx`

**OBS:** Google Sheets kan ha problem med 331k+ rader (max 10M celler)

---

## 📞 Support

Om du stöter på problem:

1. **Fel vid öppning i Excel**
   - Filen kan vara för stor för ditt minne
   - Prova stänga andra program först
   - Excel kan behöva flera minuter att öppna filen

2. **"Filen kan inte sparas"**
   - Kontrollera att mappen `HybridPlattforms` finns
   - Kontrollera att du har skrivrättigheter
   - Prova spara till Skrivbordet först, flytta sedan

3. **Fortfarande inte läsbar efter save**
   - Verifiera att du sparade i standardformat (.xlsx)
   - Kolla filstorlek: Ny fil bör vara mindre än original
   - Kör `node scripts/check-excel.js` igen

4. **Excel kraschar**
   - Prova LibreOffice Calc istället
   - Eller använd Numbers på macOS

---

## ✅ Checklista

- [ ] Öppnat mappen i Finder
- [ ] Dubbelklickat på Sales-2025.xlsx
- [ ] Väntat tills Excel laddat klart
- [ ] Gått till Arkiv → Spara som
- [ ] Valt destination: `data/HybridPlattforms/`
- [ ] Filnamn: `Sales-2025.xlsx`
- [ ] Format: Excel-arbetsbok (.xlsx)
- [ ] Klickat Spara
- [ ] Kört `node scripts/check-excel.js`
- [ ] Filen läses OK (ingen varning)
- [ ] Kört `npm run convert`
- [ ] HybridPlattforms konverterades (331k+ rader)
- [ ] Kört `npm run dev`
- [ ] Appen visar båda datakällor

När alla är checkade: **🎉 Klart!**
