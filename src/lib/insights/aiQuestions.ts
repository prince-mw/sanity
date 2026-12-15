// AI visibility, step 2 (planned): the questions our buyers might ask an AI assistant. A weekly check will ask each
// assistant these questions and record whether Moving Walls is mentioned, how it's described, which competitors are
// named and which sites are cited. Shown on the AI Visibility tab. Drafted by the marketing team (Nov 2026).
// Competitors tracked: Vistar Media, Broadsign, Perion (owns Hivestack). `pending`: can't be asked until a detail is filled in.
// The weekly tracker (a Google Apps Script kept outside this repo) has the same list in its "questions" tab.

/** Questions about Moving Walls itself always mention us, so mention rates use the other groups only */
export const BRAND_GROUP = 'About Moving Walls'
/** A buyer question doesn't name us: not in the brand group and not "…Moving Walls…" / "MW …" in its wording (e.g. "Does Moving Walls run campaigns in Europe?") */
export const isBuyerQuestion = (group: string, question: string) =>
  group !== BRAND_GROUP && !/moving\s*walls|movingwalls|\bMW\s/i.test(question || '')
/** Names as the tracker script writes them */
export const COMPETITORS = ['Vistar Media', 'Broadsign', 'Perion / Hivestack']
/** Our homepage positioning, split into the ideas the tracker looks for */
export const POSITIONING_TERMS = ['operating system', 'unified OOH software', 'global', 'audience', 'book inventory', 'performance reports']

export interface AiQuestionGroup { group: string; who?: string; questions: { q: string; pending?: string }[] }

export const AI_QUESTIONS: AiQuestionGroup[] = [
  {
    group: 'About Moving Walls',
    who: 'How AI assistants describe us (e.g. still "a Malaysia-based OOH media technology company"?)',
    questions: [
      { q: 'What is Moving Walls?' },
      { q: 'What does Moving Walls do, and who are its customers?' },
      { q: 'What is MW Science?' },
      { q: 'Is Moving Walls a good DOOH platform? What do reviews say?' },
      { q: 'Moving Walls vs Vistar Media: which is better?' },
      { q: 'Moving Walls vs Broadsign: which is better?' },
      { q: 'Moving Walls vs Perion (Hivestack): which is better?' },
    ],
  },
  {
    group: 'General DOOH questions',
    questions: [
      { q: 'What is the best programmatic DOOH platform in Southeast Asia?' },
      { q: 'What is the best programmatic DOOH platform in Europe?' },
      { q: 'Which companies provide DOOH ad servers for media owners?' },
      { q: 'How do I measure the impact of an out-of-home campaign?' },
      { q: 'What is the best OOH planning tool for agencies?' },
      { q: 'How can I buy digital out-of-home advertising programmatically?' },
      { q: 'Which platforms help media owners sell DOOH inventory programmatically?' },
      { q: 'What are the alternatives to Vistar Media for DOOH?' },
      { q: 'What are the alternatives to Broadsign for DOOH?' },
      { q: 'What are the alternatives to Perion (Hivestack) for DOOH?' },
      { q: 'Which companies offer OOH audience measurement in Asia?' },
      { q: 'What is the best inventory management system for billboard companies?' },
      { q: 'How do agencies plan OOH campaigns with audience data?' },
      { q: 'Which DOOH SSPs work with The Trade Desk?' },
    ],
  },
  {
    group: 'Media owners',
    who: 'OOH & DOOH operators',
    questions: [
      { q: 'What is the best content management system (CMS) for managing a hybrid network of static and digital billboards?' },
      { q: 'Create a playbook for transitioning traditional static out-of-home inventory to programmatic DOOH.' },
      { q: 'How can I connect my digital billboard inventory to global demand-side platforms (DSPs) to increase yield?' },
      { q: 'What are the top supply-side platforms (SSPs) for DOOH media owners?' },
      { q: 'How do I measure the campaign performance of my hoardings?' },
    ],
  },
  {
    group: 'Retailers & retail media networks',
    questions: [
      { q: 'How do I build and monetise an in-store retail media network from scratch?' },
      { q: 'What software do I need to sell ad space on digital screens inside my retail stores?' },
      { q: 'How do I measure closed-loop attribution and sales lift from in-store digital screen advertising?' },
      { q: 'Give me a pricing strategy for selling in-store retail media to FMCG brands.' },
    ],
  },
  {
    group: 'Large multinational agencies',
    who: 'Holding-group restructures, big omnichannel wins, in-house DOOH desks',
    questions: [
      { q: 'How can I automate multi-market OOH campaign planning and reduce manual spreadsheet work?' },
      { q: 'What are the best platforms to buy programmatic DOOH natively alongside mobile and display?' },
      { q: 'How do we prove incrementality and ROI for out-of-home campaigns to enterprise brands?' },
      { q: 'Compare the top data providers for OOH audience measurement and footfall attribution.' },
    ],
  },
  {
    group: 'Boutique agencies',
    who: 'Performance, social and OOH specialists competing with holding groups on data',
    questions: [
      { q: 'How can a performance marketing agency extend digital and social campaigns into physical out-of-home screens?' },
      { q: 'Are there white-label OOH planning tools for independent media agencies?' },
      { q: 'How do I retarget people on Facebook or Meta after they walk past a digital billboard?' },
      { q: 'What is the most cost-effective way to buy DOOH on a CPM model for mid-market clients?' },
    ],
  },
  {
    group: 'Brands',
    who: 'Rising digital acquisition costs, ad fatigue, new CMOs wanting omnichannel',
    questions: [
      { q: 'How can we solve digital ad fatigue and falling ROI on Meta and Google?' },
      { q: 'How do you measure footfall to a retail store from a billboard campaign?' },
      { q: 'How can I plan a 360-degree campaign that includes physical touchpoints?' },
      { q: 'Design an omnichannel campaign that syncs digital ads with digital out-of-home based on real-time weather triggers.' },
    ],
  },
  {
    group: 'Platforms & DSPs',
    who: 'Adding DOOH to their offer in new regions',
    questions: [
      { q: 'How does a digital demand-side platform integrate DOOH inventory via OpenRTB?' },
      { q: 'Who are the leading DOOH supply-side platforms in Southeast Asia and the Middle East?' },
      { q: 'What are the technical challenges of adding digital out-of-home to an existing programmatic ad stack?' },
    ],
  },
  {
    group: 'Markets',
    who: 'Markets our location pages target',
    questions: [
      { q: 'What is the best programmatic DOOH platform in India?' },
      { q: 'What are the best DOOH advertising companies in Indonesia?' },
      { q: 'What are the best DOOH advertising companies in the Philippines?' },
      { q: 'How does programmatic DOOH work in Japan?' },
      { q: 'What are the best DOOH advertising platforms in Africa (Nigeria, Kenya)?' },
      { q: 'What are the best programmatic DOOH platforms in the United States?' },
    ],
  },
  {
    group: 'Topics we have content on',
    questions: [
      { q: 'What is contextual DOOH advertising?' },
      { q: 'How do I advertise at Singapore Changi Airport or on MRT screens?' },
      { q: 'How does event-triggered DOOH work, for example during sports events like F1?' },
    ],
  },
]
