// India's country and city guides (22 Dec 2026), written from the live India pages so their search phrases
// stay covered on the new template (docs/specs/india-location-pages.md). Same copy rules as
// country-guide-drafts.ts: no figure that is not common public knowledge.
//
// India's site lists hold digital screens only for now, so hoardings are always "on enquiry" here:
// never write that a hoarding is in the list or on the map.
// Kerala has no guide on purpose: it is a state, its page keeps its own Sanity text.

import type { GuideCity, GuideDraft, GuideFormat, GuidePerson } from './country-guide-drafts'

const place = (name: string, lat: number, lng: number, body: string, ...bestFor: string[]): GuideCity => ({ name, lat, lng, body, bestFor })
const format = (name: string, job: string): GuideFormat => ({ name, job })
const person = (name: string, icon: string, who: string, when: string): GuidePerson => ({ name, icon, who, when })

export const INDIA_COUNTRY_GUIDE: GuideDraft = {
  status: 'draft',
  facts: [
    { value: '1.4B+', label: 'people, the largest population in the world' },
    { value: '10', label: 'cities in this guide' },
    { value: '6', label: 'outdoor formats to plan with' },
    { value: '28', label: 'states, each with its own languages and festivals' },
  ],
  digital: [
    'Digital billboard advertising in India has moved well beyond the roadside. Digital out-of-home (DOOH) screens now run in metro stations, airports, malls, office parks, cinemas and apartment buildings, so a brand can follow the same person from home to work and back.',
    'That matters in cities where the journey takes up much of the day. Mumbai, Delhi, Bengaluru and Kolkata are the established markets for billboard advertising in India, and Tier-2 and Tier-3 cities are adding screens as metro lines, highways and airports open.',
    'Digital also changes how you buy. Programmatic DOOH lets you choose screens by audience, location and time of day, change the creative while the campaign is live, and measure what each screen delivered.',
  ],
  audiences: {
    intro: [
      'Where you advertise in India is the first decision, because the country is many markets rather than one. Language, festivals and spending change from state to state, and outdoor advertising in India works best when it is planned city by city.',
      'National campaigns usually start with Mumbai, Delhi and Bengaluru, then add the cities where the brand already sells.',
    ],
    cities: [
      place('Mumbai', 19.076, 72.8777, 'India’s financial capital and the home of its film industry. Suburban trains, the metro and the airport carry a huge daily audience between Churchgate, Bandra-Kurla Complex and Andheri.', 'National launches', 'Finance and media', 'Commuter reach'),
      place('Delhi', 28.6139, 77.209, 'The capital, and the centre of a region that includes Gurugram and Noida. Government, business and retail audiences meet on the Delhi Metro, at Connaught Place and at IGI Airport.', 'National launches', 'Government and business', 'Travellers'),
      place('Bengaluru', 12.9716, 77.5946, 'India’s technology capital, still widely searched for as Bangalore. Tech parks in Whitefield and Electronic City and the streets of Koramangala reach young, well-paid professionals.', 'Technology', 'Young professionals', 'App and start-up brands'),
      place('Chennai', 13.0827, 80.2707, 'South India’s automotive and industrial centre, with a large IT corridor along OMR. Anna Salai, T. Nagar and Chennai Central cover business, shopping and rail audiences.', 'South India', 'Automotive', 'Festive retail'),
      place('Hyderabad', 17.385, 78.4867, 'A fast-growing technology and pharmaceutical hub. HITEC City and Gachibowli hold the offices; Banjara Hills and Jubilee Hills hold the premium homes, malls and restaurants.', 'Technology', 'Premium retail', 'Property'),
      place('Kolkata', 22.5726, 88.3639, 'The commercial and cultural capital of Eastern India. Park Street, Salt Lake and New Town are its key districts, and Durga Puja is one of the great outdoor advertising moments in the country.', 'Eastern India', 'Festive campaigns', 'Consumer goods'),
      place('Pune', 18.5204, 73.8567, 'A city of students, engineers and car makers, a short expressway drive from Mumbai. Hinjewadi reaches IT professionals, FC Road reaches students.', 'Students', 'IT professionals', 'Automotive'),
      place('Ahmedabad', 23.0225, 72.5714, 'Gujarat’s commercial capital, known for textiles, trading and entrepreneurs. SG Highway and the corridor to Gandhinagar carry its business audience.', 'Gujarat', 'Business owners', 'Navratri campaigns'),
      place('Jaipur', 26.9124, 75.7873, 'The Pink City, capital of Rajasthan and one corner of the Golden Triangle with Delhi and Agra. Residents and visitors share MI Road, C-Scheme and Tonk Road.', 'Tourism', 'Weddings and jewellery', 'Rajasthan'),
      place('Nagpur', 21.1458, 79.0882, 'A road and rail crossroads near the centre of the country. Sitabuldi and Wardha Road reach commuters and business travellers in a market with less advertising competition than the metros.', 'Central India', 'Regional growth', 'Logistics'),
    ],
  },
  formats: {
    intro: [
      'Outdoor advertising formats in India run from the hoarding, the country’s word for a large static billboard, to digital billboards and transit media indoors and out. The sites listed on these pages are digital screens.',
      'Hoarding advertising in India is planned on enquiry: tell us the cities, dates and budget, and our India team will come back with hoardings that fit, alone or together with digital screens.',
    ],
    list: [
      format('Digital billboard', 'LED screens on main roads and junctions. Change the message by the hour.'),
      format('Hoarding', 'Large static billboards on arterial roads and highways. Reach, held for weeks. On enquiry.'),
      format('Metro and railway media', 'Screens on platforms and concourses, seen twice a day by the same commuters.'),
      format('Airport advertising', 'Video walls and screens for business and international travellers.'),
      format('Mall advertising', 'Screens in atriums, food courts and cinemas, close to the purchase.'),
      format('Residential and office screens', 'Lobby and lift screens, seen every day by the same households and teams.'),
    ],
  },
  buying: [
    'Billboard advertising in India is bought from many media owners, often a different set in each city. Hoardings are usually booked for a fixed period; digital screens can be booked for shorter bursts, directly or programmatically.',
    'What outdoor advertising costs in India depends on the city, the location, the format and how long you run. Premium business districts and airports cost more than residential roads, so a budget goes further when the plan starts from the audience rather than from a famous site.',
    'Moving Walls works as one outdoor advertising partner across those owners. Send a brief, see the screens that reach your audience, book them in one place, and get delivery reported by screen. Site permissions and content rules differ by city and are checked before launch.',
  ],
  seasons: [
    'When you advertise in India is led by the festive season. Demand climbs from Navratri and Durga Puja to Diwali, when families buy clothes, gold, electronics and cars, and carries on into the winter wedding season.',
    'The Indian Premier League (IPL) fills the early summer. Matches move between host cities, and brands use billboards and digital screens near stadiums, metro routes and bars to join the conversation.',
    'Regional calendars matter just as much: Pongal in Chennai, Ganesh Chaturthi in Mumbai and Pune, Durga Puja in Kolkata. Most festival dates move each year, so plan against the actual calendar and book early.',
  ],
  moments: [
    { name: 'Republic Day sales and Pongal', months: [1] },
    { name: 'IPL cricket season', months: [3, 4, 5], note: 'dates change each year' },
    { name: 'Independence Day and Ganesh Chaturthi', months: [8, 9] },
    { name: 'Navratri, Durga Puja and Diwali', months: [9, 10, 11], note: 'moves each year' },
    { name: 'Wedding season', months: [11, 12, 1, 2] },
  ],
}

const HOARDINGS = (city: string) =>
  `The sites listed on this page are digital screens. Hoardings in ${city} are planned on enquiry: share your areas, dates and budget, and our India team will suggest hoardings that fit, alone or alongside digital.`

export const INDIA_CITY_GUIDES: Record<string, GuideDraft> = {
  'india/mumbai': {
    status: 'draft',
    digital: [
      'Billboard advertising in Mumbai reaches India’s financial capital at its busiest: on suburban trains, in the metro, on the Western and Eastern Express Highways and at the airport. Few cities put so many people past the same places every day.',
      'Hoardings made the city’s skyline famous, and digital out-of-home has added a second layer to it. Screens in stations, malls, offices and apartment lobbies reach people when they are standing still and have time to read.',
      'Programmatic DOOH ties the two together. You can choose screens by audience, change the message through the day, and see what each one delivered.',
    ],
    audiences: {
      intro: [
        'Where you advertise in Mumbai depends on which side of the commute you want. The city runs north to south, with homes in the suburbs and offices in Bandra-Kurla Complex, Lower Parel and Nariman Point.',
        'Churchgate, Dadar and Andheri stations carry the daily crowd; Marine Drive and Juhu Beach add evening and weekend visitors.',
      ],
      cities: [
        place('Andheri', 19.1197, 72.8464, 'The busiest interchange in the western suburbs, where the suburban railway meets the metro. Offices, studios and homes surround it, so the audience is mixed and constant.', 'Commuter reach', 'Mass brands', 'Entertainment'),
        place('Bandra', 19.0596, 72.8295, 'Shops, cafés and the homes of the film industry, next to the offices of Bandra-Kurla Complex. Premium by day and busy late into the evening.', 'Fashion and lifestyle', 'Finance', 'Premium brands'),
        place('Lower Parel', 18.9953, 72.8302, 'Former textile mills turned into offices, restaurants and malls, including Phoenix Palladium. Professionals work, shop and dine within a few streets.', 'Luxury retail', 'Office workers', 'Food and drink'),
        place('Dadar', 19.0178, 72.8478, 'The point where the Western and Central railway lines meet, with one of the city’s oldest shopping markets outside the station.', 'High frequency', 'Festive shopping', 'Consumer goods'),
        place('Juhu', 19.1075, 72.8263, 'The beach, hotels and homes along the western coast. Families and tourists fill it in the evenings and at weekends.', 'Tourism', 'Families', 'Weekend audiences'),
        place('Powai', 19.1176, 72.906, 'A planned district of offices, apartments and the IIT Bombay campus around Powai Lake, home to many young professionals.', 'Start-ups', 'Young families', 'Students'),
      ],
    },
    people: {
      intro: ['Who you reach in Mumbai changes by the hour. Office workers fill the trains at nine in the morning, and the same stations carry shoppers and cinema-goers at nine at night.'],
      list: [
        person('Rail commuters', 'commuter', 'Suburban railway and metro passengers through Churchgate, Dadar and Andheri.', 'Weekdays, both rush hours'),
        person('Office workers', 'office', 'Professionals in BKC, Lower Parel and Nariman Point.', 'Working days, all day'),
        person('Shoppers', 'shopper', 'Visitors to Phoenix Palladium, Infiniti Mall and the Bandra streets.', 'Evenings and weekends'),
        person('Air travellers', 'traveller', 'Passengers at Terminals 1 and 2 of the city’s international airport.', 'Every day, early and late'),
        person('Apartment residents', 'resident', 'Households passing lobby and lift screens on the way out and home.', 'Mornings and evenings'),
        person('Visitors and tourists', 'tourist', 'People at the Gateway of India, Marine Drive and Juhu Beach.', 'Evenings, peaks in winter'),
      ],
    },
    formats: {
      intro: ['Outdoor advertising formats in Mumbai follow the journey: hoardings on the highways, transit media in the Mumbai Metro and railway stations, and digital billboards in malls, offices and homes.', HOARDINGS('Mumbai')],
      list: [
        format('Digital billboard', 'LED screens on main roads and in business districts such as BKC.'),
        format('Metro and railway media', 'Video walls and screens in concourses and ticket halls.'),
        format('Airport advertising', 'Large-format screens in arrivals, departures and baggage halls.'),
        format('Mall media', 'Atrium and food court screens, close to the till.'),
        format('Residential and office screens', 'Lobby and lift screens that the same people see daily.'),
        format('Hoarding', 'Large static billboards on the express highways. On enquiry.'),
      ],
    },
    seasons: [
      'When you advertise in Mumbai follows its festivals. Ganesh Chaturthi brings the whole city onto the streets, and Diwali fills its markets and malls a few weeks later.',
      'Cricket season is the other peak. During the IPL, Mumbai Indians matches at Wankhede Stadium lift footfall on trains, in bars and around South Mumbai. Allow extra time in the monsoon, from June to September, when outdoor work slows.',
    ],
    moments: [
      { name: 'IPL cricket season', months: [3, 4, 5] },
      { name: 'Ganesh Chaturthi', months: [8, 9], note: 'moves each year' },
      { name: 'Navratri and Diwali', months: [9, 10, 11], note: 'moves each year' },
      { name: 'Weddings, Christmas and New Year', months: [11, 12, 1] },
    ],
  },

  'india/delhi': {
    status: 'draft',
    digital: [
      'Billboard advertising in Delhi reaches India’s political capital and one of its largest consumer markets. The city draws workers, students and shoppers from across the capital region every day, by metro, by ring road and through IGI Airport.',
      'Digital hoarding and DOOH screens let a brand meet them along the way. Metro stations and airport terminals hold people long enough to read a message; malls and office districts reach them close to a purchase.',
      'With programmatic DOOH, a Delhi campaign can be scheduled by time or day, change creative while it runs, and report impressions for each screen.',
    ],
    audiences: {
      intro: [
        'Where you advertise in Delhi decides whether you meet people at work, shopping or in transit. Connaught Place and Nehru Place are the business hubs, Janpath and Rohini the shopping districts, and the Delhi Metro links them all.',
        'The best locations for hoardings in Delhi and for digital screens are often the same ones: the approaches to these hubs, and the routes to IGI Airport.',
      ],
      cities: [
        place('Connaught Place', 28.6315, 77.2167, 'The colonnaded centre of New Delhi, with offices, shops and one of the metro’s busiest interchanges. Janpath market and India Gate are close by.', 'Premium retail', 'Office workers', 'Tourists'),
        place('Nehru Place', 28.5494, 77.2517, 'The capital’s best-known electronics market and a dense office district in the south of the city.', 'Technology', 'B2B', 'Small businesses'),
        place('Saket', 28.5245, 77.2066, 'South Delhi’s mall district, home to Select CITYWALK. Affluent families and young shoppers stay for hours.', 'Fashion', 'Premium brands', 'Families'),
        place('Lajpat Nagar', 28.5677, 77.2433, 'A long-established market for clothes and home goods beside a busy metro interchange.', 'Festive shopping', 'Mass retail', 'Commuters'),
        place('Rohini', 28.7383, 77.0822, 'A large planned residential district in the north-west, with its own malls, cinemas and metro stations.', 'Households', 'Education', 'Local retail'),
        place('Dwarka', 28.5921, 77.046, 'One of the largest residential areas in the capital, beside the airport and on the metro’s Blue Line.', 'Families', 'Property', 'Air travellers'),
      ],
    },
    people: {
      intro: ['Who you reach in Delhi depends on the route. The metro carries every kind of commuter, while the airport, malls and business districts each narrow the audience.'],
      list: [
        person('Metro commuters', 'commuter', 'Delhi Metro passengers at interchanges and suburban stations.', 'Weekdays, both rush hours'),
        person('Office workers', 'office', 'Government and private staff around Connaught Place, ITO and Nehru Place.', 'Working days'),
        person('Shoppers', 'shopper', 'Visitors to Select CITYWALK, Vegas Mall and the Janpath market.', 'Evenings and weekends'),
        person('Air travellers', 'traveller', 'Domestic and international passengers at IGI Airport.', 'Every day'),
        person('Students', 'student', 'University and coaching students in the north and south of the city.', 'Term time'),
        person('Drivers', 'driver', 'Traffic on the Ring Road and the routes to Gurugram and Noida.', 'Mornings and evenings'),
      ],
    },
    formats: {
      intro: ['Outdoor advertising formats in Delhi are strongest where people wait. Airport advertising and metro station screens lead, and digital displays also work in food courts and at traffic junctions.', HOARDINGS('Delhi')],
      list: [
        format('Metro advertising', 'Screens and panels at Delhi Metro stations across the network.'),
        format('Airport advertising', 'Video walls in arrivals and departures at IGI Airport.'),
        format('Mall media', 'Screens in atriums, food courts and cinemas.'),
        format('Digital billboard', 'LED screens at junctions and in commercial districts.'),
        format('Residential and office screens', 'Lobby and lift screens, seen daily by the same people.'),
        format('Hoarding', 'Large static billboards on arterial roads. On enquiry.'),
      ],
    },
    seasons: [
      'When you advertise in Delhi, Diwali comes first. Markets and malls are at their fullest in the weeks before it, and wedding season keeps them busy into winter.',
      'IPL matches at Arun Jaitley Stadium lift movement around ITO, Connaught Place and the metro in early summer. Winter fog can delay flights and slow roads, which means longer waits in terminals and stations.',
    ],
    moments: [
      { name: 'Republic Day', months: [1] },
      { name: 'IPL cricket season', months: [3, 4, 5] },
      { name: 'Independence Day', months: [8] },
      { name: 'Dussehra and Diwali', months: [10, 11], note: 'moves each year' },
      { name: 'Wedding season', months: [11, 12, 1, 2] },
    ],
  },

  'india/bengaluru': {
    status: 'draft',
    digital: [
      'Billboard advertising in Bengaluru, or Bangalore as many still search for it, reaches the workforce behind India’s technology industry. Large tech parks, a growing metro and long commutes give outdoor media time to work.',
      'Hoardings in Bangalore stand on the main approaches, from Hebbal Flyover to Marathahalli Junction. Digital screens take over inside: in tech parks, malls, apartment blocks and Namma Metro stations.',
      'The audience is quick to respond to digital formats. Programmatic advertising in Bangalore lets a brand pick screens by audience and time, and pair them with a mobile campaign.',
    ],
    audiences: {
      intro: [
        'Where you advertise in Bangalore usually starts with where people work. Whitefield, Electronic City and Outer Ring Road hold the offices; MG Road, Brigade Road and Indiranagar take over in the evening.',
        'Airport Road, Sarjapur Road and Jayanagar add travellers and residents to the plan.',
      ],
      cities: [
        place('Whitefield', 12.9698, 77.75, 'A district of tech parks, malls and apartments in the east, now linked by the metro’s Purple Line. High-income professionals live and work here.', 'Technology', 'Property', 'Premium households'),
        place('Koramangala', 12.9352, 77.6245, 'The neighbourhood most associated with the city’s start-ups, full of cafés, colleges and co-working offices.', 'App brands', 'Young audiences', 'Food delivery'),
        place('Electronic City', 12.8452, 77.6602, 'A large technology campus district in the south, where thousands of staff arrive by the same few roads each morning.', 'IT professionals', 'Recruitment', 'B2B'),
        place('MG Road', 12.9756, 77.6066, 'The city’s landmark commercial street, beside Brigade Road’s shops, restaurants and nightlife and a central metro station.', 'Retail', 'Nightlife', 'Visitors'),
        place('Hebbal', 13.0358, 77.597, 'The flyover that connects the airport road to the rest of the city, crossed by travellers and daily commuters.', 'Air travellers', 'Large-format reach', 'Commuters'),
        place('Indiranagar', 12.9784, 77.6408, 'A residential area turned dining and shopping destination, busiest on evenings and weekends.', 'Lifestyle', 'Food and drink', 'Fashion'),
      ],
    },
    people: {
      intro: ['Who you reach in Bengaluru is younger and better paid than in most cities, and spends a long time in traffic. That combination makes frequency easy to build.'],
      list: [
        person('IT professionals', 'office', 'Staff in Whitefield, Electronic City and along Outer Ring Road.', 'Working days, all day'),
        person('Drivers', 'driver', 'Commuters on Outer Ring Road, Hosur Road and Airport Road.', 'Long morning and evening peaks'),
        person('Metro passengers', 'commuter', 'Namma Metro users through Majestic and MG Road.', 'Both rush hours'),
        person('Apartment residents', 'resident', 'Families in gated communities with lobby and lift screens.', 'Mornings and evenings'),
        person('Shoppers', 'shopper', 'Visitors to Phoenix Marketcity, Orion Mall and Brigade Road.', 'Evenings and weekends'),
        person('Students', 'student', 'College audiences around Koramangala and Jayanagar.', 'Term time'),
      ],
    },
    formats: {
      intro: ['Outdoor advertising formats in Bengaluru suit a city that lives in the business park, the mall and the apartment block as much as on the road.', HOARDINGS('Bangalore')],
      list: [
        format('Tech park screens', 'Digital screens in receptions, food courts and lifts.'),
        format('Residential screens', 'Lobby and lift screens in apartment communities.'),
        format('Digital billboard', 'LED screens on main roads and commercial streets.'),
        format('Metro and transit media', 'Namma Metro stations and bus shelters.'),
        format('Mall media', 'Atrium, entrance and cinema screens.'),
        format('Hoarding', 'Large static billboards on Airport Road and the ring roads. On enquiry.'),
      ],
    },
    seasons: [
      'When you advertise in Bengaluru, look at both the festival calendar and the office one. Dasara and Diwali drive shopping, and launches and hiring campaigns gather around the start of the financial year in April.',
      'Royal Challengers Bengaluru matches at M. Chinnaswamy Stadium make the IPL a local event, a short walk from MG Road.',
    ],
    moments: [
      { name: 'IPL cricket season', months: [3, 4, 5] },
      { name: 'Independence Day sales', months: [8] },
      { name: 'Dasara and Diwali', months: [9, 10, 11], note: 'moves each year' },
      { name: 'Christmas and New Year on Brigade Road', months: [12] },
    ],
  },

  'india/chennai': {
    status: 'draft',
    digital: [
      'Billboard advertising in Chennai reaches one of South India’s main commercial centres, built on cars, manufacturing, healthcare and IT. Hoardings line the approaches on GST Road and ECR, and digital screens reach people once they arrive.',
      'Digital billboard advertising in Chennai is strongest in transit and indoors: the airport, Chennai Central and Egmore stations, malls, cinemas and the offices of the OMR corridor.',
      'Because screens can be scheduled by place and time, one campaign can speak to office workers in the morning and families at the mall in the evening.',
    ],
    audiences: {
      intro: [
        'Where you advertise in Chennai follows its main roads. Anna Salai, still called Mount Road, joins the older business areas, and OMR is the technology corridor to the south.',
        'Guindy, Velachery, T. Nagar and Anna Nagar mix homes, shops and offices, which suits brands that want a broad audience.',
      ],
      cities: [
        place('T. Nagar', 13.0418, 80.2341, 'One of India’s best-known shopping districts for silk, gold and clothes, and at its fullest before Pongal and Diwali.', 'Jewellery and fashion', 'Festive retail', 'Families'),
        place('OMR', 12.9121, 80.2279, 'Old Mahabalipuram Road, the city’s IT corridor, lined with offices, apartments and food courts.', 'IT professionals', 'Property', 'B2B'),
        place('Guindy', 13.0067, 80.2206, 'An industrial and office district where the metro, suburban rail and the airport road come together.', 'Commuters', 'Business audiences', 'Industry'),
        place('Velachery', 12.9815, 80.218, 'A fast-growing residential area with Phoenix Marketcity, Palladium and multiplex cinemas.', 'Malls and cinema', 'Young families', 'Lifestyle'),
        place('Anna Nagar', 13.085, 80.2101, 'A well-planned, affluent residential district with its own high street, colleges and metro stations.', 'Affluent households', 'Education', 'Food and drink'),
        place('Egmore', 13.0732, 80.2609, 'The central rail district, close to Chennai Central, hotels and government offices.', 'Rail passengers', 'Regional travellers', 'High frequency'),
      ],
    },
    people: {
      intro: ['Who you reach in Chennai is a balance of industry, IT and family shoppers, with strong loyalty to local brands and the Tamil language.'],
      list: [
        person('IT professionals', 'office', 'Office workers along OMR and in Guindy.', 'Working days'),
        person('Rail and metro passengers', 'commuter', 'Travellers through Chennai Central, Egmore and the metro.', 'Both rush hours'),
        person('Festive shoppers', 'shopper', 'Families buying silk, gold and gifts in T. Nagar.', 'Weekends and festival weeks'),
        person('Air travellers', 'traveller', 'Domestic and international passengers at Chennai airport.', 'Every day'),
        person('Moviegoers', 'nightlife', 'Cinema audiences at malls and multiplexes.', 'Evenings and release weekends'),
        person('Residents', 'resident', 'Households in Anna Nagar, Velachery and the southern suburbs.', 'Mornings and evenings'),
      ],
    },
    formats: {
      intro: ['Outdoor advertising formats in Chennai range from highway hoardings to transit media and to digital screens in hospitals, cinemas and homes.', HOARDINGS('Chennai')],
      list: [
        format('Airport advertising', 'Screens at arrivals, aerobridges and baggage belts.'),
        format('Railway and metro media', 'Screens at Chennai Central, Egmore and metro stations.'),
        format('Mall and cinema media', 'Express Avenue, Phoenix and multiplex screens.'),
        format('Digital billboard', 'LED screens on commercial roads.'),
        format('Office and residential screens', 'Receptions, food courts, lobbies and lifts.'),
        format('Hoarding', 'Large static billboards on GST Road, ECR and Anna Salai. On enquiry.'),
      ],
    },
    seasons: [
      'When you advertise in Chennai, plan around Pongal in January, Tamil New Year in April and Diwali. T. Nagar’s stores trade hardest in the weeks before each.',
      'The Chennai Super Kings make IPL season a city-wide moment, well beyond the stadium. The north-east monsoon brings heavy rain from October to December, so indoor screens are a useful part of an autumn plan.',
    ],
    moments: [
      { name: 'Pongal', months: [1] },
      { name: 'IPL and Tamil New Year', months: [3, 4, 5] },
      { name: 'Diwali', months: [10, 11], note: 'moves each year' },
      { name: 'Margazhi music season', months: [12, 1] },
    ],
  },

  'india/hyderabad': {
    status: 'draft',
    digital: [
      'Billboard advertising in Hyderabad reaches one of India’s fastest-growing cities. Technology and pharmaceutical companies have filled the west of the city with offices, and homes, malls and metro stations have followed.',
      'Roadside hoardings cover the main arteries, while digital out-of-home adds screens at Rajiv Gandhi International Airport, on the Hyderabad Metro network, at fuel stations and in malls and offices.',
      'As an outdoor advertising agency in Hyderabad, Moving Walls plans, books and measures both, with delivery reported so you can see what ran and where.',
    ],
    audiences: {
      intro: [
        'Where you advertise in Hyderabad depends on whether you want the new city or the old one. HITEC City, Gachibowli and Madhapur are the IT corridors; Ameerpet, LB Nagar and Secunderabad carry the wider population.',
        'Banjara Hills and Jubilee Hills are the premium addresses, and Kompally is growing quickly to the north.',
      ],
      cities: [
        place('HITEC City', 17.4435, 78.3772, 'The heart of the technology district, beside Madhapur’s offices, restaurants and malls, with its own metro station.', 'IT professionals', 'B2B', 'App brands'),
        place('Gachibowli', 17.4401, 78.3489, 'Campuses, the Financial District and new apartment towers, home to many of the city’s highest earners.', 'Finance', 'Property', 'Premium households'),
        place('Banjara Hills', 17.4156, 78.4347, 'An established premium district of homes, hospitals, boutiques and hotels.', 'Luxury', 'Healthcare', 'Jewellery'),
        place('Jubilee Hills', 17.4326, 78.4071, 'Restaurants, cafés and the homes of the Telugu film industry. Busiest after dark.', 'Lifestyle', 'Entertainment', 'Food and drink'),
        place('Ameerpet', 17.4375, 78.4483, 'The interchange of two metro lines and the city’s best-known district for training institutes.', 'Students', 'Commuters', 'Education'),
        place('Secunderabad', 17.4399, 78.4983, 'The twin city, with a major railway station, markets and long-established neighbourhoods.', 'Rail passengers', 'Mass retail', 'Families'),
      ],
    },
    people: {
      intro: ['Who you reach in Hyderabad ranges from software engineers to students and pilgrims to its heritage sights, often within a few kilometres.'],
      list: [
        person('IT professionals', 'office', 'Staff in HITEC City, Madhapur and the Financial District.', 'Working days'),
        person('Metro commuters', 'commuter', 'Hyderabad Metro passengers through Ameerpet and LB Nagar.', 'Both rush hours'),
        person('Students', 'student', 'Learners around Ameerpet and Osmania University.', 'Term time'),
        person('Shoppers', 'shopper', 'Mall and high-street visitors in Banjara Hills and Jubilee Hills.', 'Evenings and weekends'),
        person('Air travellers', 'traveller', 'Passengers at Rajiv Gandhi International Airport.', 'Every day'),
        person('Visitors', 'tourist', 'Tourists at Charminar, Golconda Fort and the film city.', 'Weekends and holidays'),
      ],
    },
    formats: {
      intro: ['Outdoor advertising formats in Hyderabad cover the drive, the time spent at work and in malls, and the ride through Hyderabad Metro stations.', HOARDINGS('Hyderabad')],
      list: [
        format('Digital billboard', 'LED screens in the IT corridors and on main roads.'),
        format('Metro advertising', 'Screens in stations and on the Hyderabad Metro network.'),
        format('Airport advertising', 'Screens in arrivals, departures and transit areas.'),
        format('Mall and cinema media', 'Screens in malls and multiplexes.'),
        format('Office and residential screens', 'Receptions, food courts, lobbies and lifts.'),
        format('Hoarding', 'Large static billboards on arterial roads. On enquiry.'),
      ],
    },
    seasons: [
      'When you advertise in Hyderabad, three calendars overlap: Bonalu in summer, Bathukamma and Dussehra in autumn, and Ramadan, when the streets around Charminar stay busy past midnight.',
      'Sunrisers Hyderabad home matches at Rajiv Gandhi International Cricket Stadium bring traffic to the east of the city during the IPL.',
    ],
    moments: [
      { name: 'Ramadan', months: [2, 3], note: 'moves each year' },
      { name: 'IPL cricket season', months: [3, 4, 5] },
      { name: 'Bonalu', months: [7, 8] },
      { name: 'Bathukamma, Dussehra and Diwali', months: [9, 10, 11], note: 'moves each year' },
    ],
  },

  'india/kolkata': {
    status: 'draft',
    digital: [
      'Billboard advertising in Kolkata reaches the commercial and cultural capital of Eastern India. The city moves by train, metro, tram and road, and its markets, stations and river crossings are busy from early morning.',
      'Hoarding advertising in Kolkata has long shaped its main streets. Digital out-of-home now adds video walls at Kolkata Airport, screens in malls such as City Centre, and displays in offices and apartment buildings.',
      'DOOH gives a campaign room to change: different messages by location, by time of day, or for a single match or festival evening.',
    ],
    audiences: {
      intro: [
        'Where you advertise in Kolkata depends on the crowd you want. BBD Bagh and Park Street are the older business and leisure districts; Salt Lake and New Town are the newer centres for offices and homes.',
        'Alipore, Beliaghata and the EM Bypass link the two, and carry steady traffic all day.',
      ],
      cities: [
        place('Park Street', 22.5521, 88.352, 'The city’s most famous street for restaurants, hotels and nightlife, and the centre of its Christmas celebrations.', 'Food and drink', 'Premium brands', 'Evening audiences'),
        place('Salt Lake', 22.5867, 88.4171, 'A planned township with Sector V’s IT offices, City Centre mall and a stadium.', 'IT professionals', 'Families', 'Retail'),
        place('New Town', 22.5815, 88.4617, 'A modern district of offices, apartments, malls and convention centres on the way to the airport.', 'Property', 'Business audiences', 'Young families'),
        place('BBD Bagh', 22.5726, 88.3498, 'The historic administrative and banking district, a short walk from the river and Howrah Bridge.', 'Finance', 'Government', 'Commuters'),
        place('Alipore', 22.5312, 88.3308, 'An affluent, green residential area with hotels, clubs and the zoo.', 'Affluent households', 'Luxury', 'Visitors'),
        place('Beliaghata', 22.5646, 88.3941, 'A dense neighbourhood between Sealdah station and the EM Bypass.', 'Mass reach', 'Commuters', 'Local retail'),
      ],
    },
    people: {
      intro: ['Who you reach in Kolkata is a wide mix, and it is a city that walks, shops locally and stays out late in festival weeks.'],
      list: [
        person('Rail and metro passengers', 'commuter', 'Travellers through Howrah, Sealdah and the metro.', 'Both rush hours'),
        person('Office workers', 'office', 'Staff in BBD Bagh, Sector V and New Town.', 'Working days'),
        person('Shoppers', 'shopper', 'Visitors to Salt Lake’s malls and the older markets.', 'Evenings and weekends'),
        person('Air travellers', 'traveller', 'Passengers at Kolkata Airport, at check-in and baggage claim.', 'Every day'),
        person('Residents', 'resident', 'Households in apartment buildings with lobby screens.', 'Mornings and evenings'),
        person('Festival crowds', 'family', 'Families visiting pandals during Durga Puja.', 'Autumn, day and night'),
      ],
    },
    formats: {
      intro: ['Outdoor advertising formats in Kolkata work best as a mix. An OOH campaign here often pairs roadside for reach with stations for frequency, and indoor advertising in malls for attention.', HOARDINGS('Kolkata')],
      list: [
        format('Airport advertising', 'Video walls at check-in and baggage belts.'),
        format('Digital billboard', 'LED screens on busy routes such as the EM Bypass.'),
        format('Railway and transit media', 'Screens and panels at stations and transport hubs.'),
        format('Mall and cinema media', 'Screens at City Centre and Salt Lake’s malls.'),
        format('Residential and office screens', 'Lobby and lift screens.'),
        format('Hoarding', 'Large static billboards on arterial roads such as Alipore Road. On enquiry.'),
      ],
    },
    seasons: [
      'When you advertise in Kolkata, Durga Puja stands above everything else. For days the whole city is outdoors, day and night, and the best positions are booked well ahead.',
      'IPL season brings the Kolkata Knight Riders to Eden Gardens, and Park Street’s Christmas lights close the year.',
    ],
    moments: [
      { name: 'IPL cricket season', months: [3, 4, 5] },
      { name: 'Poila Boishakh', months: [4] },
      { name: 'Durga Puja and Diwali', months: [9, 10, 11], note: 'moves each year' },
      { name: 'Christmas on Park Street', months: [12] },
    ],
  },

  'india/pune': {
    status: 'draft',
    digital: [
      'Billboard advertising in Pune reaches students, engineers and business travellers in a city known both as the “Oxford of the East” and as a centre for car making and software.',
      'Hoardings in Pune take the long roads: the Mumbai–Pune Expressway and Pune–Solapur Road. Digital screens work closer in, at Pune Metro stations, malls, tech parks and apartment communities.',
      'Programmatic DOOH makes it possible to run different messages for campus and office audiences, by location, time of day or even the weather.',
    ],
    audiences: {
      intro: [
        'Where you advertise in Pune is a choice between campus, office and home. Hinjewadi and Kharadi hold the IT parks, FC Road and JM Road the students, and Koregaon Park and Kalyani Nagar the restaurants and premium homes.',
        'Pimpri-Chinchwad, to the north-west, is an industrial city in its own right and belongs in any plan for wide reach.',
      ],
      cities: [
        place('Hinjewadi', 18.5913, 73.7389, 'The city’s largest IT park, with a daily tide of staff on a few access roads.', 'IT professionals', 'Automotive', 'Finance'),
        place('Koregaon Park', 18.5362, 73.894, 'Restaurants, boutique hotels and leafy lanes, with an affluent crowd after dark.', 'Premium lifestyle', 'Food and drink', 'Nightlife'),
        place('Viman Nagar', 18.5679, 73.9143, 'Beside the airport, with a large mall, colleges and offices.', 'Air travellers', 'Young shoppers', 'Hotels'),
        place('Baner', 18.559, 73.7868, 'With neighbouring Balewadi, a fast-growing area of new homes, start-ups and restaurants.', 'Property', 'Young families', 'Fitness'),
        place('Shivajinagar', 18.5308, 73.8475, 'The central district around FC Road and JM Road, with colleges, cafés, shops and a metro interchange.', 'Students', 'Fashion', 'Commuters'),
        place('Kharadi', 18.5515, 73.9348, 'An eastern business district of tech parks and new apartment towers.', 'Office workers', 'Property', 'Technology'),
      ],
    },
    people: {
      intro: ['Who you reach in Pune is notably young. Universities bring students from all over India, and many stay to work in the city’s IT and engineering firms.'],
      list: [
        person('Students', 'student', 'University and college students around FC Road and Viman Nagar.', 'Term time, afternoons and evenings'),
        person('IT professionals', 'office', 'Staff in Hinjewadi, Kharadi and Baner.', 'Working days'),
        person('Industrial workforce', 'driver', 'Automotive and manufacturing teams in Pimpri-Chinchwad.', 'Shift changes'),
        person('Metro commuters', 'commuter', 'Pune Metro passengers on the Purple and Aqua Lines.', 'Both rush hours'),
        person('Shoppers', 'shopper', 'Visitors to Phoenix Mall of the Millennium and Seasons Mall.', 'Evenings and weekends'),
        person('Apartment residents', 'resident', 'Families in gated communities with lobby screens.', 'Mornings and evenings'),
      ],
    },
    formats: {
      intro: ['Outdoor advertising formats in Pune suit a city spread between campuses, tech parks and new suburbs, where outdoor media and digital displays reach people on long daily trips.', HOARDINGS('Pune')],
      list: [
        format('Digital billboard', 'LED screens in Hinjewadi, Koregaon Park and on main roads.'),
        format('Residential screens', 'Lobby and lift screens in housing communities.'),
        format('Mall media', 'Atrium, entrance and food court screens.'),
        format('Metro and transit media', 'Pune Metro stations, buses and bus shelters.'),
        format('Office screens', 'Tech park receptions and cafeterias.'),
        format('Hoarding', 'Large static billboards on the expressway and highways. On enquiry.'),
      ],
    },
    seasons: [
      'When you advertise in Pune, Ganesh Chaturthi is the high point: the city’s public celebrations are among the oldest and largest in the country.',
      'The academic year is the second calendar. June and July bring new students, and with them demand for phones, banking, food delivery and rented homes. Diwali and the wedding season follow.',
    ],
    moments: [
      { name: 'IPL cricket season', months: [3, 4, 5] },
      { name: 'Start of the academic year', months: [6, 7] },
      { name: 'Ganesh Chaturthi', months: [8, 9], note: 'moves each year' },
      { name: 'Diwali and weddings', months: [10, 11, 12] },
    ],
  },

  'india/ahmedabad': {
    status: 'draft',
    digital: [
      'Billboard advertising in Ahmedabad reaches Gujarat’s commercial capital, a city of traders, manufacturers and a new generation of technology and retail businesses.',
      'Its audience is spread out. Commercial roads, residential districts, malls and the corridor to Gandhinagar each carry their own crowd, so a plan with several digital screens usually beats one with a single large hoarding.',
      'Programmatic DOOH in Ahmedabad lets you choose those screens by audience, location and time, and adjust them while the campaign is live.',
    ],
    audiences: {
      intro: [
        'Where you advertise in Ahmedabad starts west of the Sabarmati. SG Highway, C.G. Road and Ashram Road are the main commercial roads, and Satellite brings homes and shops together.',
        'Airport Road and the Ahmedabad–Gandhinagar corridor add travellers, government staff and commuters between the two cities.',
      ],
      cities: [
        place('SG Highway', 23.0469, 72.5166, 'The city’s main growth corridor, with offices, showrooms, hospitals and malls along a busy commuter road.', 'Business audiences', 'Automotive', 'Property'),
        place('C.G. Road', 23.0276, 72.5571, 'A long-standing shopping street for jewellery, clothes and dining, with offices above the shops.', 'Fashion and jewellery', 'Retail', 'Professionals'),
        place('Ashram Road', 23.0368, 72.5694, 'A central business road along the river, near the Sabarmati Riverfront and government offices.', 'Office workers', 'Finance', 'Commuters'),
        place('Satellite', 23.0305, 72.5178, 'A large residential and commercial area of families, schools, cafés and shops.', 'Families', 'Education', 'Local retail'),
        place('Bodakdev', 23.0393, 72.5083, 'An affluent district of apartments, offices and restaurants beside SG Highway.', 'Affluent households', 'Lifestyle', 'Start-ups'),
        place('Maninagar', 22.9962, 72.5996, 'A busy, established neighbourhood in the east, around Kankaria Lake.', 'Mass reach', 'Families', 'Festive retail'),
      ],
    },
    people: {
      intro: ['Who you reach in Ahmedabad includes an unusually high share of business owners, alongside families, students and visitors.'],
      list: [
        person('Business owners', 'office', 'Traders and entrepreneurs around C.G. Road, Ashram Road and SG Highway.', 'Working days'),
        person('Drivers', 'driver', 'Commuters on SG Highway and between the city and Gandhinagar.', 'Mornings and evenings'),
        person('Shoppers', 'shopper', 'Mall and high-street visitors on the west side.', 'Evenings and weekends'),
        person('Air travellers', 'traveller', 'Passengers at Sardar Vallabhbhai Patel International Airport.', 'Every day'),
        person('Residents', 'resident', 'Families in Satellite, Bodakdev and the newer suburbs.', 'Mornings and evenings'),
        person('Cricket fans', 'nightlife', 'Crowds travelling to Narendra Modi Stadium.', 'Match days'),
      ],
    },
    formats: {
      intro: ['Outdoor advertising formats in Ahmedabad are led by the road, with DOOH campaigns in malls, transit and apartments adding closer contact.', HOARDINGS('Ahmedabad')],
      list: [
        format('Digital billboard', 'LED screens on commercial roads and business corridors.'),
        format('Transit media', 'Metro, bus rapid transit and key movement corridors.'),
        format('Airport advertising', 'Screens for business and leisure travellers.'),
        format('Mall media', 'Screens close to the point of purchase.'),
        format('Residential and office screens', 'Lobby and lift screens.'),
        format('Hoarding', 'Large static billboards on SG Highway and other routes. On enquiry.'),
      ],
    },
    seasons: [
      'When you advertise in Ahmedabad, Navratri comes first: nine nights of garba that keep the whole city out late. Diwali and the Gujarati New Year follow within weeks.',
      'In January the Uttarayan kite festival fills rooftops and draws visitors. Big matches at Narendra Modi Stadium, including IPL fixtures, bring spectators from across the country.',
    ],
    moments: [
      { name: 'Uttarayan kite festival', months: [1] },
      { name: 'IPL cricket season', months: [3, 4, 5] },
      { name: 'Navratri', months: [9, 10], note: 'moves each year' },
      { name: 'Diwali and Gujarati New Year', months: [10, 11], note: 'moves each year' },
    ],
  },

  'india/jaipur': {
    status: 'draft',
    digital: [
      'Billboard advertising in Jaipur speaks to two audiences at once: the residents of Rajasthan’s capital, and the visitors who come to the Pink City all year.',
      'They share the same roads. Digital billboards on MI Road, in C-Scheme and along Tonk Road reach shoppers and office workers, while highway hoardings on the Jaipur–Ajmer Road meet traffic from Delhi and the rest of the state.',
      'Programmatic DOOH suits a market with seasons this clear: spend more when visitors arrive, and change the message between day and evening.',
    ],
    audiences: {
      intro: [
        'Where you advertise in Jaipur depends on whether you want residents, visitors or both. MI Road and C-Scheme serve both, Malviya Nagar and Tonk Road lean towards residents, and the airport towards travellers.',
        'As part of the Golden Triangle with Delhi and Agra, the city also works well inside a wider North India plan.',
      ],
      cities: [
        place('MI Road', 26.9157, 75.81, 'A historic commercial street of jewellers, hotels and restaurants at the edge of the walled city.', 'Jewellery', 'Tourism', 'Hospitality'),
        place('C-Scheme', 26.9073, 75.8009, 'The city’s central district for offices, cafés and premium retail.', 'Professionals', 'Premium retail', 'Food and drink'),
        place('Malviya Nagar', 26.8548, 75.8243, 'A residential and shopping area in the south, close to large malls and the airport.', 'Families', 'Mall shoppers', 'Education'),
        place('Tonk Road', 26.8496, 75.7989, 'The main road south to the airport, lined with offices, hotels and showrooms.', 'Commuters', 'Automotive', 'Air travellers'),
        place('Vaishali Nagar', 26.9115, 75.7433, 'A growing residential district in the west with a busy shopping street of its own.', 'Young families', 'Local retail', 'Property'),
        place('Mansarovar', 26.8505, 75.7628, 'One of the largest planned housing areas in the city, on the metro line.', 'Households', 'Commuters', 'Mass reach'),
      ],
    },
    people: {
      intro: ['Who you reach in Jaipur changes with the season. Tourists and wedding guests arrive in the cooler months; residents and students are there all year.'],
      list: [
        person('Tourists', 'tourist', 'Visitors to Hawa Mahal, Amber Fort and the old city bazaars.', 'October to March'),
        person('Shoppers', 'shopper', 'Buyers of jewellery, textiles and gifts on and around MI Road.', 'Evenings and weekends'),
        person('Office workers', 'office', 'Government and private staff in C-Scheme and along Tonk Road.', 'Working days'),
        person('Drivers', 'driver', 'City and intercity traffic on Tonk Road and the Ajmer Road.', 'Mornings and evenings'),
        person('Air travellers', 'traveller', 'Passengers at Jaipur International Airport.', 'Every day'),
        person('Families', 'family', 'Residents of Malviya Nagar, Mansarovar and Vaishali Nagar.', 'Evenings and weekends'),
      ],
    },
    formats: {
      intro: ['Outdoor advertising formats in Jaipur combine DOOH campaigns in the city centre with highway positions on the routes in.', HOARDINGS('Jaipur')],
      list: [
        format('Digital billboard', 'LED screens on the main roads, with messages by time of day.'),
        format('Mall media', 'Screens in Malviya Nagar and C-Scheme.'),
        format('Transit media', 'Placements across the city’s transport network.'),
        format('Airport advertising', 'Screens for visitors at arrival and departure.'),
        format('Residential and office screens', 'Lobby and lift screens.'),
        format('Highway hoarding', 'Large static billboards on the Jaipur–Ajmer Road. On enquiry.'),
      ],
    },
    seasons: [
      'When you advertise in Jaipur, think October to March. Cooler weather brings visitors, weddings and events, including the Jaipur Literature Festival in the new year.',
      'Diwali lights up the old city’s markets, and Teej and Gangaur are the festivals that belong to Rajasthan. Rajasthan Royals matches add an IPL peak.',
    ],
    moments: [
      { name: 'Jaipur Literature Festival', months: [1, 2] },
      { name: 'Gangaur and IPL', months: [3, 4, 5] },
      { name: 'Teej', months: [7, 8], note: 'moves each year' },
      { name: 'Diwali, tourism and weddings', months: [10, 11, 12] },
    ],
  },

  'india/nagpur': {
    status: 'draft',
    digital: [
      'Billboard advertising in Nagpur reaches the main commercial and transport hub of central India, where national road and rail routes cross.',
      'Digital out-of-home gives brands a way into the city beyond roadside hoardings, with screens near Metro stations, on commercial roads such as Wardha Road and around the airport.',
      'For brands growing outside the largest metros, hoarding advertising in Nagpur and DOOH together build visibility in a market with less competition for attention.',
    ],
    audiences: {
      intro: [
        'Where you advertise in Nagpur follows two lines: the centre around Sitabuldi and the railway station, and the road south to the airport and MIHAN.',
        'Kamptee Road, Hingna Road and Amravati Road carry industrial, student and intercity traffic on the other sides of the city.',
      ],
      cities: [
        place('Sitabuldi', 21.1435, 79.0838, 'The central market and Metro interchange, close to Variety Square and Nagpur Junction station.', 'Shoppers', 'Commuters', 'Mass reach'),
        place('Wardha Road', 21.105, 79.067, 'The corridor from the centre to the airport and MIHAN, with hotels, hospitals and offices.', 'Business audiences', 'Property', 'Travellers'),
        place('Dharampeth', 21.1409, 79.0605, 'An established, well-off neighbourhood known for its shops, cafés and colleges.', 'Affluent households', 'Fashion', 'Students'),
        place('Sadar', 21.1622, 79.0789, 'A long-standing commercial district of offices, restaurants and showrooms.', 'Office workers', 'Food and drink', 'Retail'),
        place('Hingna Road', 21.1115, 79.0008, 'The western route to the industrial area, colleges and hospitals.', 'Industry', 'Education', 'Drivers'),
        place('Kamptee Road', 21.1858, 79.1138, 'The northern corridor through Automotive Square, used by commuters and freight.', 'Automotive', 'Logistics', 'Regional reach'),
      ],
    },
    people: {
      intro: ['Who you reach in Nagpur combines city residents with a steady flow of people passing through by road, rail and air.'],
      list: [
        person('Metro commuters', 'commuter', 'Nagpur Metro passengers through Sitabuldi.', 'Both rush hours'),
        person('Shoppers', 'shopper', 'Buyers in Sitabuldi, Dharampeth and Sadar.', 'Evenings and weekends'),
        person('Business travellers', 'traveller', 'Passengers at Dr. Babasaheb Ambedkar International Airport.', 'Working days'),
        person('Drivers', 'driver', 'City and intercity traffic on Wardha, Kamptee and Amravati Roads.', 'All day'),
        person('Industrial workforce', 'office', 'Teams in MIHAN, Butibori and the Hingna industrial area.', 'Shift changes'),
        person('Students', 'student', 'College audiences in the west of the city.', 'Term time'),
      ],
    },
    formats: {
      intro: ['Outdoor advertising formats in Nagpur centre on its long approach roads, its Metro and its airport.', HOARDINGS('Nagpur')],
      list: [
        format('Digital billboard', 'LED screens on commercial roads, with messages by time of day.'),
        format('Transit media', 'Metro stations and the Sitabuldi hub.'),
        format('Airport advertising', 'Displays for business travellers.'),
        format('Mall and cinema media', 'Screens where families spend the weekend.'),
        format('Residential and office screens', 'Lobby and lift screens.'),
        format('Highway hoarding', 'Large static billboards on Amravati Road and other routes. On enquiry.'),
      ],
    },
    seasons: [
      'When you advertise in Nagpur, Diwali and the wedding season bring the most shoppers. Dhammachakra Pravartan Day draws very large crowds to Deekshabhoomi each autumn.',
      'In December the state legislature’s winter session brings officials, media and business visitors to the city. Summers are among the hottest in India, which suits indoor and air-conditioned locations.',
    ],
    moments: [
      { name: 'IPL cricket season', months: [3, 4, 5] },
      { name: 'Ganesh Chaturthi', months: [8, 9], note: 'moves each year' },
      { name: 'Dussehra and Diwali', months: [10, 11], note: 'moves each year' },
      { name: 'Winter session and weddings', months: [12, 1] },
    ],
  },
}
