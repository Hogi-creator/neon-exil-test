// Einzige Schnittstelle zu Werbung und Kaeufen. Im Web laeuft ein Testanbieter;
// fuer die App ersetzt setProvider() ihn z. B. durch AdMob und Store-Billing.
let provider = null;
export const setProvider = p => { provider = p; };
export const showRewarded = placement => provider.showRewarded(placement); // Promise<boolean>: Belohnung verdient?
export const purchase = sku => provider.purchase(sku);                     // Promise<boolean>
const M = 60e3, H = 60 * M;
export const AD_PLACEMENTS = {
  power: { name: 'Overdrive', desc: 'Double power for 30 minutes', daily: 4, boost: ['power', 30 * M] },
  loot: { name: 'Loot Filter', desc: 'Double AFK loot for 4 hours', daily: 3, boost: ['loot', 4 * H] },
  warp: { name: 'Time Warp', desc: '2 hours of AFK loot instantly', daily: 3 },
  raid: { name: 'Raid Ticket', desc: 'One more attempt at the Titan Raid', daily: 1 },
};
export const PRODUCTS = {
  power24: { name: 'Overdrive 24 h', desc: 'Double power for one day', boost: ['power', 24 * H] },
  loot7: { name: 'Loot Filter 7 days', desc: 'Double AFK loot for one week', boost: ['loot', 168 * H] },
};
