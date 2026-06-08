import React from 'react';

const ManufacturerRanking = ({ data }) => {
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
    const omsattning = parseFloat(row.RadbeloppSEK) || 0;
    const antal = parseFloat(row.Antal) || 1;
    
    if (!manufacturerStats[manufacturer]) {
      manufacturerStats[manufacturer] = {
        name: manufacturer,
        omsattning: 0,
        antal: 0
      };
    }
    
    manufacturerStats[manufacturer].omsattning += omsattning;
    manufacturerStats[manufacturer].antal += antal;
  });

  // Konvertera till array och sortera
  const statsArray = Object.values(manufacturerStats);
  
  const rankingByOmsattning = [...statsArray]
    .sort((a, b) => b.omsattning - a.omsattning)
    .slice(0, 10)
    .map((item, index) => ({ ...item, rank: index + 1 }));

  const rankingByAntal = [...statsArray]
    .sort((a, b) => b.antal - a.antal)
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
      <h2>🏆 Top 10 Tillverkare</h2>
      
      <div className="ranking-container">
        <div className="ranking-section">
          <h3>💰 Topp 10 - Omsättning</h3>
          <div className="ranking-table-wrapper">
            <table className="ranking-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Tillverkare</th>
                  <th>Omsättning (SEK)</th>
                  <th>Antal produkter</th>
                </tr>
              </thead>
              <tbody>
                {rankingByOmsattning.map((item) => (
                  <tr key={item.name} className={`rank-${item.rank}`}>
                    <td className="rank-cell">
                      <span className="medal">{getMedalIcon(item.rank)}</span>
                    </td>
                    <td className="manufacturer-cell">
                      <strong>{item.name}</strong>
                    </td>
                    <td className="number-cell">
                      {item.omsattning.toLocaleString('sv-SE', { 
                        minimumFractionDigits: 0, 
                        maximumFractionDigits: 0 
                      })} kr
                    </td>
                    <td className="number-cell secondary">
                      {item.antal.toLocaleString('sv-SE', {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0
                      })} st
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="ranking-section">
          <h3>📦 Topp 10 - Antal Produkter</h3>
          <div className="ranking-table-wrapper">
            <table className="ranking-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Tillverkare</th>
                  <th>Antal produkter</th>
                  <th>Omsättning (SEK)</th>
                </tr>
              </thead>
              <tbody>
                {rankingByAntal.map((item) => (
                  <tr key={item.name} className={`rank-${item.rank}`}>
                    <td className="rank-cell">
                      <span className="medal">{getMedalIcon(item.rank)}</span>
                    </td>
                    <td className="manufacturer-cell">
                      <strong>{item.name}</strong>
                    </td>
                    <td className="number-cell">
                      {item.antal.toLocaleString('sv-SE', {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0
                      })} st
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
          <h4>📊 Statistik</h4>
          <p><strong>Totalt antal tillverkare:</strong> {statsArray.length}</p>
          <p><strong>Total omsättning:</strong> {statsArray.reduce((sum, item) => sum + item.omsattning, 0).toLocaleString('sv-SE', { maximumFractionDigits: 0 })} kr</p>
          <p><strong>Totalt antal produkter:</strong> {statsArray.reduce((sum, item) => sum + item.antal, 0).toLocaleString('sv-SE', { maximumFractionDigits: 0 })} st</p>
        </div>
        
        <div className="summary-card">
          <h4>🎯 Top 3 Dominans</h4>
          <p><strong>Omsättning:</strong> {
            ((rankingByOmsattning.slice(0, 3).reduce((sum, item) => sum + item.omsattning, 0) / 
            statsArray.reduce((sum, item) => sum + item.omsattning, 0)) * 100).toFixed(1)
          }% av total omsättning</p>
          <p><strong>Antal:</strong> {
            ((rankingByAntal.slice(0, 3).reduce((sum, item) => sum + item.antal, 0) / 
            statsArray.reduce((sum, item) => sum + item.antal, 0)) * 100).toFixed(1)
          }% av totalt antal</p>
        </div>
      </div>
    </div>
  );
};

export default ManufacturerRanking;
