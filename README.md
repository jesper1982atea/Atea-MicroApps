# Atea MicroApps

Intern plattform för enhetshantering — samlar Apple (ABM/ASM), Microsoft (Intune, Graph) och Cisco-integrationer i en gemensam dashboard.

## Kom igång efter `git clone`

### 1. Installera beroenden

```bash
npm install
```

### 2. Skapa `.env`

```bash
cp .env.example .env
```

Öppna `.env` och fyll i riktiga värden:

| Variabel | Beskrivning |
|---|---|
| `GSX_API_KEY` | API-nyckel för Apple GSX-proxyn (`api.flexvalg.dk`) |

### 3. Skapa `config/`-mappen

```bash
mkdir -p config
```

`config/`-mappen skapas automatiskt och hanteras via Admin-appen i UI:t. Ingenting i denna mapp committas till git.

### 4. Starta servern

```bash
npm start          # Produktion
npm run dev        # Utveckling med auto-restart
```

Öppna sedan [http://localhost:3002](http://localhost:3002)

---

## Konfiguration av appar

Alla credentials konfigureras via **Admin**-appen i UI:t (`/app/admin/`). Filerna sparas lokalt i `config/` och är alltid gitignorerade.

### Microsoft Intune

Kräver en Azure App Registration med rätt Graph-behörigheter. Se `config/intune-credentials.example.json` för struktur.

| Fält | Beskrivning |
|---|---|
| `tenantId` | Azure AD Tenant ID |
| `clientId` | App Registration Client ID |
| `clientSecret` | Client Secret |

### Apple Business Manager / School Manager (ABM/ASM)

Kräver ett Apple-klientcertifikat (ES256). Se `config/abm-credentials.example.json` för struktur.

| Fält | Beskrivning |
|---|---|
| `clientId` | Apple Client ID |
| `mode` | `"business"` eller `"school"` |
| `privateKey` | EC-privat nyckel (PEM-format) |
| `keyId` | Key ID från Apple |

### Microsoft Graph

Graph-token konfigureras direkt i Admin-appen. Tokenet lagras **enbart i minnet** och nollställs vid omstart — ingen persisting.

---

## Appöversikt

| App | URL | Beskrivning |
|---|---|---|
| Admin | `/app/admin/` | Inställningar och token-hantering |
| Apple GSX | `/app/gsx/` | Enhetssökning mot Apple GSX |
| Apple ABM/ASM | `/app/abm/` | Enhetshantering mot Apple Business/School Manager |
| Intune | `/app/intune/` | Microsoft Intune-integration |
| Graph User Export | `/app/graph-user-export/` | Exportera användare från Microsoft Graph |
| Azure App Secret | `/app/azure-app-secret/` | Hantera Azure App Registration secrets |
| Apple Pricelist | `/app/apple-pricelist/` | Apple-prislista |
| Apple Sales | `/app/apple-sales/` | Försäljningsdata |
| Skolutrullning | `/app/skolutrullning/` | Hantera skolutrullning |
| Cisco News | `/app/cisco-news/` | Cisco-nyheter |
| Go IT Loop | `/app/go-it-loop/` | GSX-dataflöde |
| Cert Notification | `/app/cert-notification/` | Certifikatsnotifieringar |

---

## Bygga binär (valfritt)

Projektet kan paketeras som en fristående körbar fil utan att Node.js behöver vara installerat.

```bash
npm run build        # Interaktiv — välj appar, bygg React, paketetera
npm run build:mac    # Paketetera för macOS (ARM64 + x64)
npm run build:all    # Paketetera för macOS ARM64, macOS x64 och Windows
```

Binärerna hamnar i `dist/`.

> **OBS:** Skapa en `.env`-fil bredvid den körbara binären på målmaskinen.

---

## Säkerhet

- Alla credentials lagras i `config/` som är **gitignorerat**
- GSX API-nyckeln läses från `.env` — committa aldrig `.env`
- Graph-token lagras **enbart i minnet** — försvinner vid omstart
- Applikationen förutsätter ett **betrodd lokalt nätverk** — exponera inte mot internet
