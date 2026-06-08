import { useState, useEffect } from 'react'
import * as XLSX from 'xlsx'

const DEFAULT_DOMAINS = ['atea.se', 'ateaonmicrosoft.com']
const LS_DOMAINS_KEY  = 'cert_email_domains'

function loadSavedDomains() {
  try {
    const saved = localStorage.getItem(LS_DOMAINS_KEY)
    if (saved) {
      const arr = JSON.parse(saved)
      if (Array.isArray(arr)) return arr
    }
  } catch {}
  return DEFAULT_DOMAINS
}

function App() {
  const [expiringCerts, setExpiringCerts]   = useState([])
  const [nextCerts, setNextCerts]           = useState([])
  const [groupedCerts, setGroupedCerts]     = useState({})
  const [stats, setStats]                   = useState({ total: 0, expiring: 0, valid: 0 })
  const [error, setError]                   = useState(null)
  const [loading, setLoading]               = useState(true)
  const [tokenStatus, setTokenStatus]       = useState({ hasToken: false, setAt: null, loading: true })
  const [emailTemplate, setEmailTemplate]   = useState(
    'Hej {name},\n\nDitt certifikat "{cert}" löper ut den {date} (om {days} dagar).\n\nVänligen förnya ditt certifikat i tid.\n\nMed vänlig hälsning'
  )
  const [sendingEmails, setSendingEmails]   = useState(false)
  const [emailStatus, setEmailStatus]       = useState('')
  const [testMode, setTestMode]             = useState(true)
  const [testEmail, setTestEmail]           = useState('emil.abrink@atea.se')
  const [expandedCerts, setExpandedCerts]   = useState({})

  // ── Email domain filter ───────────────────────────────────────────────────
  const [emailDomains, setEmailDomains]     = useState(loadSavedDomains)
  const [newDomainInput, setNewDomainInput] = useState('')

  // ── Raw sheet data (so we can re-filter without re-uploading) ─────────────
  const [rawJsonData, setRawJsonData]       = useState(null)

  // Fetch Graph token status
  useEffect(() => {
    fetch('/api/graph/token/status')
      .then(r => r.json())
      .then(data => setTokenStatus({ hasToken: data.hasToken, setAt: data.setAt, loading: false }))
      .catch(() => setTokenStatus({ hasToken: false, setAt: null, loading: false }))
  }, [])

  // Re-filter whenever raw data OR domain list changes
  useEffect(() => {
    if (rawJsonData) {
      const { expiring, next, grouped, statistics } = parseExcelData(rawJsonData, emailDomains)
      setExpiringCerts(expiring)
      setNextCerts(next)
      setGroupedCerts(grouped)
      setStats(statistics)
    }
  }, [rawJsonData, emailDomains])

  // ── Domain filter helpers ─────────────────────────────────────────────────
  function isAllowedEmail(email, domains) {
    if (!email) return false
    // Empty domain list = include all emails that have a value
    if (!domains || domains.length === 0) return true
    const lc = email.toLowerCase()
    return domains.some(d => lc.includes(d.toLowerCase()))
  }

  function addDomain() {
    const trimmed = newDomainInput.trim().toLowerCase()
    if (!trimmed || emailDomains.includes(trimmed)) { setNewDomainInput(''); return }
    const next = [...emailDomains, trimmed]
    setEmailDomains(next)
    try { localStorage.setItem(LS_DOMAINS_KEY, JSON.stringify(next)) } catch {}
    setNewDomainInput('')
  }

  function removeDomain(d) {
    const next = emailDomains.filter(x => x !== d)
    setEmailDomains(next)
    try { localStorage.setItem(LS_DOMAINS_KEY, JSON.stringify(next)) } catch {}
  }

  function resetDomains() {
    setEmailDomains(DEFAULT_DOMAINS)
    try { localStorage.setItem(LS_DOMAINS_KEY, JSON.stringify(DEFAULT_DOMAINS)) } catch {}
  }

  // ── Load default Excel from public folder ─────────────────────────────────
  const loadExcelFile = async () => {
    try {
      setLoading(true)
      let arrayBuffer
      try {
        const response = await fetch('/Cert januari 2026 (1).xls')
        arrayBuffer = await response.arrayBuffer()
      } catch {
        try {
          const response = await fetch('./Cert januari 2026 (1).xls')
          arrayBuffer = await response.arrayBuffer()
        } catch {
          throw new Error('Kunde inte ladda Excel-filen. Vänligen ladda upp filen manuellt.')
        }
      }
      const data = new Uint8Array(arrayBuffer)
      const workbook = XLSX.read(data, { type: 'array' })
      const sheetName = workbook.SheetNames[0]
      const worksheet = workbook.Sheets[sheetName]
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })
      setRawJsonData(jsonData)
      setError(null)
    } catch (err) {
      setError('Kunde inte ladda Excel-filen automatiskt. Ladda upp filen manuellt nedan.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadExcelFile() }, [])

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setLoading(true)
    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target.result)
        const workbook = XLSX.read(data, { type: 'array' })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })
        setRawJsonData(jsonData)
        setError(null)
      } catch (err) {
        setError('Fel vid läsning av Excel-filen: ' + err.message)
      } finally {
        setLoading(false)
      }
    }
    reader.readAsArrayBuffer(file)
  }

  const parseExcelData = (data, domains) => {
    if (!data || data.length < 2) return { expiring: [], next: [], grouped: {}, statistics: { total: 0, expiring: 0, valid: 0 } }

    const headers         = data[0]
    const firstNameIndex  = headers.findIndex(h => h && h.toString().toLowerCase().includes('firstname'))
    const lastNameIndex   = headers.findIndex(h => h && h.toString().toLowerCase().includes('lastname'))
    const expirationIndex = headers.findIndex(h => h && h.toString().toLowerCase().includes('expiration'))
    const trainingIndex   = headers.findIndex(h => h && h.toString().toLowerCase().includes('trainingtitle'))
    const corpEmailIndex  = headers.findIndex(h => h && h.toString().toLowerCase().includes('corpemail'))

    if (expirationIndex === -1) {
      console.error('ExpirationDate column not found')
      return { expiring: [], next: [], grouped: {}, statistics: { total: 0, expiring: 0, valid: 0 } }
    }

    const today = new Date(); today.setHours(0, 0, 0, 0)
    const threeMonthsFromNow = new Date()
    threeMonthsFromNow.setMonth(today.getMonth() + 3)

    const expiring = [], future = [], grouped = {}
    let totalCerts = 0, validCerts = 0

    for (let i = 1; i < data.length; i++) {
      const row = data[i]
      if (!row || row.length === 0) continue

      const corpEmail = corpEmailIndex !== -1 ? row[corpEmailIndex] : ''
      if (!isAllowedEmail(corpEmail, domains)) continue

      const firstName = firstNameIndex !== -1 ? row[firstNameIndex] : ''
      const lastName  = lastNameIndex  !== -1 ? row[lastNameIndex]  : ''
      const name = `${firstName} ${lastName}`.trim()
      if (!name) continue

      const dateValue    = row[expirationIndex]
      const trainingTitle = trainingIndex !== -1 ? row[trainingIndex] : 'Certifikat'
      totalCerts++
      if (!dateValue) continue

      let certDate = null
      if (typeof dateValue === 'number') {
        certDate = XLSX.SSF.parse_date_code(dateValue)
        certDate = new Date(certDate.y, certDate.m - 1, certDate.d)
      } else if (typeof dateValue === 'string') {
        certDate = new Date(dateValue)
      } else if (dateValue instanceof Date) {
        certDate = dateValue
      }

      if (certDate && !isNaN(certDate.getTime())) {
        const daysUntilExpiry = Math.ceil((certDate - today) / (1000 * 60 * 60 * 24))
        const cert = { name, email: corpEmail || '', certType: trainingTitle || 'Certifikat', expiryDate: certDate, daysUntilExpiry }

        if (!grouped[trainingTitle]) grouped[trainingTitle] = { total: 0, expiring: 0, certs: [], allCerts: [] }
        grouped[trainingTitle].total++
        grouped[trainingTitle].allCerts.push(cert)

        if (certDate >= today) {
          validCerts++
          if (certDate <= threeMonthsFromNow) {
            expiring.push(cert)
            grouped[trainingTitle].expiring++
            grouped[trainingTitle].certs.push(cert)
          } else {
            future.push(cert)
          }
        }
      }
    }

    expiring.sort((a, b) => a.expiryDate - b.expiryDate)
    future.sort((a, b) => a.expiryDate - b.expiryDate)
    console.log('Found expiring:', expiring.length, 'Found future:', future.length)
    return { expiring, next: future.slice(0, 10), grouped, statistics: { total: totalCerts, expiring: expiring.length, valid: validCerts } }
  }

  const formatDate = (date) => date.toLocaleDateString('sv-SE')

  const toggleCertType = (certType) => {
    setExpandedCerts(prev => ({ ...prev, [certType]: !prev[certType] }))
  }

  const sendEmails = async () => {
    if (!tokenStatus.hasToken) { setEmailStatus('Fel: Inget Graph-token konfigurerat. Gå till Inställningar och lägg in tokenet.'); return }
    if (expiringCerts.length === 0) { setEmailStatus('Inga certifikat att skicka mail för'); return }
    if (testMode && !testEmail) { setEmailStatus('Fel: Ange en test-email adress'); return }

    setSendingEmails(true); setEmailStatus('Skickar mail...')
    let successCount = 0, failCount = 0

    for (const cert of expiringCerts) {
      if (!cert.email && !testMode) { failCount++; continue }
      const recipientEmail = testMode ? testEmail : cert.email
      const emailBody = emailTemplate.replace('{name}', cert.name).replace('{cert}', cert.certType).replace('{date}', formatDate(cert.expiryDate)).replace('{days}', cert.daysUntilExpiry)
      const testPrefix = testMode ? '[TEST] ' : ''
      const testNote = testMode ? `\n\n--- TESTMAIL ---\nOriginalmottagare: ${cert.email}\n` : ''
      try {
        const response = await fetch('/api/graph/sendmail', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ to: recipientEmail, subject: `${testPrefix}Viktigt: Ditt certifikat ${cert.certType} löper snart ut`, body: emailBody + testNote, bodyType: 'Text' })
        })
        const data = await response.json().catch(() => ({}))
        if (response.ok && data.ok) { successCount++ } else { failCount++; console.error('Failed to send email to', recipientEmail, data.error) }
      } catch (err) { failCount++; console.error('Error sending email:', err) }
    }

    setSendingEmails(false)
    const modeText = testMode ? ` (Testläge - alla mail till ${testEmail})` : ''
    setEmailStatus(`Klart! Skickade ${successCount} mail. ${failCount} misslyckades.${modeText}`)
  }

  return (
    <div className="app">

      {/* ── Upload section ── */}
      <div className="upload-section">
        <h2>Ladda upp Excel-fil</h2>
        <input type="file" accept=".xls,.xlsx" onChange={handleFileUpload} />
      </div>

      {/* ── Domain filter settings ── */}
      <div className="upload-section" style={{ textAlign: 'left' }}>
        <h2 style={{ marginBottom: 8 }}>🔍 E-postfilter</h2>
        <p style={{ fontSize: '0.85rem', color: 'var(--muted)', marginBottom: 14, lineHeight: 1.5 }}>
          Filtrera certifikat baserat på e-postdomän eller adressdelar.
          {emailDomains.length === 0
            ? ' Tomt filter = alla e-postadresser visas.'
            : ` Visar bara adresser som innehåller ett av dessa värden.`}
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {emailDomains.map(d => (
            <span key={d} style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'rgba(0,138,0,0.08)', border: '1px solid rgba(0,138,0,0.25)',
              borderRadius: 99, padding: '4px 10px 4px 12px', fontSize: '0.83rem',
              color: 'var(--primary)', fontWeight: 500
            }}>
              {d}
              <button onClick={() => removeDomain(d)} title={`Ta bort ${d}`} style={{
                background: 'none', border: 'none', cursor: 'pointer', padding: '0 2px',
                fontSize: '0.9rem', color: 'var(--danger)', lineHeight: 1, display: 'flex', alignItems: 'center'
              }}>✕</button>
            </span>
          ))}
          {emailDomains.length === 0 && (
            <span style={{ fontSize: '0.83rem', color: 'var(--muted)', fontStyle: 'italic' }}>
              Inga filter – alla e-postadresser inkluderas
            </span>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            value={newDomainInput}
            onChange={e => setNewDomainInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addDomain()}
            placeholder="t.ex. atea.no eller @contoso.com"
            className="token-input"
            style={{ maxWidth: 280, margin: 0 }}
          />
          <button onClick={addDomain} className="send-button" style={{ padding: '8px 18px', fontSize: '0.85rem' }}>
            + Lägg till
          </button>
          {JSON.stringify(emailDomains) !== JSON.stringify(DEFAULT_DOMAINS) && (
            <button onClick={resetDomains} style={{
              background: 'none', border: '1px solid var(--border)', borderRadius: 6,
              padding: '8px 14px', fontSize: '0.82rem', color: 'var(--muted)', cursor: 'pointer'
            }}>
              Återställ standard
            </button>
          )}
        </div>
      </div>

      {loading && <div className="no-data">Läser Excel-fil...</div>}
      {error   && <div className="error">{error}</div>}

      {!loading && !error && expiringCerts.length === 0 && nextCerts.length === 0 && Object.keys(groupedCerts).length === 0 && (
        <div className="no-data">Ladda upp en Excel-fil för att visa certifikat.</div>
      )}

      {(expiringCerts.length > 0 || nextCerts.length > 0 || Object.keys(groupedCerts).length > 0) && (
        <>
          <div className="stats-section">
            <div className="stat-card">
              <h3>Totalt antal certifikat</h3>
              <div className="stat-number">{stats.total}</div>
            </div>
            <div className="stat-card warning">
              <h3>Löper ut inom 3 mån</h3>
              <div className="stat-number">{stats.expiring}</div>
            </div>
            <div className="stat-card success">
              <h3>Giltiga certifikat</h3>
              <div className="stat-number">{stats.valid}</div>
            </div>
          </div>

          {Object.keys(groupedCerts).length > 0 && (
            <div className="cert-table">
              <h2>Certifikat per typ</h2>
              <table>
                <thead>
                  <tr>
                    <th style={{ width: '50px' }}></th>
                    <th>Certifikat typ</th>
                    <th>Totalt</th>
                    <th>Löper ut inom 3 mån</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(groupedCerts)
                    .sort((a, b) => b[1].expiring - a[1].expiring)
                    .map(([certType, data]) => (
                      <>
                        <tr key={certType} onClick={() => toggleCertType(certType)} className="expandable-row">
                          <td><span className="expand-icon">{expandedCerts[certType] ? '▼' : '▶'}</span></td>
                          <td>{certType}</td>
                          <td>{data.total}</td>
                          <td className={data.expiring > 0 ? 'expiring-soon' : ''}>{data.expiring}</td>
                        </tr>
                        {expandedCerts[certType] && data.allCerts.length > 0 && (
                          <tr key={`${certType}-details`} className="expanded-details">
                            <td colSpan="4">
                              <div className="cert-details">
                                <table className="details-table">
                                  <thead>
                                    <tr><th>Namn</th><th>Email</th><th>Utgångsdatum</th><th>Dagar kvar</th></tr>
                                  </thead>
                                  <tbody>
                                    {data.allCerts
                                      .sort((a, b) => {
                                        const ae = a.daysUntilExpiry >= 0 && a.daysUntilExpiry <= 90
                                        const be = b.daysUntilExpiry >= 0 && b.daysUntilExpiry <= 90
                                        if (ae && !be) return -1; if (!ae && be) return 1
                                        return a.expiryDate - b.expiryDate
                                      })
                                      .map((cert, idx) => {
                                        const isExp = cert.daysUntilExpiry >= 0 && cert.daysUntilExpiry <= 90
                                        return (
                                          <tr key={idx} className={isExp ? 'expiring-row' : ''}>
                                            <td>{cert.name}</td>
                                            <td>{cert.email}</td>
                                            <td className={isExp ? 'expiring-soon' : ''}>{formatDate(cert.expiryDate)}</td>
                                            <td className={isExp ? 'expiring-soon' : ''}>{cert.daysUntilExpiry} dagar</td>
                                          </tr>
                                        )
                                      })}
                                  </tbody>
                                </table>
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {expiringCerts.length > 0 && (
            <>
              <div className="cert-table">
                <h2>⚠️ Certifikat som löper ut inom 3 månader</h2>
                <table>
                  <thead>
                    <tr>
                      <th>Namn</th><th>Email</th><th>Certifikat</th><th>Utgångsdatum</th><th>Dagar kvar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expiringCerts.map((cert, index) => (
                      <tr key={index}>
                        <td>{cert.name}</td>
                        <td>{cert.email}</td>
                        <td>{cert.certType}</td>
                        <td className="expiring-soon">{formatDate(cert.expiryDate)}</td>
                        <td className="expiring-soon">{cert.daysUntilExpiry} dagar</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="email-section">
                <h2>Skicka mail till alla</h2>
                <div className="form-group">
                  {tokenStatus.loading ? (
                    <div style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>Kontrollerar Graph-token...</div>
                  ) : tokenStatus.hasToken ? (
                    <div className="success-message" style={{ marginBottom: 0 }}>
                      ✓ Graph-token konfigurerat i{' '}
                      <a href="/app/admin/" style={{ color: 'var(--primary)', fontWeight: 600 }}>Inställningar</a>
                      {tokenStatus.setAt && (
                        <span style={{ color: 'var(--muted)', fontSize: '0.82rem', marginLeft: 8 }}>
                          (angavs {new Date(tokenStatus.setAt).toLocaleTimeString('sv-SE')})
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="error" style={{ marginBottom: 0 }}>
                      ✗ Inget Graph-token konfigurerat.{' '}
                      <a href="/app/admin/" style={{ color: 'var(--danger)', fontWeight: 600 }}>
                        Gå till Inställningar → Graph Explorer Token
                      </a>{' '}
                      för att lägga in tokenet.
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label>
                    <input type="checkbox" checked={testMode} onChange={(e) => setTestMode(e.target.checked)} style={{ marginRight: '8px' }} />
                    Testläge (skicka alla mail till en testadress)
                  </label>
                </div>
                {testMode && (
                  <div className="form-group">
                    <label>Test email adress:</label>
                    <input type="email" value={testEmail} onChange={(e) => setTestEmail(e.target.value)} placeholder="emil.abrink@atea.se" className="token-input" />
                  </div>
                )}
                <div className="form-group">
                  <label>Mail mall:</label>
                  <textarea value={emailTemplate} onChange={(e) => setEmailTemplate(e.target.value)} rows="6" className="email-template" />
                  <small>Använd: {'{name}'}, {'{cert}'}, {'{date}'}, {'{days}'}</small>
                </div>
                <button onClick={sendEmails} disabled={sendingEmails || !tokenStatus.hasToken} className="send-button">
                  {sendingEmails ? 'Skickar...' : testMode ? `Skicka testmail (${expiringCerts.length} mail till ${testEmail})` : `Skicka mail till ${expiringCerts.length} personer`}
                </button>
                {emailStatus && (
                  <div className={emailStatus.includes('Fel') ? 'error' : 'success-message'}>{emailStatus}</div>
                )}
              </div>
            </>
          )}

          {expiringCerts.length === 0 && nextCerts.length > 0 && (
            <div className="cert-table">
              <h2>✅ Inga certifikat löper ut inom 3 månader</h2>
              <h3>Närmast att löpa ut:</h3>
              <table>
                <thead>
                  <tr><th>Namn</th><th>Email</th><th>Certifikat</th><th>Utgångsdatum</th><th>Dagar kvar</th></tr>
                </thead>
                <tbody>
                  {nextCerts.map((cert, index) => (
                    <tr key={index}>
                      <td>{cert.name}</td><td>{cert.email}</td><td>{cert.certType}</td>
                      <td>{formatDate(cert.expiryDate)}</td><td>{cert.daysUntilExpiry} dagar</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {expiringCerts.length === 0 && nextCerts.length === 0 && (
            <div className="no-data">Inga certifikat hittades.</div>
          )}
        </>
      )}
    </div>
  )
}

export default App
