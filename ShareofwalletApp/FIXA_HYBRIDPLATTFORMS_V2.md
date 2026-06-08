# 🔧 HybridPlattforms - Excel-fil fungerNAR INTE

## Problem identifierat

Filen `Sales-2025.xlsx` sparad från Excel **innehåller 331,359 rader data** men XLSX.js kan INTE läsa den.

**Orsak:** Excel sparade med moderna extensions (`x15`, `xr`, `xr10`) som XLSX.js inte stödjer.

---

## ✅ LÖSNING: Spara som "kompatibel" Excel-fil

### Metod 1: Via Excel 97-2003 format (REKOMMENDERAT)

1. **Öppna filen i Excel:**
   ```
   data/HybridPlattforms/Sales-2025.xlsx
   ```

2. **Spara som .xls:**
   - Arkiv → Spara som
   - Format: **"Excel 97-2003-arbetsbok (.xls)"**
   - Filnamn: `Sales-2025-temp.xls`
   - Spara

3. **Öppna .xls-filen:**
   - Dubbelklicka på `Sales-2025-temp.xls`
   
4. **Spara som .xlsx igen:**
   - Arkiv → Spara som
   - Destination: `data/HybridPlattforms/`
   - Filnamn: `Sales-2025.xlsx`
   - Format: **"Excel-arbetsbok (.xlsx)"**
   - Spara (skriv över gammal fil)

5. **Ta bort temp-filen:**
   ```bash
   rm data/HybridPlattforms/Sales-2025-temp.xls
   ```

6. **Konvertera:**
   ```bash
   npm run convert
   ```

---

### Metod 2: Exportera till CSV först

Om Metod 1 inte fungerar:

1. **Öppna filen i Excel**

2. **Exportera till CSV:**
   - Arkiv → Spara som
   - Format: **"CSV UTF-8 (Kommaavgränsad) (.csv)"**
   - Filnamn: `Sales-2025.csv`

3. **Öppna CSV-filen** (bläddra igenom för att kontrollera data)

4. **Spara som Excel:**
   - Arkiv → Spara som
   - Format: **"Excel-arbetsbok (.xlsx)"**
   - Filnamn: `Sales-2025.xlsx` 
   - Destination: `data/HybridPlattforms/`

5. **Konvertera:**
   ```bash
   npm run convert
   ```

---

### Metod 3: Använd LibreOffice Calc

Om du inte har Excel eller om Excel fortsätter skapa inkompatibla filer:

1. **Ladda ner LibreOffice:** https://www.libreoffice.org

2. **Öppna filen i LibreOffice Calc:**
   ```
   data/HybridPlattforms/Sales-2025.xlsx
   ```

3. **Spara som Excel:**
   - Fil → Spara som
   - Filtyp: **"Microsoft Excel 2007-365 (.xlsx)"**
   - Filnamn: `Sales-2025.xlsx`
   - Destination: `data/HybridPlattforms/`
   - [x] Automatic file name extension
   - Spara

4. **Konvertera:**
   ```bash
   npm run convert
   ```

---

## 🔍 Verifiering

Efter att du sparat om filen, testa:

```bash
npm run check-excel
```

**Förväntat resultat:**

```
📊 Analyserar Excel-fil från HybridPlattforms: Sales-2025.xlsx

Antal ark: 1
Aktivt ark: Sheet1
Antal rader: 331359    ← Ska INTE vara 0!

=== ALLA KOLUMNNAMN ===
1. "Fakturans Bokföringsdatum"
...
13. "Under produktgrupp"     ← Ska finnas!
...
21. "MfrName"
...

✓ MfrName finns: true
✓ Under produktgrupp finns: true
✓ Antal unika produktgrupper: XX
```

**Om fortfarande 0 rader:**
- Prova Metod 2 (CSV-export)
- Eller Metod 3 (LibreOffice)

---

## 📊 Efter lyckad konvertering

```bash
npm run convert
```

**Resultat:**

```
🔄 Konverterar HybridPlattforms...
   Läser Sales-2025.xlsx...
   ✓ 331,359 rader → 2025-Full    ← Ska INTE vara 0!
   ✓ Sparad 2025: 331,359 rader
✅ HybridPlattforms konverterad!
```

**I appen:**
- ✅ DigitalWorkplace: 1.3M rader
- ✅ HybridPlattforms: 331k rader
- ✅ **Totalt: ~2.8M rader**

---

## ❓ Varför händer detta?

**Excel 2016+ sparar med moderna extensions:**
- `x15` (Excel 2010/11 main)
- `xr` (Excel 2014 revision)  
- `xr10` (Excel 2016 revision10)

**XLSX.js stöder:**
- Standardformat utan extensions
- Äldre Excel 2007-format

**Lösningen:**
- Konvertera genom äldre format (.xls) tvingar Excel att strippa extensions
- LibreOffice sparar alltid i standardformat
- CSV → Excel skapar ren fil

---

## 🆘 Support

**Filen har 331k+ rader - verifiera:**
```bash
node scripts/parse-hybrid-manual.js
```

**Ska visa:**
```
✓ Antal <row> element: 331359
```

Om detta visar 331k rader men XLSX.js fortfarande läser 0:
→ **Använd Metod 2 (CSV) eller Metod 3 (LibreOffice)**

---

## Snabbguide

```bash
# 1. Prova läsa filen
npm run check-excel

# 2. Om 0 rader → Öppna i Excel och spara om via .xls-format

# 3. Kontrollera igen
npm run check-excel

# 4. Om rader visas → Konvertera
npm run convert

# 5. Starta appen
npm run dev
```

**🎯 Mål: Se "331,359 rader" istället för "0 rader"**
