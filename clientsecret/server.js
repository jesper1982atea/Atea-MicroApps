import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'

const app = express()
const PORT = process.env.PORT || 3001
const __dirname = path.dirname(fileURLToPath(import.meta.url))

app.use(cors())
app.use(express.json())

// Serve built frontend in production
app.use(express.static(path.join(__dirname, 'dist')))

app.post('/api/check', async (req, res) => {
  const { tenantId, clientId, clientSecret } = req.body

  if (!tenantId || !clientId || !clientSecret) {
    return res.status(400).json({ error: 'tenantId, clientId och clientSecret krävs.' })
  }

  // Step 1: Client credentials flow → get access token
  const tokenUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`
  let accessToken
  try {
    const tokenRes = await fetch(tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: clientId,
        client_secret: clientSecret,
        scope: 'https://graph.microsoft.com/.default',
      }),
    })
    const tokenData = await tokenRes.json()
    if (!tokenRes.ok || tokenData.error) {
      const desc = tokenData.error_description || tokenData.error || `HTTP ${tokenRes.status}`
      // Translate common AAD error codes to Swedish
      if (desc.includes('AADSTS7000222') || desc.includes('expired')) {
        return res.status(401).json({ authFailed: true, reason: 'Client secret har gått ut.' })
      }
      if (desc.includes('AADSTS70011') || desc.includes('invalid_client')) {
        return res.status(401).json({ authFailed: true, reason: 'Felaktig client secret eller client ID.' })
      }
      if (desc.includes('AADSTS90002') || desc.includes('tenant')) {
        return res.status(401).json({ authFailed: true, reason: 'Tenant hittades inte. Kontrollera Tenant ID.' })
      }
      return res.status(401).json({ authFailed: true, reason: desc.split('\r\n')[0] })
    }
    accessToken = tokenData.access_token
  } catch (err) {
    return res.status(502).json({ error: `Kunde inte nå Azure: ${err.message}` })
  }

  // Step 2: Look up app registration via Graph API to get credential expiry
  const graphUrl = `https://graph.microsoft.com/v1.0/applications?$filter=appId eq '${clientId}'&$select=displayName,appId,passwordCredentials`
  try {
    const graphRes = await fetch(graphUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    const graphData = await graphRes.json()

    if (!graphRes.ok || graphData.error) {
      // Graph worked (auth ok) but no read permission → return auth-ok without expiry
      return res.json({
        authOk: true,
        noGraphAccess: true,
        message: 'Inloggningen lyckades – client secret är giltig. Saknar Application.Read.All för att visa exakt utgångsdatum.',
      })
    }

    const apps = graphData.value || []
    if (apps.length === 0) {
      return res.json({
        authOk: true,
        noGraphAccess: true,
        message: 'Inloggningen lyckades – client secret är giltig. App-registreringen hittades inte via Graph (saknar troligen Application.Read.All).',
      })
    }

    const app = apps[0]
    const hint = clientSecret.trim().slice(0, 3)
    const credentials = (app.passwordCredentials || []).map((c) => ({
      ...c,
      isMatch: c.hint?.toLowerCase() === hint.toLowerCase(),
    }))

    return res.json({
      authOk: true,
      displayName: app.displayName,
      appId: app.appId,
      hint,
      credentials,
    })
  } catch (err) {
    return res.status(502).json({ error: `Graph API-fel: ${err.message}` })
  }
})

// Fallback to index.html for SPA routing in production
app.get('/{*path}', (_req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'))
})

app.listen(PORT, () => {
  console.log(`Backend körs på http://localhost:${PORT}`)
})
