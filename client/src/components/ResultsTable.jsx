const vertexName = (id) => (id === 'YOU' ? 'You' : id);

export default function ResultsTable({ search, selectedSellerId, onSelect, onSave, busy }) {
  const rows = search ? [...search.results, ...search.unreachable] : [];
  const nearestId = search?.nearest?.sellerId ?? null;

  return (
    <section aria-labelledby="results-heading">
      <div className="section-head">
        <h2 id="results-heading" className="section-heading">
          Results
          {search && (
            <span className="heading-suffix"> · {search.results.length} reachable, {search.unreachable.length} unreachable</span>
          )}
        </h2>
        <button type="button" className="btn btn--primary" onClick={onSave} disabled={busy}>Save result</button>
      </div>

      <div className="table-wrap">
        {rows.length === 0 ? (
          <p className="empty">
            {search ? 'No matching sellers.' : 'Enter a comic title, pin your location, then click Find sellers.'}
          </p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th scope="col"><span className="visually-hidden">Select</span></th>
                <th scope="col">Seller</th>
                <th scope="col">Matching comics</th>
                <th scope="col" className="num">Distance</th>
                <th scope="col">Shortest route</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const nearest = r.sellerId === nearestId;
                const cls = !r.reachable ? 'row--unreachable' : nearest ? 'row--nearest' : '';
                return (
                  <tr key={r.sellerId} className={cls}>
                    <td>
                      <input
                        type="radio"
                        name="seller"
                        aria-label={`Select ${r.businessName}`}
                        checked={selectedSellerId === r.sellerId}
                        disabled={!r.reachable}
                        onChange={() => onSelect(r.sellerId)}
                      />
                    </td>
                    <td>
                      <span className="seller-name">{r.businessName}</span>{' '}
                      <span className="muted mono">{r.label}</span>
                      {nearest && <span className="nearest-tag"> Nearest</span>}
                    </td>
                    <td>
                      {r.matches.map((m) => (
                        <div key={m.title}>{m.title} · ₱{m.price}</div>
                      ))}
                    </td>
                    <td className="num mono distance">{r.reachable ? `${r.distanceKm.toFixed(1)} km` : 'Unreachable'}</td>
                    <td className="mono route">{r.reachable ? r.path.map(vertexName).join(' → ') : 'No route in graph'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
