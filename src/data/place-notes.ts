// One paragraph per place for its generated guide (lib/location/generatedGuide.ts):
// common public knowledge only, no figures. A place without a note simply has one
// paragraph less. Big cities use their paragraph in country-guide-drafts.ts instead.

import type { GuideMoment } from './country-guide-drafts'

export const PLACE_NOTES: Record<string, string> = {
  'malaysia/selangor': 'Selangor surrounds Kuala Lumpur and shares its daily life. Petaling Jaya, Subang Jaya, Shah Alam and Klang are cities in their own right, joined by expressways that fill twice a day with people going to work, to shop and back home.',
  'malaysia/pahang': 'Pahang is the largest state in Peninsular Malaysia. Kuantan, its capital, is the main city of the east coast, and the highlands bring visitors from the Klang Valley at weekends and through the school holidays.',
  'malaysia/kedah': 'Kedah joins the northern rice plains around Alor Setar with the industrial towns of Sungai Petani and Kulim, and with Langkawi, one of the country’s best-known island destinations.',
  'malaysia/perak': 'Perak stretches along the North–South Expressway between Kuala Lumpur and Penang. Beyond Ipoh, towns such as Taiping, Teluk Intan and Sitiawan each have a centre where local shoppers and drivers meet every day.',
  'malaysia/johor': 'Johor is Malaysia’s southern state, next to Singapore. Outside Johor Bahru, towns such as Batu Pahat, Muar, Kluang and Kulai serve their own districts, linked by the North–South Expressway and the trunk roads.',
  'malaysia/negeri-sembilan': 'Negeri Sembilan lies just south of the Klang Valley. Seremban, its capital, and Nilai are within commuting distance of Kuala Lumpur, and Port Dickson draws weekend visitors to the coast.',
  'malaysia/kelantan': 'Kelantan is in the north-east, on the border with Thailand. Kota Bharu, its capital, is the centre of trade and daily life, and families return to the state in large numbers at Hari Raya.',
  'malaysia/terengganu': 'Terengganu runs along the east coast. Kuala Terengganu is its capital, Kemaman is tied to the oil and gas industry, and the islands bring visitors through the dry months of the year.',
  'malaysia/sarawak': 'Sarawak is Malaysia’s largest state. Kuching, Sibu, Bintulu and Miri are far apart, so each one is planned as its own market with its own daily routes and gathering places.',
  'malaysia/sabah': 'Sabah is on the northern end of Borneo. Outside Kota Kinabalu, Sandakan and Tawau are the main towns of the east coast, each serving the districts around it.',
  'malaysia/putrajaya': 'Putrajaya is Malaysia’s federal administrative centre, a planned city of ministries, boulevards and lakeside precincts. Its working-day audience is made up of civil servants and the people who come to see them.',
  'malaysia/perlis': 'Perlis is Malaysia’s smallest state, in the far north on the Thai border. Kangar is its capital, and Padang Besar is a well-known border town for shoppers.',
  'malaysia/labuan': 'Labuan is an island federal territory off the coast of Sabah, with a business and offshore financial centre and a compact town where most daily journeys meet.',
}

/** A place's own holiday or season, shown first in its calendar. */
export const PLACE_MOMENTS: Record<string, GuideMoment[]> = {
  'malaysia/sabah': [{ name: 'Kaamatan harvest festival', months: [5] }],
  'malaysia/kota-kinabalu': [{ name: 'Kaamatan harvest festival', months: [5] }],
  'malaysia/labuan': [{ name: 'Kaamatan harvest festival', months: [5] }],
  'malaysia/sarawak': [{ name: 'Gawai Dayak', months: [6] }],
  'malaysia/penang': [{ name: 'Thaipusam', months: [1, 2], note: 'moves each year' }],
  'malaysia/terengganu': [{ name: 'Island season', months: [3, 4, 5, 6, 7, 8, 9] }],
}
