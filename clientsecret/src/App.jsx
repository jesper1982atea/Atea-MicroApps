import { useState } from 'react'
import { formatDistanceToNow, format, isPast, differenceInDays } from 'date-fns'
import { sv } from 'date-fns/locale'
import './App.css'

function StatusBadge({ date }) {
  const expired = isPast(date)
  const days = differenceInDays(date, new Date())
  if (expired) return <span className="badge expired">Utgången {format(date, 'yyyy-MM-dd')}</span>
  if (days <= 30) return <span className="badge warning">Utgår {format(date, 'yyyy-MM-dd')} ({days} dagar kvar)</span>
  return <span className="badge valid">Giltig – utgår {format(date, 'yyyy-MM-dd')}</span>
}

export default function App() {
  const [tenantId, setTenantId] = useState('')
  const [clientId, setClientId] = useState('')
  const [clientSecret, setClientSecret] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  async function handleCheck(e) {
    e.preventDefault()
    setError(null)
    setResult(null)
    setLoading(true)
    try {
      const res = await fetch('/api/azure-app-secret/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: tenantId.trim(),
          clientId: clientId.trim(),
          clientSecret: clientSecret.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.reason || data.error || `HTTP ${res.status}`)
      }
      if (data.authFailed) {
        throw new Error(data.reason)
      }
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const matchedCred = result?.credentials?.find((c) => c.isMatch)
  const otherCreds = result?.credentials?.filter((c) => !c.isMatch) || []

  return (
    <div className="container">
      <header>
        <h1>🔑 Client Secret Expiry Checker</h1>
        <p className="subtitle">
          Kontrollera giltighetstiden för en Azure AD client secret med hjälp av Tenant ID, Client ID och Client Secret.
        </p>
      </header>

      <form onSubmit={handleCheck} className="form">
        <div className="field">
          <label htmlFor="tenantId">Tenant ID</label>
          <input
            id="tenantId"
            type="text"
            placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            value={tenantId}
            onChange={(e) => setTenantId(e.target.value)}
            required
            spellCheck={false}
          />
        </div>

        <div className="field">
          <label htmlFor="clientId">Client ID (Application ID)</label>
          <input
            id="clientId"
            type="text"
            placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            required
            spellCheck={false}
          />
        </div>

        <div className="field">
          <label htmlFor="secret">Client Secret</label>
          <input
            id="secret"
            type="password"
            placeholder="Klistra in client secret-värdet"
            value={clientSecret}
            onChange={(e) => setClientSecret(e.target.value)}
            required
            spellCheck={false}
          />
          <span className="hint-text">
            Skickas till backend enbart för autentisering mot Azure och för hint-matchning (3 första tecken). Lagras aldrig.
          </span>
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Kontrollerar…' : 'Kontrollera giltighetstid'}
        </button>
      </form>

      {error && (
        <div className="error-box">
          <strong>Fel:</strong> {error}
        </div>
      )}

      {result?.noGraphAccess && (
        <div className="info-box">
          <span className="badge valid" style={{ marginBottom: 8, display: 'inline-block' }}>✓ Autentisering lyckades</span>
          <p>{result.message}</p>
          <p className="hint-text" style={{ marginTop: 8 }}>
            Tilldela <code>Application.Read.All</code> (app-behörighet) till applikationen för att se exakt utgångsdatum.
          </p>
        </div>
      )}

      {result && !result.noGraphAccess && (
        <div className="results">
          <div className="app-header-card">
            <div>
              <div className="app-name">{result.displayName}</div>
              <div className="app-id">App ID: {result.appId}</div>
            </div>
            <span className="badge valid">✓ Autentisering lyckades</span>
          </div>

          {matchedCred ? (
            <div className="result-card highlight">
              <div className="result-header">
                <div>
                  <span className="match-label">Matchad secret</span>
                  <span className="app-name" style={{ fontSize: '1rem' }}>{matchedCred.displayName || '(inget namn)'}</span>
                </div>
                <StatusBadge date={new Date(matchedCred.endDateTime)} />
              </div>
              <div className="result-body">
                <div className="detail">
                  <span className="label">Utgångsdatum</span>
                  <span className="expiry-date">{format(new Date(matchedCred.endDateTime), 'yyyy-MM-dd HH:mm')}</span>
                </div>
                <div className="detail">
                  <span className="label">Tid kvar / sedan</span>
                  <span>{formatDistanceToNow(new Date(matchedCred.endDateTime), { addSuffix: true, locale: sv })}</span>
                </div>
                <div className="detail">
                  <span className="label">Skapad</span>
                  <span>{format(new Date(matchedCred.startDateTime), 'yyyy-MM-dd')}</span>
                </div>
                <div className="detail">
                  <span className="label">Hint</span>
                  <span className="expiry-date">{matchedCred.hint}…</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="no-results">
              Ingen credential matchade hint <code>{result.hint}</code>. Appen verifierades men den specifika secredet hittades inte (kanske redan borttagen).
            </div>
          )}

          {otherCreds.length > 0 && (
            <>
              <h2 className="other-title">Övriga credentials på samma app</h2>
              {otherCreds.map((cred, i) => (
                <div key={i} className="result-card">
                  <div className="result-header">
                    <div>
                      <span className="app-name" style={{ fontSize: '0.95rem' }}>{cred.displayName || '(inget namn)'}</span>
                      <span className="app-id">Hint: {cred.hint}…</span>
                    </div>
                    <StatusBadge date={new Date(cred.endDateTime)} />
                  </div>
                  <div className="result-body">
                    <div className="detail">
                      <span className="label">Utgångsdatum</span>
                      <span className="expiry-date">{format(new Date(cred.endDateTime), 'yyyy-MM-dd HH:mm')}</span>
                    </div>
                    <div className="detail">
                      <span className="label">Tid kvar / sedan</span>
                      <span>{formatDistanceToNow(new Date(cred.endDateTime), { addSuffix: true, locale: sv })}</span>
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      <footer>
        <p>Credentials skickas till den lokala backend-servern som autentiserar mot Azure AD. Inget lagras.</p>
      </footer>
    </div>
  )
}
