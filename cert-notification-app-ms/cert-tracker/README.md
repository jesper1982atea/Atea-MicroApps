# Certifikat Hantering

React-app för att hantera och skicka påminnelser om utgående certifikat.

## Funktioner

- ✅ Visar svenska certifikat (atea.se / ateaonmicrosoft.com)
- ✅ Filtrera certifikat som löper ut inom 3 månader
- ✅ Statistik och gruppering per certifikattyp
- ✅ Expanderbara vyer för att se detaljer
- ✅ Email-funktion med MS Graph API
- ✅ Testläge för att skicka till en testadress

## Användning

### Alternativ 1: Kör lokalt med script (rekommenderat)

**Mac/Linux:**
```bash
./serve.sh
```

**Windows:**
```batch
serve.bat
```

Öppna sedan http://localhost:8080 i din webbläsare.

### Alternativ 2: Använd Python direkt

```bash
cd dist
python3 -m http.server 8080
```

### Alternativ 3: Använ Node.js

```bash
cd dist
npx serve
```

### Alternativ 4: Utvecklingsmiljö

```bash
npm install
npm run dev
```

## Skicka mail med MS Graph

1. Gå till [Graph Explorer](https://developer.microsoft.com/en-us/graph/graph-explorer)
2. Logga in med ditt Microsoft-konto
3. Testa endpoint: `POST /me/sendMail`
4. Kopiera Access Token från Graph Explorer
5. Klistra in i appen

**Permissions som behövs:**
- `Mail.Send`

## Testläge

- Aktivera "Testläge" för att skicka alla mail till en testadress
- Standard: `emil.abrink@atea.se`
- Mailet märks med `[TEST]` och visar originaladress

## Bygga för distribution

```bash
npm run build
```

Filerna hamnar i `dist/` mappen.

## Teknisk stack

- React 18
- Vite
- XLSX (SheetJS) för Excel-läsning
- MS Graph API för mail
