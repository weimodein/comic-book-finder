import Field from './Field.jsx';

const MAX_LISTINGS = 5;
const km = (n) => (n / 100).toFixed(1);

export default function SellerPanel({
  seller, onChange, onListingChange, onAddListing, onRemoveListing,
  sellerPin, pinMode, onPin, nextLabel, onSave, busy,
}) {
  const pinning = pinMode === 'seller';
  return (
    <section aria-labelledby="seller-heading">
      <div className="section-head">
        <h2 id="seller-heading" className="section-heading">Seller</h2>
      </div>

      <div className="field-row">
        <Field id="seller-name" label="Seller name" value={seller.name} onChange={(v) => onChange('name', v)} />
        <Field id="seller-contact" label="Contact no." value={seller.contact} maxLength={20} inputMode="tel" onChange={(v) => onChange('contact', v)} />
      </div>
      <Field id="seller-business" label="Business name" value={seller.businessName} onChange={(v) => onChange('businessName', v)} />
      <Field id="seller-address" label="Store address" value={seller.address} onChange={(v) => onChange('address', v)} />

      {seller.listings.map((l, i) => (
        <div className="comic-row" key={i}>
          <Field id={`seller-title-${i}`} label={`Comic title ${i + 1}`} value={l.title} onChange={(v) => onListingChange(i, 'title', v)} />
          <Field id={`seller-price-${i}`} label="Price (₱)" className="field--price" value={l.price} maxLength={9} inputMode="decimal" onChange={(v) => onListingChange(i, 'price', v)} />
          {i > 0 && (
            <button type="button" className="btn btn--link btn--remove" onClick={() => onRemoveListing(i)} aria-label={`Remove comic ${i + 1}`}>
              Remove
            </button>
          )}
        </div>
      ))}
      {seller.listings.length < MAX_LISTINGS && (
        <button type="button" className="btn btn--link" onClick={onAddListing}>+ Add comic</button>
      )}

      <div className="pin-row">
        <button type="button" className={`btn ${sellerPin && !pinning ? 'btn--pinned' : 'btn--secondary'}`} onClick={() => onPin('seller')}>
          {pinning ? 'Click map…' : sellerPin ? 'Pinned' : 'Pin location'}
        </button>
        <span className="mono-hint">
          {sellerPin ? `Pinned at (${km(sellerPin.x)}, ${km(sellerPin.y)}) km` : `Click the map to place ${nextLabel}`}
        </span>
      </div>

      <button type="button" className="btn btn--dark btn--block" onClick={onSave} disabled={busy}>Save seller</button>
    </section>
  );
}
