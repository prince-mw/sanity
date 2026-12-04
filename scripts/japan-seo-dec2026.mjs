// Japan SEO + conversion clean-up (Dg, 2026-12-04). Sanity-only.
// Step 2: search titles/descriptions + FAQs on pages Google already shows.
// Step 3: Japanese pages retargeted to real Japanese demand (交通広告/駅広告/電車広告/サイネージ広告/OOH広告).
// Step 4: clearer CTA wording on the two country pages.
// Step 5: internal links (unlinked Tokyo/Osaka mentions, legacy redirect links, webinar).
// Backs up every touched document to scripts/backups/ before patching.
// Run: node --env-file=.env.local scripts/japan-seo-dec2026.mjs [--dry]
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

// ---------- Steps 2-4: field updates ----------
const SET = {
  // EN Japan country
  NUzgRk9h7jKjntS8pyrlSM: {
    set: {
      'seo.metaTitle': 'Billboards in Japan: Outdoor Advertising in Tokyo & Osaka',
      'seo.metaDescription':
        "Advertise on 34,000+ screens across Japan's busiest train stations and billboards in Tokyo and Osaka. Plan, buy and measure campaigns in one place.",
      ctaButtonText: 'Get a Japan Media Plan',
    },
    faqs: [
      faq(
        'Which platforms make it easy to book billboard and outdoor ads online in Japan?',
        'Moving Walls powers MASTRUM, the impression-based digital OOH platform launched with JR East Marketing & Communications (jeki). Through it, brands and agencies can plan, buy and measure campaigns across around 34,000 screens, including train station and transit media, without negotiating site by site. Our Japan team can share a media plan for your campaign.'
      ),
      faq(
        'Can I advertise in Japanese train stations?',
        "Yes. Japan has 45 of the world's 50 busiest train stations, including Shinjuku, Shibuya and Ikebukuro in Tokyo. Through MASTRUM, campaigns can run on digital station and transit screens, bought on an impression basis with measurement included. Available screens vary by campaign period, so our team will confirm the latest inventory."
      ),
    ],
  },
  // EN Tokyo
  '79cd7489-2321-4bfe-8419-d6ef320ef519': {
    set: {
      'seo.metaTitle': 'Tokyo Billboard Advertising: Outdoor & Station DOOH',
      'seo.metaDescription':
        'Book digital billboards and station screens in Shibuya, Shinjuku and Ginza. Reach Tokyo commuters and tourists with data-driven, programmatic DOOH.',
    },
  },
  // EN TechElectronics landing page
  'dd89d18f-8b28-4e16-84cb-cb000170385b': {
    set: { 'seo.metaTitle': 'Japan Programmatic Advertising for Tech & Electronics Brands' },
  },
  // JA Japan country
  'location-japan-ja': {
    set: {
      'seo.metaTitle': '日本の交通広告・駅広告・OOH広告｜デジタルサイネージ広告',
      'seo.metaDescription':
        'jekiと共同のMASTRUMで、約34,000面の駅広告・電車広告・デジタルサイネージ広告をプログラマティックに配信。計画から効果測定まで一元化。',
      heroTitle: '日本の交通広告・OOH広告',
      description:
        '日本の駅広告・電車広告で、毎日の通勤者にリーチしませんか？\nプログラマティックDOOH（デジタルOOH）で、交通広告・デジタルサイネージ広告の計画から配信、効果測定まで一元化できます。',
      ctaButtonText: '媒体・料金について相談する',
    },
    faqs: [
      faq(
        '駅広告・電車広告はプログラマティックで購入できますか？',
        'はい。Moving Wallsと株式会社ジェイアール東日本企画（jeki）が展開するMASTRUMを通じて、約34,000面の駅や交通機関のデジタルサイネージを、インプレッション単位でプログラマティックに購入できます。媒体ごとの個別交渉なしに、計画から配信、効果測定まで一元化できます。'
      ),
      faq(
        'デジタルサイネージ広告・交通広告の料金はどのように決まりますか？',
        '従来の交通広告は掲出期間ごとの固定料金が一般的ですが、MASTRUMではインプレッション（広告を見た人数の推計）に基づいて料金が決まります。予算やターゲット、エリア、時間帯に合わせて配信量を調整できるため、無駄の少ない出稿が可能です。具体的な料金は担当者がメディアプランと合わせてご案内します。'
      ),
      faq(
        'OOH広告の効果測定はどのように行いますか？',
        'Moving Wallsでは、インプレッションに基づいてOOH広告・交通広告の到達量を算出し、キャンペーン後にはブランドリフト調査や来店計測などで成果を分析できます。MW Measureを使えば、デジタル広告と同じ指標でOOH広告の効果を可視化できます。'
      ),
    ],
  },
  // JA Tokyo
  'city-japan-ja-tokyo': {
    set: {
      'seo.metaTitle': '東京の交通広告・駅広告｜渋谷・新宿のデジタルサイネージ広告',
      'seo.metaDescription':
        '渋谷・新宿・池袋の駅広告やデジタルサイネージ、3Dビジョンで通勤者と訪日観光客にリーチ。東京の交通広告を計画から効果測定まで。',
      heroTitle: '東京の交通広告・屋外広告',
    },
    faqs: [
      faq(
        '渋谷・新宿エリアで駅広告やデジタルサイネージ広告を出せますか？',
        'はい。新宿駅は1日約380万人、渋谷駅は約300万人が利用する世界有数のターミナル駅です。MASTRUMを通じて、渋谷・新宿エリアの交通広告やデジタルサイネージにプログラマティックに配信し、時間帯やエリアを指定して通勤者や観光客にリーチできます。利用可能な面はキャンペーン時期により異なるため、担当者が最新の媒体をご案内します。'
      ),
    ],
  },
  // JA Osaka
  'city-japan-ja-osaka': {
    set: {
      'seo.metaTitle': '大阪の交通広告・駅広告｜梅田・難波のDOOH広告',
      heroTitle: '大阪の交通広告・プログラマティックDOOH',
    },
  },
  // JA Nagoya
  'city-japan-ja-nagoya': {
    set: {
      'seo.metaTitle': '名古屋の屋外広告・デジタルサイネージ広告｜DOOH',
      'seo.metaDescription':
        '名駅、栄、中部国際空港セントレアでロードサイドDOOHとデジタルサイネージ広告を計画。名古屋の屋外広告の成果を可視化します。',
      heroTitle: '名古屋の屋外広告・DOOH',
    },
  },
  // JA Fukuoka
  'city-japan-ja-fukuoka': {
    set: {
      'seo.metaTitle': '福岡のOOH広告・DOOH｜天神・博多駅の屋外広告・交通広告',
      'seo.metaDescription':
        '天神、博多駅、福岡空港、博多港でOOH広告・DOOHを計画。福岡の住民や訪日観光客にリーチする屋外広告・交通広告を、効果測定まで支援します。',
      heroTitle: '福岡のOOH広告・DOOH',
    },
  },
  // JA transit media guide landing page
  'landing-japan-transit-media-guide-ja': {
    set: {
      'seo.metaTitle': '交通広告ガイド：日本の駅広告・電車広告とDOOH',
      'seo.metaDescription':
        '世界の乗降客数上位50駅のうち45駅が日本に。駅広告・電車広告をプログラマティックDOOHで計画・配信・効果測定する方法を解説。',
    },
  },
}

// ---------- Step 5: internal links ----------
// Link the first unlinked mention of `word` in `docId` to `href`.
const LINK_WORDS = [
  ['14afbe85-b9d2-43ff-8282-f7d367804d3f', "Tokyo's railway stations", 'Tokyo', '/locations/japan/tokyo'],
  ['14afbe85-b9d2-43ff-8282-f7d367804d3f', "Osaka's Dotonbori", 'Osaka', '/locations/japan/osaka'],
  ['4WosXPXvlMgq3tPqrVee25', 'across Tokyo and other metro hubs', 'Tokyo', '/locations/japan/tokyo'],
  ['6d7ef380-5ce1-4403-b725-d0de5960d6f2', 'Tokyo Station recorded', 'Tokyo', '/locations/japan/tokyo'],
]
// Replace legacy hrefs that only work through a redirect.
const RELINK = [
  ['NUzgRk9h7jKjntS8q00QsE', 'https://www.movingwalls.com/market/japan/', '/locations/japan'],
  ['4WosXPXvlMgq3tPqrVee25', 'https://www.movingwalls.com/news/moving-walls-jeki-partnership-announcement/', '/press-news/moving-walls-jeki-partnership-announcement'],
]
const WEBINAR = 'c257b073-6c93-46bb-80e7-f7e6b4afd41c'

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

const ids = [...new Set([...Object.keys(SET), ...LINK_WORDS.map((x) => x[0]), ...RELINK.map((x) => x[0]), WEBINAR])]
const docs = await client.fetch('*[_id in $ids]', { ids })
const drafts = await client.fetch('*[_id in $d]._id', { d: ids.map((i) => 'drafts.' + i) })
if (drafts.length) throw new Error('Open drafts exist, aborting: ' + drafts.join(', '))
mkdirSync('scripts/backups', { recursive: true })
writeFileSync(`scripts/backups/japan-seo-dec2026-${Date.now()}.json`, JSON.stringify(docs, null, 1))

const tx = client.transaction()
const log = []
for (const d of docs) {
  const p = {}
  const s = SET[d._id]
  if (s) {
    Object.assign(p, s.set)
    if (s.faqs) {
      const have = new Set((d.faqs || []).map((f) => f.question))
      const add = s.faqs.filter((f) => !have.has(f.question))
      if (add.length) p.faqs = [...(d.faqs || []), ...add]
    }
  }
  const content = d.content ? JSON.parse(JSON.stringify(d.content)) : null
  let contentChanged = false
  for (const [id, ctx, word, href] of LINK_WORDS)
    if (id === d._id && content && linkFirst(content, ctx, word, href)) { contentChanged = true; log.push(`${d.slug?.current}: linked "${word}" -> ${href}`) }
  for (const [id, from, to] of RELINK)
    if (id === d._id && content)
      for (const b of content) for (const m of b.markDefs || []) if (m.href === from) { m.href = to; contentChanged = true; log.push(`${d.slug?.current}: ${from} -> ${to}`) }
  if (d._id === WEBINAR && content) {
    const last = content[content.length - 1]
    const mk = key()
    if (last?._type === 'block' && !(last.children || []).some((c) => c.text) && !JSON.stringify(content).includes('/locations/japan')) {
      last.markDefs = [{ _type: 'link', _key: mk, href: '/locations/japan' }]
      last.children = [
        { _type: 'span', _key: key(), marks: [], text: 'Planning a campaign in Japan? Explore ' },
        { _type: 'span', _key: key(), marks: [mk], text: 'station and transit advertising across Japan' },
        { _type: 'span', _key: key(), marks: [], text: '.' },
      ]
      contentChanged = true
      log.push('webinar: added Japan link line')
    }
  }
  if (contentChanged) p.content = content
  if (Object.keys(p).length) {
    tx.patch(d._id, { set: p })
    log.push(`${d._id} (${d.slug?.current}): ${Object.keys(p).join(', ')}`)
  }
}
console.log(log.join('\n'))
if (DRY) console.log('\nDRY RUN, nothing written')
else console.log('\ncommitted:', (await tx.commit()).results.length, 'patches')
