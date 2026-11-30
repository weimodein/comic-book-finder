import Field from './Field.jsx';

const km = (n) => (n / 100).toFixed(1);

export default function BuyerPanel({ buyer, onChange, buyerPin, pinMode, onPin, buyerId, onSave, onFind, busy }) {
  const pinning = pinMode === 'buyer';
  return (
    <section aria-labelledby="buyer-heading">
      <div className="section-head">
        <h2 id="buyer-heading" className="section-heading">Buyer</h2>
        {buyerId !== null && <span className="saved-tag">Saved</span>}
      </div>

      <Field id="buyer-name" label="Name" value={buyer.name} onChange={(v) => onChange('name', v)} />
      <div className="field-row">
        <Field id="buyer-contact" label="Contact no." value={buyer.contact} maxLength={20} inputMode="tel" onChange={(v) => onChange('contact', v)} />
        <Field id="buyer-business" label="Business name" optional value={buyer.businessName} onChange={(v) => onChange('businessName', v)} />
      </div>
      <div className="field-row">
        <Field id="buyer-title-1" label="Looking for 1" value={buyer.lookingFor1} onChange={(v) => onChange('lookingFor1', v)} />
        <Field id="buyer-title-2" label="Looking for 2" optional value={buyer.lookingFor2} onChange={(v) => onChange('lookingFor2', v)} />
      </div>

      <div className="pin-row">
        <button type="button" className={`btn ${buyerPin && !pinning ? 'btn--pinned' : 'btn--secondary'}`} onClick={() => onPin('buyer')}>
          {pinning ? 'Click map…' : buyerPin ? 'Pinned' : 'Pin location'}
        </button>
        {buyerPin && <span className="mono-hint">You at ({km(buyerPin.x)}, {km(buyerPin.y)}) km</span>}
      </div>

      <div className="btn-row">
        <button type="button" className="btn btn--secondary" onClick={onSave} disabled={busy}>Save buyer</button>
        <button type="button" className="btn btn--primary btn--grow" onClick={onFind} disabled={busy}>Find sellers</button>
      </div>
    </section>
  );
}
