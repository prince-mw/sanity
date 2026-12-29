// How a country's inventory is grouped into the places the website pages
// (Rif, 14 Nov 2026). Only countries listed here are grouped this way; every
// other country keeps the address levels in source.ts.
//
// The country page shows one card per state, except where people search for
// a big city instead: the cities named (with map points) in the country's
// approved guide (country-guide-drafts.ts, audiences.cities). A big city whose
// name is also its state's name (Kuala Lumpur, Penang, Melaka) takes the whole
// state; any other big city (Johor Bahru, Ipoh, Kota Kinabalu) takes the sites
// within `bigCityRadiusKm` of its point, and the rest of its state keeps a
// state page. Adding a city to the guide gives it a page; no site is dropped.

export type PlacePlan = {
  /** Address level that holds the state. */
  stateLevel: 1 | 2
  /**
   * How addresses name the states, and postcode prefix → state, in the API's own
   * state spellings. Used to tell a wrong stored state from a misplaced pin
   * (trustedLevels in normalize.ts). Same tables as the inventory-hygiene scan.
   */
  address?: { states: Record<string, string[]>; postcodes: [number, number, string][] }
  /** English names for the API's spellings (Rif, 14 Nov 2026: English names). */
  names: Record<string, string>
  bigCityRadiusKm: number
}

export const PLACE_PLANS: Record<string, PlacePlan> = {
  malaysia: {
    stateLevel: 1,
    names: {
      'Pulau Pinang': 'Penang',
      'Trengganu': 'Terengganu',
      'Wilayah Persekutuan Kuala Lumpur': 'Kuala Lumpur',
      'Wilayah Persekutuan Putrajaya': 'Putrajaya',
      'Wilayah Persekutuan Labuan': 'Labuan',
      'Bandaraya Georgetown': 'George Town',
      'Johor Baharu': 'Johor Bahru',
      'Bandar Johor Bahru': 'Johor Bahru City Centre',
      'Bandar Melaka': 'Melaka City',
    },
    bigCityRadiusKm: 15,
    address: {
      states: {
        Johor: ['johor', 'johore'], Kedah: ['kedah'], Kelantan: ['kelantan'], Melaka: ['melaka', 'malacca'],
        'Negeri Sembilan': ['negeri sembilan', 'n. sembilan', 'negri sembilan'], Pahang: ['pahang'], Perak: ['perak'],
        Perlis: ['perlis'], 'Pulau Pinang': ['pulau pinang', 'penang', 'p. pinang'], Sabah: ['sabah'], Sarawak: ['sarawak'],
        Selangor: ['selangor'], Trengganu: ['terengganu', 'trengganu'], 'Kuala Lumpur': ['kuala lumpur'],
        Putrajaya: ['putrajaya'], Labuan: ['labuan'],
      },
      postcodes: [
        [1, 2, 'Perlis'], [5, 9, 'Kedah'], [10, 14, 'Pulau Pinang'], [15, 18, 'Kelantan'], [20, 24, 'Trengganu'],
        [25, 28, 'Pahang'], [39, 39, 'Pahang'], [49, 49, 'Pahang'], [69, 69, 'Pahang'], [30, 36, 'Perak'],
        [40, 48, 'Selangor'], [63, 68, 'Selangor'], [50, 60, 'Kuala Lumpur'], [62, 62, 'Putrajaya'],
        [70, 73, 'Negeri Sembilan'], [75, 78, 'Melaka'], [79, 86, 'Johor'], [87, 87, 'Labuan'], [88, 91, 'Sabah'], [93, 98, 'Sarawak'],
      ],
    },
  },
}

/**
 * English names for the address names of countries grouped by map point (mapCities in
 * normalize.ts). Names only: which places get a page still comes from the inventory.
 */
export const PLACE_NAMES: Record<string, Record<string, string>> = {
  philippines: { 'National Capital Region': 'Metro Manila', 'Metropolitan Manila': 'Metro Manila' },
  vietnam: { 'Hồ Chí Minh': 'Ho Chi Minh City', 'Hà Nội': 'Hanoi', 'Đà Nẵng': 'Da Nang' },
  // The names people search for (Dinesh, 8 Dec 2026: "Bang Lamung" should be Pattaya); Ban Suan is Chon Buri town.
  // Delhi is one city; the API's district names need the city's to read as places.
  india: {
    West: 'West Delhi', South: 'South Delhi', East: 'East Delhi', North: 'North Delhi', 'South East': 'South East Delhi',
    'North East': 'North East Delhi', Bangalore: 'Bengaluru', 'Bangalore Rural': 'Bengaluru',
    // One page per city, at the address staging made (Rif, 28 Dec 2026: production spells these the old way).
    Mysore: 'Mysuru', Sabarkantha: 'Sabar Kantha',
  },
  thailand: { 'Pattaya City': 'Pattaya', 'Bang Lamung': 'Pattaya', 'Ban Suan': 'Chon Buri' },
}

/**
 * Live pages about a state, in a country whose inventory is grouped by city (page key → the state's name in
 * the map-point file, src/data/map-places-<country>.json). The state has no sites of its own: it shows its
 * cities' sites, a city being the state's when most of its sites' map points resolve to that state
 * (stateCities in src/lib/location/inventoryPlaces.ts). Its own CMS text stays (Kerala, Dinesh, 22 Dec 2026:
 * the card had no count; the page ranks for "ooh advertising kerala", so it is kept, not redirected).
 */
export const STATE_PAGES: Record<string, string> = { 'india/kerala': 'Kerala' }

/**
 * A country whose API levels are state and district, with no city level (India, 22 Dec 2026: Bengaluru came
 * out as "Karnataka", Noida as "Gautam Buddha Nagar", Mumbai as two cities). `cities` says which districts
 * are a city people search for, and only for sites within `km` of its centre (35 when not given), first match
 * wins; every other site is named by its district, never by its state. `wholeStates` are cities themselves.
 * Two listed cities (whole states included) are never merged into one by distance (mapCities, 28 Dec 2026).
 * Applied by withCityDistricts() in normalize.ts, before the shared rule (mapCities). A site with no district joins
 * the nearest place by its map point, else the city its address names; with neither it is held back, never named by
 * its state (Rif, 28 Dec 2026).
 */
export type CityDistricts = { wholeStates: string[]; cities: { name: string; lat: number; lng: number; km?: number; districts: string[] }[] }
export const CITY_DISTRICTS: Record<string, CityDistricts> = {
  india: {
    wholeStates: ['Delhi', 'Goa', 'Chandigarh', 'Puducherry'],
    cities: [
      { name: 'Navi Mumbai', lat: 19.033, lng: 73.0297, km: 12, districts: ['Raigarh', 'Thane'] },
      { name: 'Raigad', lat: 18.65, lng: 73.1, km: 70, districts: ['Raigarh'] },
      { name: 'Mumbai', lat: 19.076, lng: 72.8777, districts: ['Mumbai', 'Mumbai Suburban'] },
      { name: 'Bengaluru', lat: 12.9716, lng: 77.5946, districts: ['Bangalore', 'Bangalore Rural', 'Bengaluru Urban', 'Bengaluru Rural', 'Karnataka'] },
      { name: 'Hyderabad', lat: 17.385, lng: 78.4867, km: 40, districts: ['Hyderabad', 'Ranga Reddy', 'Sangareddy', 'Medak', 'Medchal Malkajgiri', 'Telangana'] },
      { name: 'Kolkata', lat: 22.5726, lng: 88.3639, districts: ['Kolkata', 'South Twenty Four Parganas', 'North Twenty Four Parganas', 'Haora'] },
      { name: 'Chennai', lat: 13.0827, lng: 80.2707, districts: ['Chennai', 'Kancheepuram', 'Tiruvallur'] },
      { name: 'Gurugram', lat: 28.4595, lng: 77.0266, districts: ['Gurgaon', 'Gurugram'] },
      { name: 'Noida', lat: 28.5355, lng: 77.391, districts: ['Gautam Buddha Nagar'] },
      // Its own page beside Noida (Rif, 28 Dec 2026): listed cities never merge by distance (mapCities).
      { name: 'Ghaziabad', lat: 28.6692, lng: 77.4538, districts: ['Ghaziabad'] },
      { name: 'Kochi', lat: 9.9312, lng: 76.2673, districts: ['Ernakulam'] },
      { name: 'Bhubaneswar', lat: 20.2961, lng: 85.8245, districts: ['Khordha'] },
      { name: 'Guwahati', lat: 26.1445, lng: 91.7362, districts: ['Kamrup', 'Kamrup Metropolitan'] },
      { name: 'Vijayawada', lat: 16.5062, lng: 80.648, districts: ['Krishna'] },
      { name: 'Tirupati', lat: 13.6288, lng: 79.4192, districts: ['Chittoor'] },
      { name: 'Mohali', lat: 30.7046, lng: 76.7179, districts: ['Sahibzada Ajit Singh Nagar'] },
      { name: 'Kanpur', lat: 26.4499, lng: 80.3319, districts: ['Kanpur Dehat', 'Kanpur Nagar'] },
      { name: 'Mangaluru', lat: 12.9141, lng: 74.856, districts: ['Dakshina Kannada'] },
      // One page each, at staging's address (Rif, 29 Dec 2026: production had Belgaum and Bijapur pages beside them).
      // By map point, not by name: Chhattisgarh also has a Bijapur district, 580 km away.
      { name: 'Belagavi', lat: 15.8497, lng: 74.4977, km: 100, districts: ['Belgaum', 'Belagavi'] },
      { name: 'Vijayapura', lat: 16.8302, lng: 75.71, km: 90, districts: ['Bijapur', 'Vijayapura'] },
    ],
  },
}
