// Creates two DRAFT blog posts (2 Dec 2026), publish after Dg checks them:
//   EN (Saibhavani): "Chinese New Year Beyond China: How Chinese Brands Can Launch One Campaign Across Many Overseas Markets"
//     -> /blog/chinese-new-year-2027-overseas-dooh-campaign
//   ZH (Qing He, translation): -> /blog/chinese-new-year-2027-overseas-dooh-campaign-zh
// Source: Google Doc "CNY Article". Copy verbatim except (Dg OK): "about twelve weeks away" -> "about nine weeks away",
// empty table rows removed + labels tidied, checklist link corrected to its real slug.
// hreflang: the two posts are linked through the `translations` reference field AT PUBLISH TIME (both published in one
// transaction, each referencing the other) — the blog page derives en / zh-CN / x-default alternates from that field.
// Usage: node scripts/seed-blog-cny-2027-overseas-dooh.mjs <path to featured .webp>
import fs from 'fs'
import { createClient } from '@sanity/client'
import { px } from './data/location-seo-nov2026/pxwidth.mjs'
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]))
const c = createClient({ projectId: 'u10im6di', dataset: 'production', apiVersion: '2025-01-01', useCdn: false, token: env.SANITY_API_TOKEN })

const IMG = process.argv[2]
if (!IMG || !fs.existsSync(IMG)) throw new Error('Pass the path to the featured .webp')
const SAI = '32439772-fe0d-4116-94b7-a16ff6fc71bb'
const QING = '83d20cbf-166c-4eeb-a8ec-a72b17fa1ed5'
const CATS = ['dsdzDBKQU3TOwM9o6lSZUA', 'dsdzDBKQU3TOwM9o6lSaDe', '777c84d8-de0a-48fa-818f-bb21cc35c844'] // DOOH, OOH Planning, Programmatic
const SITE = 'https://www.movingwalls.com'
const CNY = 'https://www.chinahighlights.com/travelguide/festivals/when-chinese-new-year.htm'
const CASE = `${SITE}/case-studies/chinese-new-year-dooh-campaign-africa`
const k = () => Math.random().toString(36).slice(2, 14)

// [text](url) -> link span (never bold, so the link colour shows); **text** -> bold span
const spans = (text) => {
  const markDefs = []
  const children = []
  for (const part of text.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/).filter(Boolean)) {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    const bold = part.match(/^\*\*([^*]+)\*\*$/)
    if (link) {
      const key = k()
      markDefs.push({ _key: key, _type: 'link', href: link[2] })
      children.push({ _key: k(), _type: 'span', marks: [key], text: link[1] })
    } else if (bold) children.push({ _key: k(), _type: 'span', marks: ['strong'], text: bold[1] })
    else children.push({ _key: k(), _type: 'span', marks: [], text: part })
  }
  return { markDefs, children }
}
const block = (style, text, extra = {}) => ({ _key: k(), _type: 'block', style, ...extra, ...spans(text) })
const build = (items) => items.flatMap(([type, ...a]) => {
  if (type === 'p') return [block('normal', a[0])]
  if (type === 'h2' || type === 'h3') return [block(type, a[0])]
  if (type === 'ul') return a[0].map((t) => block('normal', t, { listItem: 'bullet', level: 1 }))
  if (type === 'table') return [{ _key: k(), _type: 'tableBlock', design: 'modern', striped: true, bordered: true, headers: a[0], rows: a[1].map((cells) => ({ _key: k(), _type: 'tableRow', cells })) }]
  if (type === 'cta2') return [{ _key: k(), _type: 'ctaButton', text: a[0], url: a[1], style: 'primary', alignment: 'left', secondaryText: a[2], secondaryUrl: a[3], secondaryStyle: 'secondary' }]
  throw new Error('Unknown item ' + type)
})

const EN = {
  slug: 'chinese-new-year-2027-overseas-dooh-campaign',
  language: 'en',
  author: SAI,
  title: 'Chinese New Year Beyond China: How Chinese Brands Can Launch One Campaign Across Many Overseas Markets',
  alt: 'Chinese New Year lantern creative on digital billboards along a city street at dusk, with a world map linking overseas markets',
  seo: [
    'Chinese New Year 2027: One DOOH Campaign, Many Markets',
    'Chinese New Year 2027 is on 6 February. Learn how Chinese brands can run one DOOH campaign across overseas markets, from a 10-market example.',
  ],
  content: [
    ['p', `Chinese New Year is one of the most significant seasonal marketing moments for Chinese brands. In 2027, it falls on [February 6](${CNY}), creating an opportunity for brands expanding overseas to connect with Chinese travellers, diaspora communities and local audiences celebrating abroad.`],
    ['p', `But reaching these audiences across multiple countries comes with its own challenges. How can brands deliver one consistent campaign without managing fragmented media networks, separate bookings and different execution timelines? This article explores how a Chinese New Year campaign reached [10 African markets](${SITE}/blog/pan-african-dooh-campaign-567-screens-10-markets) in just 24 hours, and what Chinese brands can learn from it as they plan their 2027 international campaigns.`],

    ['h2', 'Why overseas Chinese New Year campaigns are hard to run'],
    ['p', 'Planning a campaign in one overseas market is manageable. Planning it across several is where the complexity starts:'],
    ['ul', [
      '**Fragmented media networks.** Each market has its own media owners, formats, and booking processes.',
      '**Different execution timelines.** Approval, creative specs and go-live dates vary from market to market.',
      '**Consistency risk.** A festival campaign only works if the creative appears at the right moment. A launch that lands in one market a week late loses the shared moment.',
    ]],
    ['p', 'For a festival with a fixed date, these problems matter more than usual. Chinese New Year does not move because a booking is delayed.'],

    ['h2', 'The proof point: one creative, 10 African markets, 24 hours'],
    ['p', `Moving Walls recently supported a cross-border Chinese New Year campaign across [10 African markets](${SITE}/locations/africa), which faced exactly these challenges. The goal was to take a single Chinese New Year creative live simultaneously and consistently across every location.`],
    ['p', `Here is what the team did, as set out in the [full case study](${CASE}):`],
    ['ul', [
      `Selected digital out-of-home sites across 10 African markets using [MW Planner](${SITE}/mw-planner)`,
      `Activated **567 digital screens** through [MW Activate](${SITE}/mw-activate)`,
      'Deployed one unified CCTV Spring Festival Gala creative across all markets',
      'Launched the campaign in all 10 markets on a single day',
    ]],
    ['p', 'The results, based on campaign reporting:'],
    ['table', ['Metric', 'Result'], [['Estimated impressions', '37.8m'], ['Digital screens activated', '567'], ['Rollout time', '24 hours']]],
    ['p', 'The reason it worked is simple. Multiple media owner networks were connected through one platform, so the creative could run at the same time in every market instead of being booked and managed network by network.'],

    ['h2', 'Four lessons for Chinese New Year 2027'],
    ['h3', '1. Plan on one platform, not market by market'],
    ['p', 'The biggest time saving came from bringing fragmented networks into one place. When site selection, booking and activation sit in the same workflow, adding a market is an extra line in the plan, not an extra project.'],
    ['h3', '2. Use one creative, built to travel'],
    ['p', 'The campaign ran a single unified creative everywhere. That keeps the brand message consistent and removes the need to produce separate versions per market. If local adaptation is needed, such as language or a local offer, plan it early so it does not delay the launch.'],
    ['h3', '3. Launch everywhere on the same day'],
    ['p', 'A festival creates a shared moment. Going live in all markets together means your audience sees the campaign while the celebration is happening, not after it. A 24-hour rollout across 10 markets shows this is achievable.'],
    ['h3', '4. Measure it'],
    ['p', 'The case study reports estimated impressions and screen counts from campaign reporting. Whatever markets you choose, agree on what you will report before launch so the campaign can be judged and improved.'],

    ['h2', 'A simple countdown to February 6'],
    ['p', 'With Chinese New Year 2027 about nine weeks away, here is a practical way to work backwards from the date:'],
    ['ul', [
      // link kept outside the ** so it renders as a link (a link nested inside bold shows as raw text)
      `**Now:** [choose your markets](${SITE}/blog/where-should-chinese-brands-go-first-choosing-first-overseas-ooh-market)**.** Decide where your audience is overseas and where your brand wants to be seen during the festival.`,
      '**Next: shortlist sites.** Compare sites and formats across those markets in one plan.',
      '**Then: lock the creative.** Finalise one hero creative, and any local adaptations, with enough time for approvals and format checks.',
      '**Before launch: confirm go-live.** Agree one launch date across every market so the campaign starts together.',
      '**During the festival: track delivery.** Check reporting while the campaign is live.',
      "**After: review.** Capture what worked to inform your next seasonal campaign, such as Black Friday or next year's festival.",
    ]],

    ['h2', 'What this means for Chinese brands and agencies'],
    ['p', 'Moving Walls is a platform, not an agency. Brands and agencies keep control of the plan, the creative and the budget, while the platform connects the media owners and handles the complexity of buying across markets. That is what allowed one Chinese New Year creative to reach 567 screens across 10 markets in a single day.'],
    ['p', `If you are planning an overseas Chinese New Year campaign, start by checking how prepared your team is. Our [overseas OOH readiness checklist for Chinese brands](${SITE}/blog/the-overseas-ooh-readiness-checklist-for-chinese-brands) is a quick way to find gaps before you commit to a plan. You can also explore overseas options for Chinese brands on our [China page](${SITE}/locations/china).`],

    ['h2', 'Ready to plan your Chinese New Year 2027 campaign?'],
    ['p', 'Talk to the Moving Walls team for a walkthrough of how MW Planner and MW Activate can help you plan, launch, and measure a Chinese New Year campaign across multiple overseas markets.'],
    ['cta2', 'Get in Touch', '/contact', 'Explore MW Planner', '/mw-planner'],
  ],
}

const ZH = {
  slug: 'chinese-new-year-2027-overseas-dooh-campaign-zh',
  language: 'zh',
  author: QING,
  title: '春节出海：中国品牌如何用一个广告活动覆盖多个海外市场',
  alt: '黄昏城市街道上的数字广告屏播放春节灯笼创意，背景中的世界地图连接多个海外市场',
  seo: [
    '2027春节出海营销：一个DOOH活动覆盖多个海外市场',
    '2027年春节为2月6日。了解中国品牌如何通过一个平台，在多个海外市场同步投放春节DOOH广告，并参考10个非洲市场24小时上线的真实案例。',
  ],
  content: [
    ['p', `春节是中国品牌一年中最重要的季节性营销节点之一。2027年春节在[2月6日](${CNY})，对正在拓展海外市场的品牌来说，这是一个与海外中国游客、华人社区以及当地庆祝春节的受众建立联系的好机会。`],
    ['p', `但要在多个国家同时触达这些受众，并不容易。品牌如何在不同时对接零散的媒体网络、分别下单、应对不同执行周期的情况下，投放一个统一的广告活动？本文将介绍一个春节广告活动如何在短短24小时内覆盖[10个非洲市场](${SITE}/blog/pan-african-dooh-campaign-567-screens-10-markets)，以及中国品牌在规划2027年海外春节营销时可以借鉴的经验。`],

    ['h2', '为什么海外春节广告活动难以执行'],
    ['p', '在一个海外市场策划广告活动还算可控，一旦扩展到多个市场，复杂度就开始上升：'],
    ['ul', [
      '**媒体网络分散。** 每个市场都有各自的媒体主、广告形式和采购流程。',
      '**执行周期不同。** 审批流程、创意规格和上线时间因市场而异。',
      '**一致性风险。** 节日广告只有在正确的时间出现才有效。如果某个市场晚上线一周，就会错过这个共同的节日时刻。',
    ]],
    ['p', '对于日期固定的节日来说，这些问题的影响更加明显。春节不会因为排期延误而推迟。'],

    ['h2', '案例：一个创意，10个非洲市场，24小时上线'],
    ['p', `Moving Walls 近期支持了一个覆盖[10个非洲市场](${SITE}/locations/africa)的跨境春节广告活动，面对的正是上述挑战。目标是让同一个春节创意在所有地点同步、一致地上线。`],
    ['p', `根据[完整案例](${CASE})，团队的具体做法如下：`],
    ['ul', [
      `使用 [MW Planner](${SITE}/mw-planner) 在10个非洲市场选择数字户外广告点位`,
      `通过 [MW Activate](${SITE}/mw-activate) 激活 **567块数字屏幕**`,
      '在所有市场投放统一的央视春晚创意',
      '在同一天内于全部10个市场上线',
    ]],
    ['p', '根据活动报告，结果如下：'],
    ['table', ['指标', '结果'], [['预估曝光量', '3,780万'], ['激活的数字屏幕', '567块'], ['上线时间', '24小时']]],
    ['p', '成功的原因很简单：多个媒体主网络通过一个平台连接起来，创意可以在所有市场同时播放，而不需要逐个网络分别下单和管理。'],

    ['h2', '2027年春节营销的四个经验'],
    ['h3', '1. 在一个平台上统一规划，而不是逐个市场推进'],
    ['p', '最大的时间节省来自于把分散的网络整合到一起。当点位选择、采购和上线都在同一个工作流程中完成时，新增一个市场只是计划中多出的一行，而不是一个全新的项目。'],
    ['h3', '2. 使用一个可跨市场通用的创意'],
    ['p', '这次活动在所有市场使用同一个统一创意，既保持了品牌信息的一致性，也省去了为每个市场单独制作版本的工作。如果需要本地化调整，例如语言或本地优惠，应尽早规划，避免影响上线时间。'],
    ['h3', '3. 所有市场同一天上线'],
    ['p', '节日创造了一个共同的时刻。所有市场同步上线，意味着受众在庆祝活动进行时就能看到广告，而不是节日过后。24小时内覆盖10个市场，证明这是可以做到的。'],
    ['h3', '4. 做好效果衡量'],
    ['p', '该案例根据活动报告提供了预估曝光量和屏幕数量。无论选择哪些市场，都应在上线前确定要报告的指标，以便评估和优化活动效果。'],

    ['h2', '倒数至2月6日：简单的时间规划'],
    ['p', '距离2027年春节大约还有九周，可以按照以下步骤从节日日期倒推规划：'],
    ['ul', [
      '**现在：确定目标市场。** 明确你的海外受众在哪里，以及品牌希望在节日期间出现在哪些地方。',
      '**接下来：筛选点位。** 在同一个计划中比较各市场的点位和广告形式。',
      '**然后：确定创意。** 定稿一个主创意以及必要的本地化版本，并为审批和格式检查预留足够时间。',
      '**上线前：确认上线时间。** 在所有市场统一上线日期，让活动同步开始。',
      '**节日期间：跟踪投放。** 在活动进行时查看投放报告。',
      '**活动结束后：复盘。** 总结有效的做法，为下一次季节性营销（如黑色星期五或明年春节）提供参考。',
    ]],

    ['h2', '这对中国品牌和代理商意味着什么'],
    ['p', 'Moving Walls 是一个平台，而不是代理商。品牌和代理商始终掌控计划、创意和预算，平台则负责连接媒体主，并处理跨市场采购的复杂工作。正因如此，一个春节创意才能在一天之内覆盖10个市场的567块屏幕。'],
    ['p', `如果你正在规划海外春节广告活动，可以先评估团队的准备程度。我们的[中国品牌出海 OOH 准备度测试](${SITE}/blog/the-overseas-ooh-readiness-checklist-for-chinese-brands-zh)能帮助你在确定计划前快速发现短板。你也可以在我们的[中国页面](${SITE}/locations/china-zh)了解更多中国品牌出海的选择。`],

    ['h2', '准备好规划你的2027年春节广告活动了吗？'],
    ['p', '联系 Moving Walls 团队，了解 MW Planner 和 MW Activate 如何帮助你在多个海外市场规划、上线并衡量春节广告活动。'],
    ['cta2', '联系我们', '/contact', '了解 MW Planner', '/mw-planner'],
  ],
}

for (const P of [EN, ZH]) {
  const t = px(P.seo[0], 20), d = px(P.seo[1], 14)
  console.log(`${P.language} SEO ${t}px/${d}px`)
  if (t > 600 || d > 960) throw new Error(`SEO too wide (${P.language}): ${t}px/${d}px`)
  if (await c.fetch('count(*[_type=="blogPost" && slug.current==$s && !(_id in path("drafts.**"))])', { s: P.slug })) throw new Error('Slug already published: ' + P.slug)
}
const asset = await c.assets.upload('image', fs.createReadStream(IMG), { filename: EN.slug + '.webp' })
const now = new Date().toISOString()
for (const P of [EN, ZH]) {
  const featured = { _type: 'image', alt: P.alt, asset: { _type: 'reference', _ref: asset._id } }
  await c.createOrReplace({
    _id: `drafts.blog-${P.slug}`,
    _type: 'blogPost',
    title: P.title,
    slug: { _type: 'slug', current: P.slug },
    language: P.language,
    isPublished: true,
    status: 'published',
    author: { _type: 'reference', _ref: P.author },
    categories: CATS.map((ref) => ({ _key: k(), _type: 'reference', _ref: ref })),
    featuredImage: featured,
    publishedAt: now,
    content: build(P.content),
    seo: { _type: 'seo', metaTitle: P.seo[0], metaDescription: P.seo[1], enableKeywords: false, noIndex: false, ogImage: featured },
  })
  console.log(`Draft created: /blog/${P.slug}`)
}
