import type { House } from "./divar";

/**
 * Opt-in demo data (`?demo=1`) so the map can be previewed without a live
 * Divar crawl. Deterministic output — same points on every reload.
 */
export function createDemoHouses(count = 2500): House[] {
  // Small deterministic PRNG (mulberry32)
  let seed = 0x9e3779b9;
  const random = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const gaussian = () => {
    const u = 1 - random();
    const v = random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  // A few "neighbourhoods" around Tehran with different price levels
  const districts = [
    { lat: 35.7860, lng: 51.4100, spread: 0.045, price: 210_000_000 }, // north
    { lat: 35.7330, lng: 51.4100, spread: 0.035, price: 120_000_000 }, // centre
    { lat: 35.6900, lng: 51.3900, spread: 0.040, price: 75_000_000 },  // south
    { lat: 35.7450, lng: 51.2900, spread: 0.050, price: 95_000_000 },  // west
    { lat: 35.7300, lng: 51.5300, spread: 0.045, price: 105_000_000 }, // east
  ];

  const houses: House[] = [];
  for (let i = 0; i < count; i++) {
    const district = districts[Math.floor(random() * districts.length)];
    const price = Math.max(20_000_000, Math.round((district.price * (0.7 + random() * 0.6)) / 1_000_000) * 1_000_000);
    houses.push({
      token: `demo-${i}`,
      size: Math.round(40 + random() * 160),
      price,
      location: {
        lat: district.lat + gaussian() * district.spread,
        lng: district.lng + gaussian() * district.spread,
      },
    });
  }
  return houses;
}
