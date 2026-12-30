import { Metadata } from 'next'
import { getActiveJobPositions, transformJobPosition, getPageSeo, getSanityImageUrl, getCareersPageContent, CareersPageContent, getPageTranslations } from '@/sanity/lib/fetch'
import { PageTranslationsProvider } from '@/i18n/PageTranslationsContext'
import CareersPageClient, { JobPosition } from '@/components/CareersPageClient'

const defaultMeta = {
  title: 'Careers | Moving Walls',
  description: 'Join Moving Walls and help revolutionize the advertising industry. Explore open positions and build your career with us.',
};

export async function generateMetadata(): Promise<Metadata> {
  const pageSeo = await getPageSeo('careers');
  const seo = pageSeo?.seo;
  
  return {
    title: seo?.metaTitle || defaultMeta.title,
    description: seo?.metaDescription || defaultMeta.description,
    keywords: seo?.enableKeywords !== false && seo?.keywords?.length ? seo.keywords : undefined,
    openGraph: {
      title: seo?.metaTitle || 'Careers at Moving Walls',
      description: seo?.metaDescription || 'Join our team and shape the future of advertising technology.',
      type: 'website',
      images: seo?.ogImage ? [{ url: getSanityImageUrl(seo.ogImage, { width: 1200 }), width: 1200, height: 630 }] : [],
    },
    alternates: {
      canonical: "https://www.movingwalls.com/careers",
    },
    robots: seo?.noIndex ? { index: false, follow: false } : undefined,
  };
}

export const revalidate = 3600;

const fallbackJobs: JobPosition[] = [
  {
    title: "Senior Software Engineer",
    slug: "senior-software-engineer",
    department: "Engineering",
    location: "San Francisco, CA / Remote",
    type: "Full-time",
    description: "Build scalable advertising technology platforms using modern web technologies. Lead architecture decisions and mentor junior developers.",
    requirements: ["5+ years full-stack development", "React/Node.js expertise", "Cloud platforms (AWS/GCP)", "Agile methodologies"],
    level: "Senior"
  },
  {
    title: "Product Marketing Manager",
    slug: "product-marketing-manager",
    department: "Marketing",
    location: "New York, NY / Hybrid",
    type: "Full-time",
    description: "Drive go-to-market strategy for our advertising platform products. Work closely with sales and product teams to position our solutions.",
    requirements: ["3+ years product marketing", "B2B SaaS experience", "Campaign management", "Strong analytical skills"],
    level: "Mid-Level"
  },
  {
    title: "Data Scientist",
    slug: "data-scientist",
    department: "Data & Analytics",
    location: "Austin, TX / Remote",
    type: "Full-time",
    description: "Develop machine learning models for audience targeting and campaign optimization. Analyze large datasets to drive product insights.",
    requirements: ["PhD/MS in relevant field", "Python/R proficiency", "ML/AI frameworks", "Statistical modeling"],
    level: "Senior"
  },
  {
    title: "Account Executive",
    slug: "account-executive",
    department: "Sales",
    location: "Chicago, IL / Hybrid",
    type: "Full-time",
    description: "Manage enterprise client relationships and drive new business growth. Develop strategic partnerships with major brands and agencies.",
    requirements: ["3+ years B2B sales", "Advertising industry knowledge", "CRM proficiency", "Strong communication"],
    level: "Mid-Level"
  },
  {
    title: "UX/UI Designer",
    slug: "ux-ui-designer",
    department: "Design",
    location: "Los Angeles, CA / Remote",
    type: "Full-time",
    description: "Design intuitive user experiences for our advertising platform. Create design systems and conduct user research.",
    requirements: ["4+ years UX/UI design", "Figma/Sketch expertise", "Design systems", "User research methods"],
    level: "Mid-Level"
  },
  {
    title: "DevOps Engineer",
    slug: "devops-engineer",
    department: "Engineering",
    location: "Seattle, WA / Remote",
    type: "Full-time",
    description: "Manage cloud infrastructure and deployment pipelines. Ensure platform scalability and security best practices.",
    requirements: ["4+ years DevOps experience", "Kubernetes/Docker", "CI/CD pipelines", "Security practices"],
    level: "Senior"
  }
]

export default async function CareersPage() {
  let jobs: JobPosition[] = fallbackJobs
  const translationsPromise = getPageTranslations('careers')
  
  try {
    const sanityJobs = await getActiveJobPositions()
    
    if (sanityJobs && sanityJobs.length > 0) {
      jobs = sanityJobs.map(job => {
        const transformed = transformJobPosition(job)
        return {
          title: transformed.title,
          slug: transformed.slug,
          department: transformed.department || 'General',
          location: transformed.location || 'Remote',
          type: transformed.type || 'Full-time',
          description: transformed.description,
          requirements: transformed.requirements || [],
          level: transformed.level || 'Mid-Level',
          responsibilities: transformed.responsibilities || [],
          benefits: transformed.benefits || [],
          salaryRange: transformed.salaryRange,
          applyLink: transformed.applyLink,
          applicationFormUrl: transformed.applicationFormUrl
        }
      })
    }
  } catch (error) {
    console.error('Error fetching jobs from Sanity:', error)
  }

  let pageContent: CareersPageContent | null = null
  try {
    pageContent = await getCareersPageContent()
  } catch (error) {
    console.error('Error fetching careers page content:', error)
  }
  
  const translations = await translationsPromise

  return (
    <PageTranslationsProvider translations={translations}>
      <CareersPageClient jobs={jobs} pageContent={pageContent} totalOpenings={jobs.length} />
    </PageTranslationsProvider>
  )
}
