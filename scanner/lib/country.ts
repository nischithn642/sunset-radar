// Turns the free-text location on a GitHub organisation profile into a country code.
// Only used to flag "recommended successor not offered there". Unknown stays unknown.

// https://docs.stripe.com/payments/managed-payments/eligibility.md, read 27 December 2026
export const MANAGED_PAYMENTS = new Set("CA US AT BE BG CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IT LI LT LU LV MT NL NO PL PT RO SE SI SK AU HK JP SG".split(" "));

const NAMES: Record<string, string> = {
  "united states": "US", "usa": "US", "u.s.a": "US", "united states of america": "US", "san francisco": "US", "new york": "US", "nyc": "US", "seattle": "US", "austin": "US", "boston": "US", "los angeles": "US", "california": "US", "texas": "US", "florida": "US", "chicago": "US", "denver": "US", "portland": "US", "delaware": "US",
  "canada": "CA", "toronto": "CA", "vancouver": "CA", "montreal": "CA", "ontario": "CA",
  "austria": "AT", "vienna": "AT", "belgium": "BE", "brussels": "BE", "bulgaria": "BG", "sofia": "BG", "switzerland": "CH", "zurich": "CH", "zürich": "CH", "cyprus": "CY", "czech": "CZ", "czechia": "CZ", "prague": "CZ", "germany": "DE", "berlin": "DE", "munich": "DE", "hamburg": "DE", "deutschland": "DE", "denmark": "DK", "copenhagen": "DK", "estonia": "EE", "tallinn": "EE", "spain": "ES", "madrid": "ES", "barcelona": "ES", "finland": "FI", "helsinki": "FI", "france": "FR", "paris": "FR", "united kingdom": "GB", "uk": "GB", "london": "GB", "england": "GB", "scotland": "GB", "greece": "GR", "athens": "GR", "croatia": "HR", "hungary": "HU", "budapest": "HU", "ireland": "IE", "dublin": "IE", "italy": "IT", "milan": "IT", "lithuania": "LT", "latvia": "LV", "luxembourg": "LU", "malta": "MT", "netherlands": "NL", "the netherlands": "NL", "amsterdam": "NL", "norway": "NO", "oslo": "NO", "poland": "PL", "warsaw": "PL", "portugal": "PT", "lisbon": "PT", "romania": "RO", "bucharest": "RO", "sweden": "SE", "stockholm": "SE", "slovenia": "SI", "slovakia": "SK",
  "australia": "AU", "sydney": "AU", "melbourne": "AU", "hong kong": "HK", "japan": "JP", "tokyo": "JP", "singapore": "SG",
  "india": "IN", "bangalore": "IN", "bengaluru": "IN", "mumbai": "IN", "delhi": "IN", "new delhi": "IN", "hyderabad": "IN", "pune": "IN", "china": "CN", "beijing": "CN", "shanghai": "CN", "shenzhen": "CN", "hangzhou": "CN", "taiwan": "TW", "taipei": "TW", "south korea": "KR", "korea, south": "KR", "korea": "KR", "seoul": "KR", "nigeria": "NG", "lagos": "NG", "kenya": "KE", "nairobi": "KE", "ghana": "GH", "south africa": "ZA", "egypt": "EG", "cairo": "EG", "morocco": "MA", "tunisia": "TN", "algeria": "DZ", "rwanda": "RW", "ethiopia": "ET", "uganda": "UG", "brazil": "BR", "brasil": "BR", "são paulo": "BR", "sao paulo": "BR", "argentina": "AR", "buenos aires": "AR", "chile": "CL", "colombia": "CO", "peru": "PE", "mexico": "MX", "uruguay": "UY", "ecuador": "EC", "costa rica": "CR", "dominican republic": "DO", "turkey": "TR", "türkiye": "TR", "turkiye": "TR", "istanbul": "TR", "israel": "IL", "tel aviv": "IL", "united arab emirates": "AE", "uae": "AE", "dubai": "AE", "saudi arabia": "SA", "pakistan": "PK", "lahore": "PK", "karachi": "PK", "islamabad": "PK", "bangladesh": "BD", "dhaka": "BD", "sri lanka": "LK", "nepal": "NP", "indonesia": "ID", "jakarta": "ID", "malaysia": "MY", "kuala lumpur": "MY", "thailand": "TH", "bangkok": "TH", "vietnam": "VN", "viet nam": "VN", "hanoi": "VN", "ho chi minh": "VN", "philippines": "PH", "manila": "PH", "new zealand": "NZ", "auckland": "NZ", "ukraine": "UA", "kyiv": "UA", "serbia": "RS", "belgrade": "RS", "georgia": "GE", "armenia": "AM", "kazakhstan": "KZ", "russia": "RU", "moscow": "RU", "belarus": "BY", "iceland": "IS", "albania": "AL", "moldova": "MD", "north macedonia": "MK", "bosnia": "BA", "iran": "IR", "iraq": "IQ", "jordan": "JO", "lebanon": "LB",
};

export function countryOf(location: string | null): string | null {
  if (!location) return null;
  const s = location.toLowerCase().replace(/[()|/•·]/g, ",");
  // Last part first: "Paris, Texas" should read as Texas.
  for (const part of s.split(/[,;]| - /).map((p) => p.trim()).reverse()) if (NAMES[part]) return NAMES[part];
  if (NAMES[s.trim()]) return NAMES[s.trim()];
  const found = new Set(Object.entries(NAMES).filter(([n]) => n.length > 4 && new RegExp(`\\b${n}\\b`).test(s)).map(([, c]) => c));
  if (/,\s*(ca|ny|tx|wa|ma|co|fl|il|or|nc|ga|pa|nj|va|ut|az)\s*$/.test(s)) return "US";
  return found.size === 1 ? [...found][0] : null;
}
