# ✅ Produktkategori-filter tillagt

## Vad är det?
Ett nytt filter för att filtrera data på "Produkt kategori" från Excel-filen.

## Excel-kolumn
- **Namn i Excel**: `Produkt kategori`
- **Namn i JSON**: `ProduktKategori`

## Tillgängliga värden
Baserat på nuvarande data finns det 2 produktkategorier:
1. **S:a** - Sammanlagda värden/totaler
2. **HÅRDVARA** - Hårdvaruprodukter

## Funktionalitet

### Filter-gränssnitt
- Checkbox för varje produktkategori
- "Markera alla" / "Avmarkera alla" knapp
- "🗑️ Rensa" knapp när kategorier är valda
- Visar antal valda kategorier

### Filter-logik
Filtret fungerar tillsammans med andra filter:
- Om inga produktkategorier valda = ingen filtrering på detta fält
- Om några valda = visa endast data för valda produktkategorier
- Kombineras med kategori, tillverkare och produktgrupp-filter

## Implementerade filer

### scripts/convert-excel.js
```javascript
ProduktKategori: row['Produkt kategori']
```

### src/App.jsx
**State:**
```javascript
const [productCategories, setProductCategories] = useState([]);
const [selectedProductCategories, setSelectedProductCategories] = useState([]);
```

**Ladda unika värden:**
```javascript
const uniqueProductCategories = [...new Set(allRows.map(row => row.ProduktKategori))].filter(Boolean).sort();
setProductCategories(uniqueProductCategories);
```

**Filterlogik:**
```javascript
if (selectedProductCategories.length > 0) {
  filtered = filtered.filter(row => selectedProductCategories.includes(row.ProduktKategori));
}
```

**UI-funktioner:**
- `handleProductCategoryToggle(category)` - Välj/avmarkera
- `handleSelectAllProductCategories()` - Markera/avmarkera alla

## Placering i UI
Filtret är placerat efter:
1. Datakällor (DigitalWorkplace / HybridPlattforms)
2. Månader
3. Kategorier (CatLevel_Id4)
4. Tillverkare
5. Produktgrupper (Under produktgrupp)
6. **→ Produktkategori (NYTT)** ← här

## Användning
1. Välj år
2. Markera produktkategori (t.ex. endast "HÅRDVARA")
3. Välj övriga filter (kategorier, tillverkare etc.)
4. Data filtreras automatiskt

## Datum: 2026-01-14
Status: ✅ IMPLEMENTERAT
