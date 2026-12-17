// Europe SEO + conversion clean-up (Dg, 2026-12-04). Sanity-only, same approach as japan-seo-dec2026.mjs.
// Step 2/3: titles, descriptions, H1s and FAQs aimed at what buyers search (billboard/outdoor advertising,
//           London Underground, UK cost; Außenwerbung/Plakatwerbung, affissioni/cartelloni, buitenreclame).
// Step 4:   Scotland de-focused from Glasgow (Glasgow page owns Glasgow searches).
// Step 5:   specific CTAs ("Get a <market> Media Plan") instead of "Explore…" / "Request a Demo".
// Step 6:   internal links — Europe hub gets Netherlands + city links; Europe blog posts link city/country pages.
// Backs up every touched document to scripts/backups/ before patching.
// Run: node --env-file=.env.local scripts/europe-seo-dec2026.mjs [--dry]
import { createClient } from '@sanity/client'
import { mkdirSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'

const DRY = process.argv.includes('--dry')
const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
  apiVersion: '2024-01-01',
  token: process.env.SANITY_API_TOKEN,
  useCdn: false,
})
const key = () => randomBytes(6).toString('hex')
const faq = (question, answer) => ({ _key: key(), question, answer })

const UK_COST =
  'It depends on the format, location, audience size and campaign length: two weeks on a handful of roadside or transit screens costs far less than a national digital campaign across several cities. With digital billboards you can also buy on an impression basis (CPM), paying for the audience delivered rather than a fixed site fee, and scale the budget up or down. Share your target cities, dates and budget and our UK team will send a media plan with rates and availability.'

// id -> { set: {...}, faqs: [...], cta: banner CTA text replacing "Request a Demo" }
const PAGES = {
  // United Kingdom
  'f7e96d31-ae08-427a-bd87-20d591cb5ac0': {
    set: {
      'seo.metaTitle': 'Billboard & Outdoor Advertising in the UK | Digital & DOOH',
      'seo.metaDescription': 'Plan billboard and outdoor advertising across the UK, from London and Manchester to Glasgow and Bristol, bought direct or programmatically.',
      heroTitle: 'Billboard & Outdoor Advertising Across the UK',
      ctaButtonText: 'Get UK Rates & Availability',
    },
    cta: 'Get UK Rates & Availability',
    faqs: [
      faq('How much does billboard advertising cost in the UK?', UK_COST),
      faq(
        'Which DOOH advertising companies can run a campaign across several UK cities?',
        'Media owners sell their own screens, while platforms like Moving Walls let agencies and brands plan, buy and measure digital out-of-home across many media owners at once. That means one plan and one report for a campaign in London, Manchester, Glasgow and Bristol, bought directly or programmatically.'
      ),
    ],
  },
  // London
  'c415bb7f-782e-41de-b276-c879827222b9': {
    set: {
      'seo.metaTitle': 'Billboard & Underground Advertising in London | DOOH',
      'seo.metaDescription': 'Advertise on digital billboards, London Underground and transit screens across all 32 boroughs. Plan, buy and measure in one place.',
      heroTitle: 'Billboard & Digital Outdoor Advertising in London',
      ctaButtonText: 'Get a London Media Plan',
    },
    faqs: [
      faq(
        'Can I advertise on the London Underground?',
        'Yes. Transit environments, including the London Underground and major rail hubs, can be part of a London plan alongside roadside and retail screens. Available formats depend on the media owner and your campaign dates, so our team confirms the latest options and rates when we prepare your media plan.'
      ),
      faq(
        'How much does billboard advertising in London cost?',
        'Costs depend on the format, the areas you choose, the audience you want to reach and how long the campaign runs. Digital screens can also be bought on an impression basis (CPM), so you pay for the audience delivered and can start with a smaller budget. Tell us your dates, areas and budget and we will send a London media plan with rates.'
      ),
    ],
  },
  // Manchester
  'd2c80f2d-bffd-40fe-af15-04c9bd65dff1': {
    set: {
      'seo.metaTitle': 'Billboard & Outdoor Advertising in Manchester | DOOH',
      'seo.metaDescription': 'Book digital billboards and outdoor screens across Greater Manchester, from Market Street and Spinningfields to the Metrolink. Direct or programmatic.',
      heroTitle: 'Billboard & Outdoor Advertising in Manchester',
      ctaButtonText: 'Get a Manchester Media Plan',
    },
  },
  // Glasgow
  'city-uk-glasgow': {
    set: {
      'seo.metaTitle': 'Billboard & Outdoor Advertising in Glasgow | DOOH',
      'seo.metaDescription': 'Book billboards and digital outdoor screens across Glasgow, from Buchanan Street and Merchant City to the SEC, direct or programmatic.',
      heroTitle: 'Billboard & Outdoor Advertising in Glasgow',
      ctaButtonText: 'Get a Glasgow Media Plan',
    },
    cta: 'Get a Glasgow Media Plan',
  },
  // Scotland: Edinburgh/Aberdeen/Dundee first; Glasgow searches belong to the Glasgow page
  'city-uk-scotland': {
    set: {
      'seo.metaTitle': 'Billboard & Outdoor Advertising in Scotland | Edinburgh',
      'seo.metaDescription': 'Plan billboard and DOOH campaigns across Edinburgh, Aberdeen, Dundee and wider Scotland, alongside Glasgow, direct or programmatic.',
      heroTitle: 'Billboard & Outdoor Advertising in Scotland',
      description: 'Plan DOOH across Edinburgh, Aberdeen, Dundee and wider Scotland, alongside Glasgow, with direct or programmatic activation and clearer measurement in one workflow.',
      ctaButtonText: 'Get a Scotland Media Plan',
    },
    cta: 'Get a Scotland Media Plan',
  },
  // Bristol
  'city-uk-bristol': {
    set: {
      'seo.metaTitle': 'DOOH & Billboard Advertising in Bristol | Outdoor Screens',
      'seo.metaDescription': 'Book digital billboards and outdoor screens in Bristol, from Broadmead and Harbourside to Temple Meads. Get rates and a media plan from our UK team.',
      heroTitle: 'DOOH & Billboard Advertising in Bristol',
      ctaButtonText: 'Get a Bristol Media Plan',
    },
    cta: 'Get a Bristol Media Plan',
  },
  // Wales
  'city-uk-wales': {
    set: {
      'seo.metaTitle': 'Billboard & Outdoor Advertising in Wales | Cardiff & Swansea',
      'seo.metaDescription': 'Plan billboard and digital outdoor advertising across Cardiff, Newport, Swansea and North Wales, bought direct or programmatically, with measurement.',
      heroTitle: 'Billboard & Digital Outdoor Advertising in Wales',
      ctaButtonText: 'Get a Wales Media Plan',
    },
    cta: 'Get a Wales Media Plan',
  },
  // Germany
  'b1de0415-56cf-4916-8914-9de17f0d3173': {
    set: {
      'seo.metaTitle': 'DOOH & Außenwerbung in Germany | Digital Billboards',
      'seo.metaDescription': 'Plan digitale Außenwerbung and Plakatwerbung across Berlin, Munich, Hamburg, Frankfurt and Düsseldorf, booked programmatically or direct.',
      heroTitle: 'Programmatic DOOH & Außenwerbung in Germany',
      ctaButtonText: 'Get a Germany Media Plan',
    },
    faqs: [
      faq(
        'Was kostet Außenwerbung in Deutschland?',
        'Die Kosten für Außenwerbung und Plakatwerbung hängen von Format, Standort, Reichweite und Laufzeit ab. Bei digitaler Außenwerbung (DOOH) können Sie auch auf Basis von Impressionen (CPM) buchen und zahlen so für die tatsächlich erreichte Zielgruppe statt für einen festen Standortpreis. Nennen Sie uns Städte, Zeitraum und Budget, und unser Team erstellt einen Mediaplan mit Preisen und Verfügbarkeit.'
      ),
      faq(
        'Kann man digitale Außenwerbung programmatisch buchen?',
        'Ja. Mit Moving Walls lassen sich DOOH-Kampagnen in Deutschland programmatisch oder direkt planen, buchen und messen, zum Beispiel in Berlin, München, Hamburg, Frankfurt und Düsseldorf. Agenturen und Marken erhalten dabei eine gemeinsame Planung und ein gemeinsames Reporting über mehrere Vermarkter hinweg.'
      ),
    ],
  },
  // Italy
  'location-italy': {
    set: {
      'seo.metaTitle': 'DOOH & Billboard Advertising in Italy | Affissioni Digitali',
      'seo.metaDescription': 'Plan DOOH, affissioni and cartelloni pubblicitari across Milan, Rome, Turin, Bologna, Naples, Florence and Venice, bought direct or programmatically.',
      heroTitle: 'DOOH & Billboard Advertising in Italy',
      ctaButtonText: 'Get an Italy Media Plan',
    },
    cta: 'Get an Italy Media Plan',
    faqs: [
      faq(
        'Quanto costa la pubblicità esterna in Italia?',
        'Il costo delle affissioni e dei cartelloni pubblicitari dipende da formato, città, pubblico e durata della campagna. Con la pubblicità esterna digitale (DOOH) è possibile acquistare anche a impression (CPM), pagando il pubblico raggiunto invece di un prezzo fisso per impianto. Indicateci città, periodo e budget e il nostro team vi invierà un piano media con prezzi e disponibilità.'
      ),
    ],
  },
  // Milan
  'city-italy-milan': {
    set: {
      'seo.metaTitle': 'DOOH & Billboard Advertising in Milan | Affissioni Milano',
      'seo.metaDescription': 'Plan DOOH and affissioni in Milan around fashion launches and Design Week, from the Quadrilatero della Moda and Brera to Milano Centrale.',
    },
  },
  // Rome
  'city-italy-rome': {
    set: {
      'seo.metaTitle': 'DOOH Advertising in Rome: Billboards at Termini & Airports',
      'seo.metaDescription': 'Reach travellers with DOOH in Rome, from Roma Termini and airport transfers to the historic centre, Prati and EUR. Get a Rome media plan.',
    },
  },
  // Netherlands
  '2653b67d-a298-4bd8-94d5-a43370105bdb': {
    set: {
      'seo.metaDescription': "Plan digitale buitenreclame and programmatic DOOH across Amsterdam, Rotterdam and Utrecht in the Netherlands' €325M OOH market.",
      heroTitle: 'Digitale Buitenreclame & DOOH in the Netherlands',
      ctaButtonText: 'Get a Netherlands Media Plan',
    },
  },
  // Europe hub
  '3c1449b3-ac6a-470a-adea-fb7603a91d37': {
    set: { ctaButtonText: 'Get a Europe Media Plan' },
  },
}

// Europe hub: link row under the country cards (Netherlands + city guides). No layout change to the 4-column grid.
const EUROPE_HUB = '3c1449b3-ac6a-470a-adea-fb7603a91d37'
const HUB_ANCHOR = '      </a>\n    </div>\n  </div>\n</section>'
const A = (href, text) => `<a href="${href}" style="color:var(--blue);font-weight:600;text-decoration:none">${text}</a>`
const HUB_LINKS = `      </a>
    </div>
    <p class="mw-eu-country__lead" style="margin-top:28px;text-align:center;line-height:2">More markets and city guides: ${[
      A('/locations/netherlands', 'Netherlands'),
      A('/locations/united-kingdom/london', 'London'),
      A('/locations/united-kingdom/manchester', 'Manchester'),
      A('/locations/united-kingdom/glasgow', 'Glasgow'),
      A('/locations/united-kingdom/scotland', 'Scotland'),
      A('/locations/united-kingdom/bristol', 'Bristol'),
      A('/locations/united-kingdom/wales', 'Wales'),
      A('/locations/italy/milan', 'Milan'),
      A('/locations/italy/rome', 'Rome'),
    ].join(' · ')}</p>
  </div>
</section>`

// Blog links: [docId, context, word, href]
const LINK_WORDS = [
  ['07b94e0f-5239-43f6-adbd-f9e9e13c709c', 'new product in London', 'London', '/locations/united-kingdom/london'],
  ['07b94e0f-5239-43f6-adbd-f9e9e13c709c', 'Paris and Milan', 'Milan', '/locations/italy/milan'],
  ['125ed488-441e-4790-b4a9-10eea08f53d9', 'France and Italy', 'Italy', '/locations/italy'],
  ['125ed488-441e-4790-b4a9-10eea08f53d9', 'screens in London', 'London', '/locations/united-kingdom/london'],
  ['125ed488-441e-4790-b4a9-10eea08f53d9', 'Paris or Milan', 'Milan', '/locations/italy/milan'],
  ['20488363-f7d9-4dba-80b4-3b06515df27d', 'across Germany, France', 'Germany', '/locations/germany'],
  ['20488363-f7d9-4dba-80b4-3b06515df27d', 'and the UK. The wider', 'the UK', '/locations/united-kingdom'],
  ['blog-contextual-dooh-europe-dynamic-creative', 'across London, Berlin', 'London', '/locations/united-kingdom/london'],
  ['blog-contextual-dooh-europe-dynamic-creative', 'Paris and Milan', 'Milan', '/locations/italy/milan'],
]

function linkFirst(content, context, word, href) {
  for (const b of content) {
    if (b._type !== 'block') continue
    if ((b.markDefs || []).some((m) => m.href === href)) return false
    for (let i = 0; i < b.children.length; i++) {
      const ch = b.children[i]
      const linked = (ch.marks || []).some((m) => (b.markDefs || []).some((d) => d._key === m))
      const at = (ch.text || '').indexOf(context)
      if (linked || at < 0) continue
      const w = at + context.indexOf(word)
      const mk = key()
      b.markDefs = [...(b.markDefs || []), { _type: 'link', _key: mk, href }]
      const parts = [
        { ...ch, _key: key(), text: ch.text.slice(0, w) },
        { ...ch, _key: key(), text: word, marks: [...(ch.marks || []), mk] },
        { ...ch, _key: key(), text: ch.text.slice(w + word.length) },
      ].filter((p) => p.text)
      b.children.splice(i, 1, ...parts)
      return true
    }
  }
  return false
}

const ids = [...new Set([...Object.keys(PAGES), ...LINK_WORDS.map((x) => x[0])])]
const docs = await client.fetch('*[_id in $ids]', { ids })
const drafts = await client.fetch('*[_id in $d]._id', { d: ids.map((i) => 'drafts.' + i) })
if (drafts.length) throw new Error('Open drafts exist, aborting: ' + drafts.join(', '))
mkdirSync('scripts/backups', { recursive: true })
if (!DRY) writeFileSync(`scripts/backups/europe-seo-dec2026-${Date.now()}.json`, JSON.stringify(docs, null, 1))

const tx = client.transaction()
const log = []
for (const d of docs) {
  const p = {}
  const cfg = PAGES[d._id]
  if (cfg) {
    Object.assign(p, cfg.set)
    if (cfg.faqs) {
      const have = new Set((d.faqs || []).map((f) => f.question))
      const add = cfg.faqs.filter((f) => !have.has(f.question))
      if (add.length) p.faqs = [...(d.faqs || []), ...add]
    }
    let sections = d.sections ? JSON.parse(JSON.stringify(d.sections)) : null
    let secChanged = false
    if (cfg.cta && sections)
      for (const s of sections)
        if (s._type === 'ctaBanner' && /^(Request a Demo|Explore )/.test(s.ctaText || '')) { log.push(`  banner CTA "${s.ctaText}" -> "${cfg.cta}"`); s.ctaText = cfg.cta; secChanged = true }
    if (d._id === EUROPE_HUB && sections) {
      const s = sections.find((x) => x._type === 'customEmbed' && x.code?.includes('mw-eu-country__grid'))
      if (s && !s.code.includes('More markets and city guides')) {
        const at = s.code.lastIndexOf(HUB_ANCHOR)
        if (at < 0) throw new Error('Europe hub anchor not found')
        s.code = s.code.slice(0, at) + HUB_LINKS + s.code.slice(at + HUB_ANCHOR.length)
        secChanged = true
        log.push('  Europe hub: added Netherlands + city links row')
      }
    }
    if (secChanged) p.sections = sections
  }
  const content = d.content ? JSON.parse(JSON.stringify(d.content)) : null
  let contentChanged = false
  for (const [id, ctx, word, href] of LINK_WORDS)
    if (id === d._id && content && linkFirst(content, ctx, word, href)) { contentChanged = true; log.push(`  ${d.slug?.current}: "${word}" -> ${href}`) }
  if (contentChanged) p.content = content
  if (Object.keys(p).length) {
    tx.patch(d._id, { set: p })
    log.push(`${d._id} (${d.slug?.current}): ${Object.keys(p).join(', ')}`)
  }
}
console.log(log.join('\n'))
if (DRY) console.log('\nDRY RUN, nothing written')
else console.log('\ncommitted:', (await tx.commit()).results.length, 'patches')
