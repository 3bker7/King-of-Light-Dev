import { computeSaleSplit, pickCitizenListing } from '../repo/src/net/worldMarket';
let ok = true;
for (let t = 1; t <= 10000; t++) {
  const n = computeSaleSplit(t, false);
  if (n.buyerPays !== t || n.sellerGets + n.palaceGets !== t || n.sellerGets !== Math.floor(t * 0.95)) ok = false;
  const a = computeSaleSplit(t, true);
  if (a.buyerPays !== Math.round(t * 0.8) || a.sellerGets !== a.buyerPays || a.palaceGets !== 0) ok = false;
}
console.log('sale-split conservation 1..10000 both paths:', ok ? 'PASS' : 'FAIL');
const mk = (id: string, unitPrice: number, sellerReputation: number): any => ({
  id, sellerUid: 'u-' + id, sellerNameAr: id, resource: 'fish', qty: 5,
  unitPrice, createdDay: 1, expiresDay: 30, embassyOnly: false, sellerReputation,
});
console.log('cheapest wins:', pickCitizenListing([mk('a', 10, 50), mk('b', 11, 75), mk('c', 9, 40)], 50)?.id === 'c' ? 'PASS' : 'FAIL');
console.log('reputation override (+25 rep, +10% price):', pickCitizenListing([mk('a', 10, 50), mk('b', 11, 75)], 50)?.id === 'b' ? 'PASS' : 'FAIL');
console.log('no override beyond +10% price:', pickCitizenListing([mk('a', 10, 50), mk('b', 12, 75)], 50)?.id === 'a' ? 'PASS' : 'FAIL');
console.log('empty-qty listings are invisible:', pickCitizenListing([{ ...mk('z', 1, 99), qty: 0 }], 50) === null ? 'PASS' : 'FAIL');
