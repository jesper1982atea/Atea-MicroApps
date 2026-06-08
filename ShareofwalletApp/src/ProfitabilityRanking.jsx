import React from 'react';

const ProfitabilityRanking = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="ranking-info">
        <p>Ingen data tillgänglig för ranking.</p>
      </div>
    );
  }

  // Data är redan filtrerad från App.jsx
  const filteredData = data;

  // Beräkna totaler per tillverkare
  const manufacturerStats = {};
  filteredData.forEach(row => {
    const manufacturer = row.MfrName || 'Okänd';
    const tb = parseFloat(row.TBSEK) || 0;
    const omsattning = parseFloat(row.RadbeloppSEK) || 0;
    const antal = parseFloat(row.Antal) || 1;
    
    if (!manufacturerStats[manufacturer]) {
      manufacturerStats[manufacturer] = {
        name: manufacturer,
        tb: 0,
        omsattning: 0,
        antal: 0
      };
    }
    
    manufacturerStats[manufacturer].tb += tb;
    manufacturerStats[manufacturer].omsattning += omsattning;
    manufacturerStats[manufacturer].antal += antal;
  });

  // Beräkna TB-marginal i procent
  Object.values(manufacturerStats).forEach(stat => {
    stat.tbProcent = stat.omsattning > 0 ? (stat.tb / stat.omsattning) * 100 : 0;
  });

  // Konvertera till array och sortera
  const statsArray = Object.values(manufacturerStats);
  
  const rankingByTB = [...statsArray]
    .sort((a, b) => b.tb - a.tb)
    .slice(0, 10)
    .map((item, index) => ({ ...item, rank: index + 1 }));

  const rankingByTBProcent = [...statsArray]
    .filter(item => item.omsattning > 10000) // Filtrera bort tillverkare med låg omsättning
    .sort((a, b) => b.tbProcent - a.tbProcent)
    .slice(0, 10)
    .map((item, index) => ({ ...item, rank: index + 1 }));

  const getMedalIcon = (rank) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `${rank}.`;
  };

  return (
    <div className="manufacturer-ranking">
      <h2>💰 Top 10 Tillverkare - Lönsamhet</h2>
      
      <div className="ranking-container">
        <div className="ranking-section">
          <h3>💵 Topp 10 - Högst TB (SEK)</h3>
          <div className="ranking-table-wrapper">
            <table className="ranking-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Tillverkare</th>
                  <th>TB (SEK)</th>
                  <th>TB %</th>
                  <th>Omsättning</th>
                </tr>
              </thead>
              <tbody>
                {rankingByTB.map((item) => (
                  <tr key={item.name} className={`rank-${item.rank}`}>
                    <td className="rank-cell">
                      <span className="medal">{getMedalIcon(item.rank)}</span>
                    </td>
                    <td className="manufacturer-cell">
                      <strong>{item.name}</strong>
                    </td>
                    <td className="number-cell">
                      {item.tb.toLocaleString('sv-SE', { 
                        minimumFractionDigits: 0, 
                        maximumFractionDigits: 0 
                      })} kr
                    </td>
                    <td className="number-cell secondary">
                      {item.tbProcent.toFixed(1)}%
                    </td>
                    <td className="number-cell secondary">
                      {item.omsattning.toLocaleString('sv-SE', {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0
                      })} kr
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="ranking-section">
          <h3>📈 Topp 10 - Högst TB-marginal (%)</h3>
          <div className="ranking-table-wrapper">
            <table className="ranking-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Tillverkare</th>
                  <th>TB %</th>
                  <th>TB (SEK)</th>
                  <th>Omsättning</th>
                </tr>
              </thead>
              <tbody>
                {rankingByTBProcent.map((item) => (
                  <tr key={item.name} className={`rank-${item.rank}`}>
                    <td className="rank-cell">
                      <span className="medal">{getMedalIcon(item.rank)}</span>
                    </td>
                    <td className="manufacturer-cell">
                      <strong>{item.name}</strong>
                    </td>
                    <td className="number-cell">
                      {item.tbProcent.toFixed(1)}%
                    </td>
                    <td className="number-cell secondary">
                      {item.tb.toLocaleString('sv-SE', {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0
                      })} kr
                    </td>
                    <td className="number-cell secondary">
                      {item.omsattning.toLocaleString('sv-SE', { 
                        minimumFractionDigits: 0, 
                        maximumFractionDigits: 0 
                      })} kr
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="ranking-summary">
        <div className="summary-card">
          <h4>📊 Lönsamhetsstatistik</h4>
          <p><strong>Totalt TB:</strong> {statsArray.reduce((sum, item) => sum + item.tb, 0).toLocaleString('sv-SE', { maximumFractionDigits: 0 })} kr</p>
          <p><strong>Total omsättning:</strong> {statsArray.reduce((sum, item) => sum + item.omsattning, 0).toLocaleString('sv-SE', { maximumFractionDigits: 0 })} kr</p>
          <p><strong>Genomsnittlig TB-marginal:</strong> {
            ((statsArray.reduce((sum, item) => sum + item.tb, 0) / 
            statsArray.reduce((sum, item) => sum + item.omsattning, 0)) * 100).toFixed(1)
          }%</p>
        </div>
        
        <div className="summary-card">
          <h4>🎯 Top 3 Lönsamhetsdominans</h4>
          <p><strong>TB-andel:</strong> {
            ((rankingByTB.slice(0, 3).reduce((sum, item) => sum + item.tb, 0) / 
            statsArray.reduce((sum, item) => sum + item.tb, 0)) * 100).toFixed(1)
          }% av totalt TB</p>
          <p><strong>Bästa TB-marginal:</strong> {rankingByTBProcent[0]?.tbProcent.toFixed(1)}% ({rankingByTBProcent[0]?.name})</p>
        </div>
      </div>
    </div>
  );
};

export default ProfitabilityRanking;
