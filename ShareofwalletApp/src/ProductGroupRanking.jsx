import React, { useState } from 'react';

function ProductGroupRanking({ data }) {
  const [sortBy, setSortBy] = useState('omsattning'); // 'omsattning' eller 'antal'
  const [topN, setTopN] = useState(20);

  // Aggregera data per produktgrupp
  const aggregateByProductGroup = () => {
    const groupData = {};

    data.forEach(row => {
      const group = row.UnderProduktgrupp;
      if (!group) return;

      if (!groupData[group]) {
        groupData[group] = {
          name: group,
          omsattning: 0,
          antal: 0,
          tb: 0,
          manufacturers: new Set()
        };
      }

      groupData[group].omsattning += row.RadbeloppSEK;
      groupData[group].antal += row.Antal;
      groupData[group].tb += row.TBSEK;
      if (row.MfrName) {
        groupData[group].manufacturers.add(row.MfrName);
      }
    });

    return Object.values(groupData).map(group => ({
      ...group,
      manufacturerCount: group.manufacturers.size,
      tbMargin: group.omsattning > 0 ? (group.tb / group.omsattning) * 100 : 0
    }));
  };

  const productGroups = aggregateByProductGroup();

  // Sortera baserat på valt mått
  const sortedGroups = [...productGroups].sort((a, b) => {
    if (sortBy === 'omsattning') {
      return b.omsattning - a.omsattning;
    } else if (sortBy === 'antal') {
      return b.antal - a.antal;
    } else if (sortBy === 'tb') {
      return b.tb - a.tb;
    } else if (sortBy === 'tbMargin') {
      return b.tbMargin - a.tbMargin;
    }
    return 0;
  });

  const topGroups = sortedGroups.slice(0, topN);

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('sv-SE', {
      style: 'currency',
      currency: 'SEK',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatNumber = (value) => {
    return new Intl.NumberFormat('sv-SE').format(Math.round(value));
  };

  const totalOmsattning = productGroups.reduce((sum, g) => sum + g.omsattning, 0);

  return (
    <div className="product-group-ranking">
      <div className="ranking-header">
        <h2>🏷️ Produktgrupp Ranking</h2>
        <p>Analys av försäljning per produktgrupp</p>
      </div>

      <div className="ranking-controls">
        <div className="control-group">
          <label>Sortera efter:</label>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="omsattning">Omsättning (SEK)</option>
            <option value="antal">Antal produkter</option>
            <option value="tb">Täckningsbidrag (SEK)</option>
            <option value="tbMargin">TB-marginal (%)</option>
          </select>
        </div>

        <div className="control-group">
          <label>Visa topp:</label>
          <select value={topN} onChange={(e) => setTopN(parseInt(e.target.value))}>
            <option value="10">10</option>
            <option value="20">20</option>
            <option value="30">30</option>
            <option value="50">50</option>
            <option value="100">100</option>
          </select>
        </div>
      </div>

      <div className="ranking-stats">
        <div className="stat-card">
          <div className="stat-label">Totalt antal produktgrupper</div>
          <div className="stat-value">{formatNumber(productGroups.length)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total omsättning</div>
          <div className="stat-value">{formatCurrency(totalOmsattning)}</div>
        </div>
      </div>

      <div className="ranking-table-container">
        <table className="ranking-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Produktgrupp</th>
              <th>Omsättning (SEK)</th>
              <th>Andel</th>
              <th>Antal</th>
              <th>TB (SEK)</th>
              <th>TB %</th>
              <th>Tillverkare</th>
            </tr>
          </thead>
          <tbody>
            {topGroups.map((group, index) => {
              const share = (group.omsattning / totalOmsattning) * 100;
              return (
                <tr key={group.name}>
                  <td className="rank-number">{index + 1}</td>
                  <td className="group-name">{group.name}</td>
                  <td className="amount">{formatCurrency(group.omsattning)}</td>
                  <td className="percentage">{share.toFixed(1)}%</td>
                  <td className="count">{formatNumber(group.antal)}</td>
                  <td className="amount">{formatCurrency(group.tb)}</td>
                  <td className="percentage">{group.tbMargin.toFixed(1)}%</td>
                  <td className="count">{group.manufacturerCount}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="ranking-summary">
        <p>
          Visar topp {topN} av {productGroups.length} produktgrupper.
          Sorterat efter {sortBy === 'omsattning' ? 'omsättning' : sortBy === 'antal' ? 'antal' : sortBy === 'tb' ? 'täckningsbidrag' : 'TB-marginal'}.
        </p>
      </div>
    </div>
  );
}

export default ProductGroupRanking;
