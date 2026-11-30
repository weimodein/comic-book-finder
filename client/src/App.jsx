import { useEffect, useState } from 'react';
import BuyerPanel from './components/BuyerPanel.jsx';
import SellerPanel from './components/SellerPanel.jsx';
import ResultsTable from './components/ResultsTable.jsx';
import DijkstraPanel from './components/DijkstraPanel.jsx';
import StatusBar from './components/StatusBar.jsx';
import * as api from './services/api.js';

const EMPTY_BUYER = { name: '', contact: '', businessName: '', lookingFor1: '', lookingFor2: '' };
const EMPTY_SELLER = { name: '', contact: '', address: '', businessName: '', listings: [{ title: '', price: '' }] };
const MAX_LISTINGS = 5;

const MSG = {
  required: 'Please fill in all required fields.',
  contact: 'Please enter a valid contact number.',
  title: 'Please enter a comic title.',
  pin: 'Please pin your location first.',
  price: 'Please enter a valid price.',
  duplicateTitle: 'Each comic can only be listed once.',
  selectSeller: 'Please select a seller first.',
};

const normalize = (s) => s.trim().replace(/\s+/g, ' ').toLowerCase();

function validContact(contact) {
  const c = contact.trim();
  if (!/^[+\d][\d\s-]*$/.test(c) || c.length > 20) return false;
  const digits = c.replace(/\D/g, '').length;
  return digits >= 7 && digits <= 15;
}

// Same order as the server: required -> contact -> Looking For 1 -> pin.
function validateBuyerForm(buyer, pin) {
  if (!buyer.name.trim() || !buyer.contact.trim()) return MSG.required;
  if (!validContact(buyer.contact)) return MSG.contact;
  if (!buyer.lookingFor1.trim()) return MSG.title;
  if (!pin) return MSG.pin;
  return null;
}

function validateSellerForm(seller, pin) {
  const { name, contact, address, businessName, listings } = seller;
  if (![name, contact, address, businessName].every((v) => v.trim())) return MSG.required;
  if (!validContact(contact)) return MSG.contact;
  if (listings.some((l) => !l.title.trim())) return MSG.required;
  for (const l of listings) {
    const price = l.price.trim() === '' ? NaN : Number(l.price);
    if (!Number.isFinite(price) || price <= 0 || price > 100000) return MSG.price;
  }
  if (new Set(listings.map((l) => normalize(l.title))).size !== listings.length) return MSG.duplicateTitle;
  if (!pin) return MSG.pin;
  return null;
}

export default function App() {
  const [graph, setGraph] = useState(null);
  const [buyer, setBuyer] = useState(EMPTY_BUYER);
  const [buyerPin, setBuyerPin] = useState(null);
  const [buyerId, setBuyerId] = useState(null);
  const [seller, setSeller] = useState(EMPTY_SELLER);
  const [sellerPin, setSellerPin] = useState(null);
  const [pinMode, setPinMode] = useState(null);
  const [search, setSearch] = useState(null);
  const [selectedSellerId, setSelectedSellerId] = useState(null);
  const [status, setStatus] = useState({ tone: 'info', text: 'Ready.' });
  const [busy, setBusy] = useState(false);

  const say = (tone, text) => setStatus({ tone, text });

  useEffect(() => {
    api.getGraph().then(setGraph).catch((err) => say('error', err.message));
  }, []);

  // After a search the nearest row is selected automatically.
  useEffect(() => {
    setSelectedSellerId(search?.nearest?.sellerId ?? null);
  }, [search]);

  const displayedGraph = search?.graph ?? graph;
  const nextLabel = `S${Math.max(0, ...(graph?.vertices ?? []).map((v) => v.sellerId ?? 0)) + 1}`;

  function buyerChanged() {
    setBuyerId(null);
    setSearch(null);
  }

  function updateBuyer(field, value) {
    setBuyer((b) => ({ ...b, [field]: value }));
    buyerChanged();
  }

  function updateSeller(field, value) {
    setSeller((s) => ({ ...s, [field]: value }));
  }

  function updateListing(i, field, value) {
    setSeller((s) => ({ ...s, listings: s.listings.map((l, idx) => (idx === i ? { ...l, [field]: value } : l)) }));
  }

  function addListing() {
    setSeller((s) => (s.listings.length < MAX_LISTINGS ? { ...s, listings: [...s.listings, { title: '', price: '' }] } : s));
  }

  function removeListing(i) {
    setSeller((s) => ({ ...s, listings: s.listings.filter((_, idx) => idx !== i) }));
  }

  function startPinning(who) {
    setPinMode(who);
    say('info', 'Click the map to pin your location.');
  }

  async function saveBuyer() {
    const msg = validateBuyerForm(buyer, buyerPin);
    if (msg) return say('error', msg);
    setBusy(true);
    try {
      const res = await api.createBuyer({ ...buyer, ...buyerPin });
      setBuyerId(res.buyer.id);
      say('success', 'Buyer details saved.');
    } catch (err) {
      say('error', err.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveSeller() {
    const msg = validateSellerForm(seller, sellerPin);
    if (msg) return say('error', msg);
    setBusy(true);
    try {
      await api.createSeller({
        ...seller,
        ...sellerPin,
        listings: seller.listings.map((l) => ({ title: l.title, price: Number(l.price) })),
      });
      setSeller(EMPTY_SELLER);
      setSellerPin(null);
      setPinMode(null);
      setSearch(null);
      say('success', 'Seller details saved.');
      setGraph(await api.getGraph());
    } catch (err) {
      say('error', err.message);
    } finally {
      setBusy(false);
    }
  }

  // Validation only until M5 adds the request.
  function findSellers() {
    const msg = validateBuyerForm(buyer, buyerPin);
    if (msg) say('error', msg);
  }

  function saveResult() {
    if (selectedSellerId === null) say('error', MSG.selectSeller);
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">Comic Book Finder</h1>
        <span className="app-subtitle">Nearest seller by weighted graph + Dijkstra</span>
        <span className="app-badge">Prototype · simulated map</span>
      </header>

      <div className="layout">
        <aside className="aside">
          <BuyerPanel
            buyer={buyer}
            onChange={updateBuyer}
            buyerPin={buyerPin}
            pinMode={pinMode}
            onPin={startPinning}
            buyerId={buyerId}
            onSave={saveBuyer}
            onFind={findSellers}
            busy={busy}
          />
          <hr className="divider" />
          <SellerPanel
            seller={seller}
            onChange={updateSeller}
            onListingChange={updateListing}
            onAddListing={addListing}
            onRemoveListing={removeListing}
            sellerPin={sellerPin}
            pinMode={pinMode}
            onPin={startPinning}
            nextLabel={nextLabel}
            onSave={saveSeller}
            busy={busy}
          />
        </aside>

        <main className="main">
          <section aria-labelledby="map-heading">
            <div className="section-head">
              <h2 id="map-heading" className="section-heading">Map</h2>
              <ul className="legend">
                <li><span className="legend-dot legend-dot--buyer" />You</li>
                <li><span className="legend-dot legend-dot--match" />Matching seller</li>
                <li><span className="legend-dot legend-dot--seller" />Other seller</li>
                <li><span className="legend-line" />Shortest route</li>
              </ul>
            </div>
            <div className="map-box">
              <p className="muted">The simulated map appears here.</p>
            </div>
          </section>

          <div className="main-bottom">
            <div className="results">
              <ResultsTable
                search={search}
                selectedSellerId={selectedSellerId}
                onSelect={setSelectedSellerId}
                onSave={saveResult}
                busy={busy}
              />
            </div>
            <div className="dijkstra">
              <DijkstraPanel search={search} />
            </div>
          </div>
        </main>
      </div>

      <StatusBar status={status} graph={displayedGraph} />
    </div>
  );
}
