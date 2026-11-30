const vertexName = (id) => (id === 'YOU' ? 'You' : id);

export default function DijkstraPanel({ search }) {
  const d = search?.dijkstra;
  const g = search?.graph;
  return (
    <section className="panel" aria-labelledby="dijkstra-heading">
      <div className="section-head">
        <h2 id="dijkstra-heading" className="section-heading mono-heading">dijkstra()</h2>
        {d && <span className="muted mono small">source: You</span>}
      </div>

      {!d ? (
        <p className="empty empty--plain">Run Find sellers to see the algorithm's visit order.</p>
      ) : (
        <>
          <div className="field-label">Visit order</div>
          <p className="mono visit-order">{d.visitOrder.map(vertexName).join(' → ')}</p>

          <table className="table table--mono">
            <thead>
              <tr>
                <th scope="col">vertex</th>
                <th scope="col" className="num">dist (km)</th>
                <th scope="col">prev</th>
              </tr>
            </thead>
            <tbody>
              {Object.keys(d.distances).map((id) => (
                <tr key={id}>
                  <td>{vertexName(id)}</td>
                  <td className="num">{d.distances[id] === null ? '∞' : d.distances[id].toFixed(1)}</td>
                  <td>{d.previous[id] === null ? '—' : vertexName(d.previous[id])}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <p className="mono small muted panel-foot">
            V = {g.vertices.length} · E = {g.edges.length} ({g.edges.filter((e) => e.temporary).length} temporary) · O(V² + E)
          </p>
        </>
      )}
    </section>
  );
}
