// Deterministic demo data. Explicit ids so labels are S1-S8.
export const sellers = [
  { id: 1, businessName: 'Panelhouse Comics', name: 'Ana Reyes', contact: '0917 100 0001', address: '5 Katipunan Ave, QC', x: 330, y: 200, autoConnect: 1, listings: [['Spider-Man #1', 250], ['X-Men #1', 280]] },
  { id: 2, businessName: 'Inkwell Books', name: 'Ben Cruz', contact: '0917 100 0002', address: '22 Aurora Blvd, QC', x: 380, y: 420, autoConnect: 1, listings: [['Amazing Fantasy #15', 900], ['Hellboy #1', 320]] },
  { id: 3, businessName: 'Kapow Corner', name: 'Carla Lim', contact: '0917 100 0003', address: '8 Tomas Morato, QC', x: 560, y: 300, autoConnect: 1, listings: [['Sandman #1', 450], ['Spawn #1', 300]] },
  { id: 4, businessName: 'Gutter & Grid', name: 'Dan Santos', contact: '0917 100 0004', address: '41 E. Rodriguez Ave, QC', x: 480, y: 520, autoConnect: 1, listings: [['Spider-Man #1', 240], ['Hellboy #1', 300]] },
  { id: 5, businessName: 'Northside Variants', name: 'Ella Tan', contact: '0917 100 0005', address: '3 Commonwealth Ave, QC', x: 700, y: 150, autoConnect: 1, listings: [['Batman #1', 420], ['Saga #1', 380]] },
  { id: 6, businessName: 'Speech Bubble Co.', name: 'Felix Go', contact: '0917 100 0006', address: '17 Shaw Blvd, Mandaluyong', x: 780, y: 380, autoConnect: 1, listings: [['Saga #1', 350], ['Watchmen #1', 520]] },
  { id: 7, businessName: 'Longbox Lane', name: 'Gina Uy', contact: '0917 100 0007', address: '90 Kalayaan Ave, Makati', x: 900, y: 520, autoConnect: 1, listings: [['Batman #1', 300], ['Sandman #1', 430]] },
  { id: 8, businessName: 'Island Issues', name: 'Hugo Dela Paz', contact: '0917 100 0008', address: '1 Harbor Rd, Harbor Island', x: 905, y: 75, autoConnect: 0, listings: [['Saga #1', 360]] },
];

// Manually assigned road distances in km (not coordinate distances).
export const edges = [
  { a: 1, b: 3, km: 2.6 },
  { a: 1, b: 5, km: 4.0 },
  { a: 2, b: 3, km: 2.4 },
  { a: 2, b: 4, km: 1.8 },
  { a: 3, b: 5, km: 2.0 },
  { a: 3, b: 6, km: 2.3 },
  { a: 4, b: 6, km: 3.0 },
  { a: 6, b: 7, km: 1.9 },
  { a: 4, b: 7, km: 5.6 },
];

export const buyers = [
  { id: 1, name: 'Juan Dela Cruz', contact: '0918 222 3344', businessName: null, lookingFor1: 'Batman #1', lookingFor2: 'Saga #1', x: 180, y: 330 },
];
