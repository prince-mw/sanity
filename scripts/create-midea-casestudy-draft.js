// One-off script: creates the Midea (Nigeria, Ethiopia & Senegal) case study as a DRAFT.
// Source: "Midea Case study" Google Slides deck (1IIik48lLwCJOqCvLHHhQzL9EfzgZgRYrJ64O3U3lBTI), Dec 2026.
// Midea + Sevens names approved by Dg. Page title kept exactly as on the slide.
// "Audience Insights" band added as two extra metrics (Dg). location "Africa" joins the existing filter.
// publishedAt 2026-12-02 so it sits first on the overview page.
// Nothing goes live until this one doc is published (Studio, or publish it by id).
//
// Usage: node scripts/create-midea-casestudy-draft.js <photo>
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
  id: 'case-study-midea-dooh-nigeria-ethiopia-senegal',
  publishedAt: '2026-12-02T04:30:00.000Z',
  slug: 'midea-measurable-dooh-campaigns-nigeria-ethiopia-senegal',
  client: 'Midea',
  industry: 'technology',
  location: 'Africa',
  categoryBadge: 'measurement-brand-lift',
  title: 'How Midea Delivered Measurable DOOH Campaigns Across Three African Markets',
  titleHighlight: 'Measurable DOOH Campaigns',
  metaLine: 'Nigeria, Ethiopia & Senegal · 2026 · DOOH Campaigns · Midea × Sevens × Moving Walls',
  challenge:
    'Midea aimed to strengthen brand visibility across African markets while gaining measurable insights into campaign reach, audience demographics and performance across different countries.',
  whatWeDid: [
    'Delivered Midea OOH campaigns across Nigeria, Ethiopia and Senegal.',
    "Leveraged Moving Walls' measurement capabilities to track campaign delivery and audience exposure in individual markets.",
    'Analysed impressions, unique reach, frequency and audience demographics across markets.',
    'Provided market-level performance reports to help Midea understand audience profiles and campaign performance',
  ],
  whyItWorked:
    'Moving Walls combined multi-market campaign execution with market-level audience measurement, providing Midea with visibility into campaign reach, frequency and audience profiles across different African markets.',
  metrics: [
    { label: 'Combined impressions', value: '6.72M' },
    { label: 'Combined reported unique reach', value: '450k+' },
    { label: 'Nigeria campaign frequency', value: '16.87' },
    { label: 'Markets with completed reports', value: '2' },
    { label: 'Largest age group across both markets', value: '25-34' },
    { label: 'Leading audience segment across both markets', value: 'Commuters' },
  ],
  seo: {
    // 549px at Arial 20px; description 928px at Arial 14px
    metaTitle: 'Midea Measured DOOH Reach in Nigeria, Ethiopia & Senegal',
    metaDescription:
      'Midea ran DOOH campaigns in Nigeria, Ethiopia and Senegal, with Moving Walls measurement tracking 6.72M impressions and 450K+ unique reach.',
  },
};

const key = (i) => `k${i}${Math.random().toString(36).slice(2, 8)}`;

async function run() {
  const [photo] = process.argv.slice(2);
  if (!photo) {
    console.error('Usage: node scripts/create-midea-casestudy-draft.js <photo>');
    process.exit(1);
  }

  const asset = await client.assets.upload('image', fs.createReadStream(photo), {
    filename: `${CS.slug}${path.extname(photo) || '.png'}`,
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
