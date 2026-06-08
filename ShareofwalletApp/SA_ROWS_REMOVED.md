# ✅ S:a summeringsrader borttagna

## Problem
Excel-filerna innehöll en summeringsrad längst ner där alla fält hade värdet "S:a" (summa). Denna rad importerades och visades i filter, vilket var förvirrande.

## Exempel på S:a-rad
```
MfrName: S:a
CatLevel_Id4: S:a
UnderProduktgrupp: S:a
ProduktKategori: S:a
CustomerName: S:a
Artikelnr: S:a
... etc
```

## Lösning
Lade till filtrering i `scripts/convert-excel.js` som tar bort alla rader där `MfrName === 'S:a'`:

```javascript
// Filtrera bort summeringsrader (S:a)
const cleanedData = jsonData.filter(row => row.MfrName !== 'S:a');

if (cleanedData.length === 0) {
  console.log(`   ⚠️  Ingen data efter filtrering av S:a-rader i ${file}`);
  return;
}

console.log(`   ✓ Filtrerade bort ${jsonData.length - cleanedData.length} S:a-rader`);
```

## Resultat

### DigitalWorkplace
- **Före**: 1 285 214 rader (inkl. 12 S:a-rader)
- **Efter**: 1 285 202 rader (0 S:a-rader)
- **Produktkategorier**: HÅRDVARA (1 st)

### HybridPlattforms  
- **Före**: 331 361 rader (inkl. 4 S:a-rader)
- **Efter**: 331 357 rader (0 S:a-rader)
- **Produktkategorier**: HÅRDVARA, AVTAL, LICENS, KONSTJÄNST (4 st)

## Verifiering
```bash
npm run convert
```

Varje fil visar nu:
```
✓ Filtrerade bort 1 S:a-rader
✓ 95 453 rader → 2024-Apr
```

## Filter-påverkan
Nu visas inte längre "S:a" i:
- ✅ Produktkategori-filtret
- ✅ Produktgrupp-filtret
- ✅ Kategori-filtret
- ✅ Tillverkare-filtret
- ✅ Kund-filtret

## Datum: 2026-01-14
Status: ✅ LÖST
