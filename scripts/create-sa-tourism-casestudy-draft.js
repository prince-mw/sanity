// One-off script: creates the South African Tourism weather-trigger case study as a DRAFT.
// Source: "Global Case Study Deck - New Format (Anonymized)" deck, slide h5b467ba978567140_0_0 (Nov 2026).
// Client name approved by Dg. Slide footer said "Malaysia" – corrected to South Africa.
// publishedAt 2026-10-06: after the campaign (14–30 Sep 2026) and newest on the overview page.
// Nothing goes live until the draft is published (Studio or scripts/publish-onepager-drafts.js).
//
// Usage: node scripts/create-sa-tourism-casestudy-draft.js <photo.jpg>
const fs = require('fs');
const path = require('path');
const { createClient } = require('@sanity/client');

// Minimal .env.local loader (no dotenv dependency in this project)
const envPath = path.join(__dirname, '..', '.env.local');
for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (match && !process.env[match[1]]) {
    process.env[match[1]] = match[2].trim();
  }
}

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'u10im6di',
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
  apiVersion: '2025-01-01',
  useCdn: false,
  token: process.env.SANITY_API_TOKEN,
});

const CS = {
  id: 'case-study-sa-tourism-weather-triggered-dooh',
  publishedAt: '2026-10-06T04:30:00.000Z',
  slug: 'sa-tourism-weather-triggered-dooh-shot-left-travel',
  client: 'South African Tourism',
  industry: 'travel',
  location: 'South Africa',
  categoryBadge: 'campaign',
  // Page title kept exactly as on the slide (Dg)
  title: 'SA tourism used weather triggers to prompt locals through DOOH to take sho’t left travels',
  titleHighlight: 'weather triggers',
  metaLine: 'South Africa · DOOH campaign · South African Tourism',
  challenge:
    'South African Tourism wanted to boost domestic travel during Tourism Month and the September school holidays. The challenge was reaching travelers spread across three provinces while promoting the annual "Great South African Sale," which offered up to 50% off selected travel deals and packages.',
  whatWeDid: [
    'Activated 15 DOOH screens bought programmatically',
    'Screens ran 24 hours a day for 17 days, 14 to 30 September 2026',
    "The creatives were weather triggered, so they changed dynamically to adapt to the region's weather",
  ],
  whyItWorked:
    'From airport, to highways and malls, the screens prompted locals and visitors to explore travel deals, stays, and activities across South Africa.',
  metrics: [
    { label: 'Audience Impressions', value: '5,932,660' },
    { label: 'Unique Reach', value: '1,302,363' },
    { label: 'Of 25 to 34 year-olds saw the campaign', value: '30%+' },
  ],
  seo: {
    // Google-only title (Dg): 556px at Arial 20px; description 913px at Arial 14px
    metaTitle: "SA Tourism's Weather-Triggered DOOH Drove Sho't Left Trips",
    metaDescription:
      'South African Tourism used weather-triggered programmatic DOOH on 15 screens to promote the Great South African Sale, reaching 1.3M people.',
  },
};

const key = (i) => `k${i}${Math.random().toString(36).slice(2, 8)}`;

async function run() {
  const [photo] = process.argv.slice(2);
  if (!photo) {
    console.error('Usage: node scripts/create-sa-tourism-casestudy-draft.js <photo.jpg>');
    process.exit(1);
  }

  const asset = await client.assets.upload('image', fs.createReadStream(photo), {
    filename: `${CS.slug}.jpg`,
  });

  await client.createOrReplace({
    _id: `drafts.${CS.id}`,
    _type: 'caseStudy',
    isPublished: true,
    status: 'published',
    publishedAt: CS.publishedAt,
    title: CS.title,
    slug: { _type: 'slug', current: CS.slug },
    client: CS.client,
    industry: CS.industry,
    location: CS.location,
    featuredImage: { _type: 'image', asset: { _type: 'reference', _ref: asset._id } },
    titleHighlight: CS.titleHighlight,
    categoryBadge: CS.categoryBadge,
    metaLine: CS.metaLine,
    challenge: CS.challenge,
    whatWeDid: CS.whatWeDid,
    whyItWorked: CS.whyItWorked,
    metrics: CS.metrics.map((m, i) => ({ _key: key(i), ...m })),
    seo: { _type: 'seo', ...CS.seo },
  });
  console.log(`Draft created: drafts.${CS.id} → /case-studies/${CS.slug}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
