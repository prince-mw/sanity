import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import { client, previewClient, urlFor } from './client'
import { sanitizeHtml } from '@/lib/sanitize'
import type { LocationData } from '@/data/staticLocationData'
import { defaultRetailMediaContent, type RetailMediaContent } from '@/data/retail-media-page'
import { defaultPartners, type PartnerPageContent } from '@/data/partners'
import type { LocaleValue, LocaleTranslations } from '@/i18n/config'
import { buildPageTranslations, type PageTranslations } from '@/lib/pageTranslations'

// Per-request deduplication: identical query+params won't fire twice within the same render tree
// (e.g. generateMetadata + page body both calling getBlogPostBySlug for the same slug)
const dedupedClientFetch = cache(
  (query: string, paramsJson: string) =>
    client.fetch(query, paramsJson ? JSON.parse(paramsJson) : undefined, {
      next: { tags: ['sanity'] },
    })
)

// Cross-request cache for shared layout data (header/footer/menu/analytics/forms) fetched on
// every page. root layout.tsx reads cookies()/headers() for locale detection, which makes the
// whole site render dynamically per-request — so a plain client.fetch() in that tree is never
// reused across requests and fires on literally every page view instead of once an hour. This
// is a separate cache keyed off the query string itself, so it stays cached regardless of the
// route's own dynamic/static status. Paired with revalidateTag('sanity-shared') in the Sanity
// webhook so edits to these documents still show up within seconds, not after a full hour.
export const cachedSanityFetch = unstable_cache(
  (query: string, paramsJson?: string) =>
    client.fetch(query, paramsJson ? JSON.parse(paramsJson) : undefined),
  ['sanity-shared-fetch'],
  { revalidate: 3600, tags: ['sanity-shared'] }
)

// Safe fetch wrapper - prevents page crashes on Sanity network errors
export async function safeFetch<T>(query: string, params?: Record<string, unknown>, fallback?: T): Promise<T> {
  try {
    return await dedupedClientFetch(query, params ? JSON.stringify(params) : '') as T
  } catch (error) {
    console.error('[Sanity Fetch Error]', error)
    return (fallback !== undefined ? fallback : null) as T
  }
}

// SEO Interface - reusable for all content types
export interface SanitySEO {
  metaTitle?: string
  metaDescription?: string
  ogImage?: any
  keywords?: string[]
  enableKeywords?: boolean
  noIndex?: boolean
}

// Helper function to get Sanity image URL with optional transformations
export function getSanityImageUrl(
  image: any,
  options?: { width?: number; height?: number; quality?: number; fit?: 'crop' }
): string {
  if (!image || !image.asset) return ''

  try {
    let builder = urlFor(image)

    if (options?.width) {
      builder = builder.width(options.width)
    }
    if (options?.height) {
      builder = builder.height(options.height)
    }
    // Without fit=crop, width+height only bounds the image (e.g. 1092x630), it doesn't fill the box
    if (options?.fit) {
      builder = builder.fit(options.fit)
    }
    if (options?.quality) {
      builder = builder.quality(options.quality)
    } else {
      builder = builder.quality(85) // Default quality
    }
    
    return builder.auto('format').url()
  } catch (error) {
    console.error('Error generating Sanity image URL:', error)
    return ''
  }
}

// Types
export interface SanityBlogPost {
  _id: string
  title: string
  slug: { current: string }
  language?: string
  excerpt: string
  content: any[] // Portable Text blocks
  publishedAt: string
  featuredImage?: any
  readTime?: string
  author?: {
    _id?: string
    name: string
    image?: any
    role?: string
    bio?: any[]
    linkedin?: string
  }
  categories?: Array<{
    title: string
    slug: { current: string }
    color?: string
  }>
  seo?: SanitySEO
}

export interface SanityCaseStudy {
  _id: string
  title: string
  slug: { current: string }
  client: string
  clientLogo?: any
  featuredImage?: any
  industry: string
  location: string
  excerpt: string
  content?: any[]
  metrics?: any[]
  publishedAt: string
  seo?: SanitySEO
  metaDescription?: string
  titleHighlight?: string
  categoryBadge?: string
  metaLine?: string
  challenge?: string
  whatWeDid?: string[]
  whyItWorked?: string
}

// Helper for publishing filters - content must be published and not scheduled for future
const publishedFilter = `isPublished == true && status == "published" && (scheduledPublishAt == null || scheduledPublishAt <= now())`
// Safe filter for content types where existing data may not have status set (e.g. seeded/migrated without workflow fields)
const safePublishedFilter = `isPublished != false && status != "archived" && (scheduledPublishAt == null || scheduledPublishAt <= now())`

// Blog Post Queries
export async function getAllBlogPosts(): Promise<SanityBlogPost[]> {
  const query = `
    *[_type == "blogPost" && ${publishedFilter}] | order(publishedAt desc) {
      _id,
      title,
      slug,
      language,
      "excerpt": seo.metaDescription,
      publishedAt,
      readTime,
      featuredImage,
      "author": author->{name, image, role},
      "categories": categories[]->{title, slug, color}
    }
  `
  return safeFetch(query)
}

export async function getBlogPostBySlug(slug: string, preview: boolean = false): Promise<SanityBlogPost | null> {
  const query = `
    *[_type == "blogPost" && slug.current == $slug][0] {
      _id,
      title,
      slug,
      language,
      "excerpt": seo.metaDescription,
      content[] {
        ...,
        _type == "video" => {
          ...,
          "videoFileUrl": videoFile.asset->url,
          "videoFileMimeType": videoFile.asset->mimeType
        }
      },
      publishedAt,
      readTime,
      featuredImage,
      "author": author->{_id, name, image, role, bio, linkedin},
      "categories": categories[]->{title, slug, color},
      seo {
        metaTitle,
        metaDescription,
        ogImage,
        keywords,
        enableKeywords,
        noIndex
      }
    }
  `
  // The public `client` only ever sees published documents — a draft-only post (never
  // published) is invisible to it regardless of query filters. Preview mode needs the
  // draft-aware `previewClient` instead, bypassing the published-only dedup/cache wrapper.
  if (preview) {
    return previewClient.fetch(query, { slug })
  }
  return safeFetch(query, { slug })
}

export async function getBlogCategories(): Promise<Array<{ title: string; slug: { current: string } }>> {
  const query = `
    *[_type == "category"] | order(title asc) {
      title,
      slug
    }
  `
  return safeFetch(query)
}

export async function getFeaturedBlogPost(): Promise<SanityBlogPost | null> {
  const query = `
    *[_type == "blogPost" && ${publishedFilter}] | order(publishedAt desc)[0] {
      _id,
      title,
      slug,
      language,
      "excerpt": seo.metaDescription,
      publishedAt,
      readTime,
      featuredImage,
      "author": author->{name, image, role},
      "categories": categories[]->{title, slug, color}
    }
  `
  return safeFetch(query)
}

// Improved related posts algorithm with multi-criteria matching
export async function getRelatedBlogPosts(
  currentSlug: string,
  categoryTitles: string[],
  authorId?: string,
  limit: number = 3,
  language?: string
): Promise<SanityBlogPost[]> {
  // Keep related-post suggestions in the same language as the post being read
  const languageFilter = `(language == $language || (!defined(language) && $language == "en"))`
  const queryLanguage = language || 'en'

  // First, try to find posts with matching categories or same author
  const query = `
    *[_type == "blogPost" && slug.current != $currentSlug && ${publishedFilter} && ${languageFilter}] {
      _id,
      title,
      slug,
      language,
      "excerpt": seo.metaDescription,
      publishedAt,
      readTime,
      featuredImage,
      "author": author->{_id, name, image, role},
      "categories": categories[]->{title, slug, color},
      // Calculate relevance score
      "categoryMatchCount": count(categories[@->title in $categories]),
      "hasAuthorMatch": author._ref == $authorId
    }
    // Sort by category matches (more matches = higher), then author match, then recency
    | order(categoryMatchCount desc, hasAuthorMatch desc, publishedAt desc)
    [0...$limit] {
      _id,
      title,
      slug,
      language,
      excerpt,
      publishedAt,
      readTime,
      featuredImage,
      "author": author,
      "categories": categories
    }
  `

  const results = await safeFetch<SanityBlogPost[]>(query, {
    currentSlug,
    categories: categoryTitles.length > 0 ? categoryTitles : [''],
    authorId: authorId || '',
    limit: limit - 1,
    language: queryLanguage
  }, [])

  // If we don't have enough related posts, supplement with recent posts
  if (results.length < limit) {
    const existingSlugs = [currentSlug, ...results.map((p: SanityBlogPost) => p.slug?.current)]
    const neededCount = limit - results.length

    const recentQuery = `
      *[_type == "blogPost" && !(slug.current in $existingSlugs) && ${publishedFilter} && ${languageFilter}]
      | order(publishedAt desc)[0...$neededCount] {
        _id,
        title,
        slug,
        language,
        "excerpt": seo.metaDescription,
        publishedAt,
        readTime,
        featuredImage,
        "author": author->{name, image, role},
        "categories": categories[]->{title, slug, color}
      }
    `

    const recentPosts = await safeFetch<SanityBlogPost[]>(recentQuery, {
      existingSlugs,
      neededCount: neededCount - 1,
      language: queryLanguage
    }, [])

    return [...results, ...recentPosts]
  }

  return results
}

// Case Study Queries
export async function getAllCaseStudies(): Promise<SanityCaseStudy[]> {
  const query = `
    *[_type == "caseStudy" && ${publishedFilter}] | order(publishedAt desc) {
      _id,
      title,
      slug,
      client,
      clientLogo,
      featuredImage,
      industry,
      location,
      excerpt,
      publishedAt,
      categoryBadge,
      challenge,
      "metaDescription": seo.metaDescription
    }
  `
  return safeFetch(query)
}

export async function getCaseStudyBySlug(slug: string, preview: boolean = false): Promise<SanityCaseStudy | null> {
  const query = `
    *[_type == "caseStudy" && slug.current == $slug][0] {
      _id,
      title,
      slug,
      client,
      clientLogo,
      featuredImage,
      industry,
      location,
      excerpt,
      content[] {
        ...,
        _type == "video" => {
          ...,
          "videoFileUrl": videoFile.asset->url,
          "videoFileMimeType": videoFile.asset->mimeType
        }
      },
      metrics,
      titleHighlight,
      categoryBadge,
      metaLine,
      challenge,
      whatWeDid,
      whyItWorked,
      publishedAt,
      seo {
        metaTitle,
        metaDescription,
        ogImage,
        keywords,
        enableKeywords,
        noIndex
      }
    }
  `
  // The public `client` only ever sees published documents — a draft-only edit is invisible
  // to it regardless of query filters. Preview mode needs the draft-aware `previewClient`
  // instead, same pattern as getBlogPostBySlug.
  if (preview) {
    return previewClient.fetch(query, { slug })
  }
  return safeFetch(query, { slug })
}

// Helper to convert Sanity blog post to format compatible with existing UI
export function transformBlogPost(post: SanityBlogPost) {
  return {
    slug: post.slug?.current || '',
    title: post.title || '',
    language: post.language || 'en',
    excerpt: post.excerpt || '',
    content: portableTextToHtml(post.content) || '',
    rawContent: post.content || null,
    category: post.categories?.[0]?.title || 'General',
    author: post.author?.name || 'Moving Walls Team',
    authorRole: post.author?.role,
    authorImage: getSanityImageUrl(post.author?.image, { width: 100 }) || '',
    authorBio: post.author?.bio ? portableTextToHtml(post.author.bio) : '',
    authorLinkedin: post.author?.linkedin || '',
    date: post.publishedAt ? formatDate(post.publishedAt) : '',
    publishedAt: post.publishedAt || '',
    readTime: post.readTime || '5 min read',
    featuredImage: getSanityImageUrl(post.featuredImage, { width: 1200 }) || '/assets/images/blog-placeholder.svg',
    tags: post.categories?.map(c => c.title) || [],
    featured: false,
  }
}

// Matches the `industry` options list in studio/schemas/caseStudy.ts (value -> display title)
const caseStudyIndustryLabels: Record<string, string> = {
  retail: 'Retail',
  finance: 'Finance',
  healthcare: 'Healthcare',
  technology: 'Technology',
  fmcg: 'FMCG',
  automotive: 'Automotive',
  entertainment: 'Entertainment',
  travel: 'Travel',
  'real-estate': 'Real Estate',
  other: 'Other',
};

// Helper to convert Sanity case study to format compatible with existing UI
export function transformCaseStudy(study: SanityCaseStudy) {
  const content = portableTextToHtml(study.content) || '';

  return {
    slug: study.slug?.current || '',
    title: study.title || '',
    brand: study.client || '',
    clientLogo: getSanityImageUrl(study.clientLogo, { width: 200 }) || '',
    country: study.location?.trim() || '',
    industry: (study.industry && caseStudyIndustryLabels[study.industry]) || study.industry || 'Other',
    excerpt: study.excerpt || '',
    content: content,
    rawContent: study.content || null,
    metrics: study.metrics || [],
    featuredImage: getSanityImageUrl(study.featuredImage, { width: 1200 }) || '/assets/images/case-study-placeholder.svg',
    date: study.publishedAt ? formatDate(study.publishedAt) : '',
    titleHighlight: study.titleHighlight || '',
    categoryBadge: study.categoryBadge || '',
    metaLine: study.metaLine || '',
    challenge: study.challenge || '',
    whatWeDid: study.whatWeDid || [],
    whyItWorked: study.whyItWorked || '',
  }
}

// Simple date formatter
function formatDate(isoDate: string): string {
  try {
    const date = new Date(isoDate)
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    })
  } catch {
    return isoDate
  }
}

// Enhanced portable text to HTML (for content display with proper formatting)
function portableTextToHtml(blocks: any[] | undefined): string {
  if (!blocks || !Array.isArray(blocks)) return ''
  
  const rawParts: Array<string | { listTag: string; html: string }> = blocks.map(block => {
    if (block._type === 'block') {
      // Process children with marks (bold, italic, links, etc.)
      const processChildren = (children: any[]): string => {
        if (!children || !Array.isArray(children)) return ''
        
        return children.map(child => {
          let text = child.text || ''
          const marks = child.marks || []
          
          // Find mark definitions for links
          const markDefs = block.markDefs || []
          
          // Apply marks in reverse order for proper nesting
          marks.forEach((mark: string) => {
            if (mark === 'strong') {
              text = `<strong>${text}</strong>`
            } else if (mark === 'em') {
              text = `<em>${text}</em>`
            } else if (mark === 'code') {
              text = `<code class="bg-mw-gray-100 text-mw-gray-800 px-1.5 py-0.5 rounded text-sm font-mono">${text}</code>`
            } else if (mark === 'underline') {
              text = `<span class="underline">${text}</span>`
            } else if (mark === 'strike-through') {
              text = `<span class="line-through">${text}</span>`
            } else {
              // Check for link marks
              const linkDef = markDefs.find((def: any) => def._key === mark)
              if (linkDef && linkDef._type === 'link') {
                const href = linkDef.href || '#'
                const isExternal = href.startsWith('http')
                if (isExternal) {
                  text = `<a href="${href}" target="_blank" rel="noopener noreferrer" class="text-mw-blue-600 hover:text-mw-blue-700 underline">${text}</a>`
                } else {
                  text = `<a href="${href}" class="text-mw-blue-600 hover:text-mw-blue-700 underline">${text}</a>`
                }
              }
            }
          })
          
          return text
        }).join('')
      }
      
      const content = processChildren(block.children)

      // Bullet / numbered list items: emitted as <li> and wrapped in <ul>/<ol> below
      if (block.listItem) {
        const tag = block.listItem === 'number' ? 'ol' : 'ul'
        return { listTag: tag, html: `<li class="text-mw-gray-700 leading-relaxed">${content}</li>` }
      }

      switch (block.style) {
        case 'h1': return `<h1 class="text-4xl font-bold text-mw-gray-900 mt-12 mb-6">${content}</h1>`
        case 'h2': return `<h2 class="text-3xl font-bold text-mw-gray-900 mt-10 mb-5">${content}</h2>`
        case 'h3': return `<h3 class="text-2xl font-bold text-mw-gray-900 mt-8 mb-4">${content}</h3>`
        case 'h4': return `<h4 class="text-xl font-semibold text-mw-gray-900 mt-6 mb-3">${content}</h4>`
        case 'blockquote': return `<blockquote class="border-l-4 border-mw-blue-500 bg-mw-blue-50 py-4 px-6 rounded-r-lg my-6 italic text-mw-gray-700">${content}</blockquote>`
        default: return `<p class="text-mw-gray-700 leading-relaxed mb-6">${content}</p>`
      }
    }
    
    // Handle list items
    if (block._type === 'list') {
      const listItems = block.children?.map((item: any) => {
        const itemContent = item.children?.map((child: any) => child.text || '').join('') || ''
        return `<li class="text-mw-gray-700 leading-relaxed">${itemContent}</li>`
      }).join('\n') || ''
      
      if (block.listItem === 'number') {
        return `<ol class="list-decimal list-inside space-y-2 my-6 text-mw-gray-700 ml-4">${listItems}</ol>`
      }
      return `<ul class="list-disc list-inside space-y-2 my-6 text-mw-gray-700 ml-4">${listItems}</ul>`
    }
    
    // Handle code blocks
    if (block._type === 'codeBlock') {
      const lang = block.language || 'code'
      // If the code block contains HTML (explicit language or auto-detected), render it as actual HTML content
      if (block.code && (lang === 'html' || block.code.trim().startsWith('<'))) {
        return `<div class="my-8 html-embed">${block.code}</div>`
      }
      const code = (block.code || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
      return `
        <pre class="bg-mw-gray-900 text-mw-gray-100 rounded-xl p-6 overflow-x-auto my-6">
          <div class="flex justify-between items-center mb-4 pb-3 border-b border-mw-gray-700">
            <span class="text-xs text-mw-gray-400 uppercase tracking-wider">${lang}</span>
          </div>
          <code class="text-sm font-mono">${code}</code>
        </pre>
      `
    }

    // Handle HTML embeds
    if (block._type === 'htmlEmbed' && block.code) {
      return `<div class="my-8 html-embed">${block.code}</div>`
    }

    // Handle code type (from @sanity/code-input plugin)
    if (block._type === 'code' && block.code) {
      const lang = block.language || ''
      // If the code is HTML (explicit language or auto-detected), render as embedded HTML
      if (lang === 'html' || block.code.trim().startsWith('<')) {
        return `<div class="my-8 html-embed">${block.code}</div>`
      }
      const code = (block.code || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
      return `
        <pre class="bg-mw-gray-900 text-mw-gray-100 rounded-xl p-6 overflow-x-auto my-6">
          <code class="text-sm font-mono">${code}</code>
        </pre>
      `
    }

    // Handle videos
    if (block._type === 'video') {
      // Uploaded video file
      if (block.videoType === 'file' && block.videoFileUrl) {
        const caption = block.caption || ''
        return `
          <figure class="my-8">
            <video class="w-full rounded-xl" autoplay muted loop preload="auto" playsinline>
              <source src="${block.videoFileUrl}" type="${block.videoFileMimeType || 'video/mp4'}" />
            </video>
            ${caption ? `<figcaption class="text-center text-sm text-mw-gray-500 mt-3">${caption}</figcaption>` : ''}
          </figure>
        `
      }
      // YouTube/Vimeo URL
      if (block.url) {
        const url = block.url
        const caption = block.caption || ''
        const youtubeMatch = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([^&\s?]+)/.exec(url)
        const vimeoMatch = /vimeo\.com\/(?:video\/)?(\d+)/.exec(url)
        let embedUrl = ''
        if (youtubeMatch) embedUrl = `https://www.youtube.com/embed/${youtubeMatch[1]}`
        else if (vimeoMatch) embedUrl = `https://player.vimeo.com/video/${vimeoMatch[1]}`
        if (embedUrl) {
          return `
            <figure class="my-8">
              <div class="relative aspect-video rounded-xl overflow-hidden bg-gray-100">
                <iframe src="${embedUrl}" class="w-full h-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen title="${caption || 'Embedded video'}"></iframe>
              </div>
              ${caption ? `<figcaption class="text-center text-sm text-mw-gray-500 mt-3">${caption}</figcaption>` : ''}
            </figure>
          `
        }
      }
      return ''
    }

    // Handle images
    if (block._type === 'image' && block.asset) {
      const imageUrl = getSanityImageUrl(block, { width: 1200 })
      const alt = block.alt || 'Content image'
      const caption = block.caption || ''
      
      if (imageUrl) {
        return `
          <figure class="my-8">
            <img src="${imageUrl}" alt="${alt}" class="w-full rounded-xl" loading="lazy" />
            ${caption ? `<figcaption class="text-center text-sm text-mw-gray-500 mt-3">${caption}</figcaption>` : ''}
          </figure>
        `
      }
    }

    // Handle callout blocks
    if (block._type === 'callout') {
      const typeMap: Record<string, { bg: string; border: string; icon: string }> = {
        info: { bg: 'bg-blue-50', border: 'border-blue-400', icon: '💡' },
        warning: { bg: 'bg-amber-50', border: 'border-amber-400', icon: '⚠️' },
        success: { bg: 'bg-green-50', border: 'border-green-400', icon: '✅' },
        error: { bg: 'bg-red-50', border: 'border-red-400', icon: '❌' },
        tip: { bg: 'bg-purple-50', border: 'border-purple-400', icon: '💬' },
        note: { bg: 'bg-gray-50', border: 'border-gray-400', icon: '📝' },
      }
      const s = typeMap[block.type] || typeMap.info
      const title = block.title ? `<h4 class="font-semibold text-mw-gray-900 mb-2">${block.title}</h4>` : ''
      return `<div class="my-6 p-4 ${s.bg} border-l-4 ${s.border} rounded-r-lg"><div class="flex items-start gap-3"><span class="text-xl flex-shrink-0">${s.icon}</span><div class="flex-1">${title}<p class="text-mw-gray-700 leading-relaxed">${block.content || ''}</p></div></div></div>`
    }

    // Handle stat blocks
    if (block._type === 'statBlock') {
      const themeMap: Record<string, { bg: string; text: string; label: string }> = {
        light: { bg: 'bg-white border border-mw-gray-200', text: 'text-mw-blue-600', label: 'text-mw-gray-600' },
        dark: { bg: 'bg-mw-gray-900', text: 'text-white', label: 'text-mw-gray-300' },
        blue: { bg: 'bg-mw-blue-600', text: 'text-white', label: 'text-mw-blue-100' },
      }
      const s = themeMap[block.theme] || themeMap.light
      const stats = (block.stats || []).map((stat: any) =>
        `<div class="text-center"><div class="text-3xl font-bold ${s.text} mb-2">${stat.value || ''}</div><div class="text-sm font-medium ${s.label}">${stat.label || ''}</div>${stat.description ? `<div class="text-xs mt-1 ${s.label} opacity-80">${stat.description}</div>` : ''}</div>`
      ).join('')
      return `<div class="my-8 p-6 ${s.bg} rounded-xl"><div class="${block.layout === 'row' ? 'flex flex-wrap justify-center gap-8' : 'grid grid-cols-2 gap-4'}">${stats}</div></div>`
    }

    // Handle CTA buttons
    if (block._type === 'ctaButton') {
      // `not-prose` opts this anchor out of the blog content's .prose typography styling
      // (which otherwise applies its own link color + hover underline to every <a> tag,
      // overriding the button's own text-white/no-underline classes below).
      const styleMap: Record<string, string> = {
        primary: 'not-prose no-underline hover:no-underline bg-mw-blue-600 hover:bg-mw-blue-700 text-white px-6 py-3 rounded-lg font-semibold',
        secondary: 'not-prose no-underline hover:no-underline border-2 border-mw-blue-600 text-mw-blue-600 hover:bg-mw-blue-50 px-6 py-3 rounded-lg font-semibold',
        dark: 'not-prose no-underline hover:no-underline bg-mw-gray-900 hover:bg-mw-gray-800 text-white px-6 py-3 rounded-lg font-semibold',
        link: 'not-prose no-underline hover:no-underline text-mw-blue-600 hover:text-mw-blue-700 font-semibold',
      }
      const align = block.alignment === 'center' ? 'justify-center' : block.alignment === 'right' ? 'justify-end' : 'justify-start'
      const btn = (text: string, url: string, style: string) => {
        const isExternal = (url || '').startsWith('http')
        return `<a href="${url || '#'}" class="${styleMap[style] || styleMap.primary}"${isExternal ? ' target="_blank" rel="noopener noreferrer"' : ''}>${text || ''}</a>`
      }
      // Optional second button shown beside the first
      const second = block.secondaryText && block.secondaryUrl ? btn(block.secondaryText, block.secondaryUrl, block.secondaryStyle || 'secondary') : ''
      return `<div class="my-6 flex flex-wrap items-center gap-3 ${align}">${btn(block.text, block.url, block.style)}${second}</div>`
    }

    // Handle table blocks
    if (block._type === 'tableBlock') {
      const headers = (block.headers || []).map((h: string) =>
        `<th class="px-4 py-3 text-left text-sm font-semibold text-mw-gray-900${block.bordered ? ' border border-mw-gray-200' : ''}">${h}</th>`
      ).join('')
      const rows = (block.rows || []).map((row: any, ri: number) => {
        const cells = (row.cells || []).map((cell: string) =>
          `<td class="px-4 py-3 text-sm text-mw-gray-700${block.bordered ? ' border border-mw-gray-200' : ''}">${cell}</td>`
        ).join('')
        return `<tr class="${block.striped && ri % 2 === 1 ? 'bg-mw-gray-50' : ''}">${cells}</tr>`
      }).join('')
      const caption = block.caption ? `<div class="text-sm text-mw-gray-600 mb-2 font-medium">${block.caption}</div>` : ''
      return `<div class="my-8 overflow-x-auto">${caption}<table class="w-full${block.bordered ? ' border border-mw-gray-200' : ''}"><thead><tr class="bg-mw-gray-100">${headers}</tr></thead><tbody>${rows}</tbody></table></div>`
    }

    // Handle testimonial blocks
    if (block._type === 'testimonialBlock') {
      const avatarUrl = block.avatar?.asset ? getSanityImageUrl(block.avatar, { width: 80 }) : ''
      const avatar = avatarUrl ? `<img src="${avatarUrl}" alt="${block.author || ''}" width="80" height="80" class="rounded-full flex-shrink-0" />` : ''
      const rating = block.rating ? `<div class="flex gap-1 mb-3">${[...Array(5)].map((_, i) => `<span class="text-lg ${i < block.rating ? 'text-yellow-400' : 'text-mw-gray-300'}">★</span>`).join('')}</div>` : ''
      const role = (block.role || block.company) ? `<div class="text-sm text-mw-gray-600">${block.role || ''}${block.role && block.company ? ' at ' : ''}${block.company || ''}</div>` : ''
      return `<div class="my-8 bg-mw-gray-50 rounded-xl p-6"><div class="flex flex-col md:flex-row gap-6">${avatar}<div class="flex-1">${rating}<blockquote class="text-lg text-mw-gray-700 italic mb-4">"${block.quote || ''}"</blockquote><div><div class="font-semibold text-mw-gray-900">${block.author || ''}</div>${role}</div></div></div></div>`
    }

    // Handle accordion blocks
    if (block._type === 'accordionBlock') {
      const title = block.title ? `<h3 class="text-xl font-bold text-mw-gray-900 mb-4">${block.title}</h3>` : ''
      const items = (block.items || []).map((item: any) =>
        `<details class="group bg-white border border-mw-gray-200 rounded-lg overflow-hidden"><summary class="flex justify-between items-center p-4 cursor-pointer hover:bg-mw-gray-50"><span class="font-medium text-mw-gray-900">${item.question || ''}</span></summary><div class="px-4 pb-4 text-mw-gray-700"><p>${item.answer || ''}</p></div></details>`
      ).join('')
      return `<div class="my-8">${title}<div class="space-y-3">${items}</div></div>`
    }

    return ''
  })

  // Wrap consecutive list items in a single <ul>/<ol>
  const parts: string[] = []
  let openList: string | null = null
  for (const piece of rawParts) {
    const listTag = typeof piece === 'object' ? piece.listTag : null
    if (openList && listTag !== openList) { parts.push(`</${openList}>`); openList = null }
    if (listTag && !openList) {
      parts.push(listTag === 'ol'
        ? '<ol class="list-decimal pl-6 space-y-2 my-6 text-mw-gray-700">'
        : '<ul class="list-disc pl-6 space-y-2 my-6 text-mw-gray-700">')
      openList = listTag
    }
    parts.push(typeof piece === 'object' ? piece.html : piece)
  }
  if (openList) parts.push(`</${openList}>`)
  const rawHtml = parts.join('\n')

  return sanitizeHtml(rawHtml)
}

// Event Types and Queries
export interface SanityEvent {
  _id: string
  title: string
  slug: { current: string }
  featuredImage?: any
  startDate: string
  endDate?: string
  displayTime?: string
  location: {
    venue?: string
    address?: string
    city?: string
    country?: string
  }
  excerpt?: string
  content?: any[]
  category?: string
  featured?: boolean
  speakers?: Array<{
    name: string
    role?: string
    company?: string
    image?: any
  }>
  seo?: SanitySEO
}

export async function getAllEvents(): Promise<SanityEvent[]> {
  const query = `
    *[_type == "event" && ${publishedFilter}] | order(startDate asc) {
      _id,
      title,
      slug,
      featuredImage,
      startDate,
      endDate,
      displayTime,
      location,
      excerpt,
      content,
      category,
      featured,
      speakers,
      seo
    }
  `
  return safeFetch(query)
}

export async function getUpcomingEvents(limit: number = 10): Promise<SanityEvent[]> {
  const now = new Date().toISOString()
  const query = `
    *[_type == "event" && ${publishedFilter} && startDate >= $now] | order(startDate asc)[0...$limit] {
      _id,
      title,
      slug,
      featuredImage,
      startDate,
      endDate,
      displayTime,
      location,
      excerpt,
      content,
      category,
      featured,
      speakers,
      seo
    }
  `
  return safeFetch(query, { now, limit: limit - 1 })
}

export async function getEventBySlug(slug: string): Promise<SanityEvent | null> {
  const query = `
    *[_type == "event" && slug.current == $slug && ${publishedFilter}][0] {
      _id,
      title,
      slug,
      featuredImage,
      startDate,
      endDate,
      displayTime,
      location,
      excerpt,
      content[]{
        ...,
        _type == "video" => {
          ...,
          "videoFileUrl": videoFile.asset->url,
          "videoFileMimeType": videoFile.asset->mimeType
        }
      },
      category,
      featured,
      speakers,
      seo
    }
  `
  return safeFetch(query, { slug })
}

export function transformEvent(event: SanityEvent) {
  const startDate = event.startDate ? new Date(event.startDate) : new Date()
  const endDate = event.endDate ? new Date(event.endDate) : startDate
  const isSameCalendarDay =
    startDate.getFullYear() === endDate.getFullYear() &&
    startDate.getMonth() === endDate.getMonth() &&
    startDate.getDate() === endDate.getDate()
  
  // Format date range
  let dateStr = startDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
  if (event.endDate && !isSameCalendarDay) {
    const endStr = endDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    // Same month
    if (startDate.getMonth() === endDate.getMonth()) {
      dateStr = `${startDate.toLocaleDateString('en-US', { month: 'long' })} ${startDate.getDate()}-${endDate.getDate()}, ${startDate.getFullYear()}`
    } else {
      dateStr = `${dateStr} - ${endStr}`
    }
  }

  // Time is entered manually in Sanity (event.displayTime) rather than computed from
  // startDate/endDate — toLocaleTimeString() with no fixed timeZone renders using whichever
  // timezone the running server/browser defaults to, which showed different times on local
  // vs the live site for the exact same stored value. Falls back to the old computed string
  // only for events published before this field existed.
  const timeStr = event.displayTime ||
    (startDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }) +
    (event.endDate ? ' - ' + endDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }) : ''))

  // Format location
  const locationStr = [event.location?.venue, event.location?.city].filter(Boolean).join(', ')

  return {
    title: event.title || '',
    slug: event.slug?.current || '',
    type: 'Event',
    date: dateStr,
    time: timeStr,
    location: locationStr || 'TBA',
    description: event.excerpt || '',
    content: portableTextToHtml(event.content) || '',
    featuredImage: getSanityImageUrl(event.featuredImage, { width: 1200 }) || '',
    speakers: event.speakers?.map(s => ({
      name: s.name,
      role: s.role || '',
      company: s.company || '',
      image: getSanityImageUrl(s.image, { width: 200 }) || '',
    })) || [],
    speakersList: event.speakers?.map(s => `${s.name}${s.role ? ', ' + s.role : ''}`) || [],
    category: event.category || '',
    featured: event.featured || false,
  }
}

// Press Release Types and Queries
export interface SanityPressRelease {
  _id: string
  title: string
  slug: { current: string }
  featuredImage?: any
  publishedAt: string
  excerpt?: string
  content?: any[]
  category?: string
  seo?: SanitySEO
  metaDescription?: string
}

export async function getAllPressReleases(): Promise<SanityPressRelease[]> {
  const query = `
    *[_type == "pressRelease" && ${safePublishedFilter}] | order(publishedAt desc) {
      _id,
      title,
      slug,
      featuredImage,
      publishedAt,
      excerpt,
      category,
      "metaDescription": seo.metaDescription
    }
  `
  return safeFetch(query)
}

export async function getPressReleases(limit?: number): Promise<SanityPressRelease[]> {
  const query = limit
    ? `*[_type == "pressRelease" && ${safePublishedFilter}] | order(publishedAt desc)[0...$limit] {
        _id, title, slug, featuredImage, publishedAt, excerpt, category
      }`
    : `*[_type == "pressRelease" && ${safePublishedFilter}] | order(publishedAt desc) {
        _id, title, slug, featuredImage, publishedAt, excerpt, category
      }`
  return safeFetch(query, { limit: limit ? limit - 1 : undefined })
}

export async function getPressReleaseBySlug(slug: string, preview: boolean = false): Promise<SanityPressRelease | null> {
  const query = `
    *[_type == "pressRelease" && slug.current == $slug][0] {
      _id,
      title,
      slug,
      featuredImage,
      publishedAt,
      excerpt,
      content[]{
        ...,
        _type == "video" => {
          ...,
          "videoFileUrl": videoFile.asset->url,
          "videoFileMimeType": videoFile.asset->mimeType
        }
      },
      category,
      seo {
        metaTitle,
        metaDescription,
        ogImage,
        keywords,
        enableKeywords,
        noIndex
      }
    }
  `
  // Preview mode needs the draft-aware `previewClient` (same pattern as getBlogPostBySlug).
  if (preview) {
    return previewClient.fetch(query, { slug })
  }
  return safeFetch(query, { slug })
}

export function transformPressRelease(pr: SanityPressRelease) {
  const imageUrl = getSanityImageUrl(pr.featuredImage, { width: 800 })
  return {
    date: pr.publishedAt ? formatDate(pr.publishedAt) : '',
    category: formatPressCategory(pr.category),
    title: pr.title || '',
    excerpt: pr.excerpt || '',
    slug: pr.slug?.current || '',
    thumbnail: imageUrl || '', // Empty string lets component show category icons
  }
}

// Get related press releases (excluding current one, same category preferred)
export async function getRelatedPressReleases(currentSlug: string, category?: string, limit: number = 3): Promise<SanityPressRelease[]> {
  const query = `
    *[_type == "pressRelease" && ${safePublishedFilter} && slug.current != $currentSlug] | order(publishedAt desc)[0...$limit] {
      _id,
      title,
      slug,
      featuredImage,
      publishedAt,
      excerpt,
      category
    }
  `
  return safeFetch(query, { currentSlug, limit: limit - 1 })
}

// Transform press release with full content for detail page
export function transformPressReleaseDetail(pr: SanityPressRelease) {
  return {
    date: pr.publishedAt ? formatDate(pr.publishedAt) : '',
    category: formatPressCategory(pr.category),
    title: pr.title || '',
    excerpt: pr.excerpt || '',
    slug: pr.slug?.current || '',
    thumbnail: getSanityImageUrl(pr.featuredImage, { width: 1200 }) || '/assets/images/press-placeholder.svg',
    content: pr.content ? portableTextToHtml(pr.content) : '',
  }
}

function formatPressCategory(category: string | undefined): string {
  const categories: Record<string, string> = {
    'product-news': 'Product News',
    'media-spotlight': 'Media Spotlight',
    'company-news': 'Company News',
    'partnership': 'Partnership',
    'award': 'Award',
    'industry-news': 'Industry News',
    'product-launch': 'Product Launch',
    'funding': 'Funding',
    'recognition': 'Recognition',
    'product-update': 'Product Update',
    'expansion': 'Expansion',
  }
  return categories[category || ''] || category || 'News'
}

// Team Member Types and Queries
export interface SanityTeamMember {
  _id: string
  name: string
  slug: { current: string }
  role: string
  department?: string
  image?: any
  bio?: string
  fullBio?: any[]
  linkedin?: string
  twitter?: string
  email?: string
  isLeadership?: boolean
  order?: number
  seo?: SanitySEO
}

export async function getAllTeamMembers(): Promise<SanityTeamMember[]> {
  const query = `
    *[_type == "teamMember"] | order(order asc, name asc) {
      _id,
      name,
      slug,
      role,
      department,
      image,
      bio,
      fullBio,
      linkedin,
      twitter,
      email,
      isLeadership,
      order
    }
  `
  return safeFetch(query)
}

export async function getLeadershipTeam(): Promise<SanityTeamMember[]> {
  const query = `
    *[_type == "teamMember" && isLeadership == true] | order(order asc, name asc) {
      _id,
      name,
      slug,
      role,
      department,
      image,
      bio,
      fullBio,
      linkedin,
      twitter,
      email,
      isLeadership,
      order
    }
  `
  return safeFetch(query)
}

export async function getTeamMemberBySlug(slug: string): Promise<SanityTeamMember | null> {
  const query = `
    *[_type == "teamMember" && slug.current == $slug][0] {
      _id,
      name,
      slug,
      role,
      department,
      image,
      bio,
      fullBio[]{
        ...,
        _type == "video" => {
          ...,
          "videoFileUrl": videoFile.asset->url,
          "videoFileMimeType": videoFile.asset->mimeType
        }
      },
      linkedin,
      twitter,
      email,
      isLeadership,
      order,
      seo {
        metaTitle,
        metaDescription,
        ogImage,
        keywords,
        enableKeywords,
        noIndex
      }
    }
  `
  return safeFetch(query, { slug })
}

export function transformTeamMember(member: SanityTeamMember) {
  return {
    name: member.name || '',
    slug: member.slug?.current || '',
    role: member.role || '',
    department: member.department || '',
    image: getSanityImageUrl(member.image, { width: 400 }) || '/assets/images/team-placeholder.svg',
    bio: member.bio || '',
    fullBio: member.fullBio ? portableTextToHtml(member.fullBio) : '',
    linkedin: member.linkedin,
    twitter: member.twitter,
    email: member.email,
  }
}

// Webinar Types and Queries
export interface WebinarSpeaker {
  _key?: string
  name: string
  role?: string
  company?: string
  bio?: string
  image?: any
  linkedin?: string
}

export interface SanityWebinar {
  _id: string
  title: string
  slug: { current: string }
  description?: string
  featuredImage?: any
  speakerImage?: any
  webinarType: 'upcoming' | 'past'
  date?: string
  time?: string
  duration?: string
  speaker?: string
  speakerRole?: string
  speakers?: WebinarSpeaker[]
  registrationLink?: string
  zohoFormLink?: string
  watchLink?: string
  content?: any
  htmlContent?: string
  seo?: {
    metaTitle?: string
    metaDescription?: string
    ogImage?: any
    keywords?: string[]
    enableKeywords?: boolean
    noIndex?: boolean
  }
}

// A webinar counts as "upcoming" only if it has a date and that date hasn't passed yet;
// undated webinars (pure on-demand content) are treated as "past".
const webinarTypeProjection = `"webinarType": select(defined(date) && dateTime(date) >= dateTime(now()) => "upcoming", "past")`
const isUpcomingWebinarFilter = `defined(date) && dateTime(date) >= dateTime(now())`
const isPastWebinarFilter = `!defined(date) || dateTime(date) < dateTime(now())`

export async function getAllWebinars(): Promise<SanityWebinar[]> {
  const query = `
    *[_type == "webinar" && ${safePublishedFilter}] | order(date desc) {
      _id,
      title,
      slug,
      description,
      featuredImage,
      speakerImage,
      ${webinarTypeProjection},
      date,
      time,
      duration,
      speaker,
      speakerRole,
      speakers[] {
        _key,
        name,
        role,
        company,
        bio,
        image,
        linkedin
      },
      registrationLink,
      zohoFormLink,
      watchLink
    }
  `
  return safeFetch(query)
}

export async function getUpcomingWebinars(): Promise<SanityWebinar[]> {
  const query = `
    *[_type == "webinar" && ${safePublishedFilter} && ${isUpcomingWebinarFilter}] | order(date asc) {
      _id,
      title,
      slug,
      description,
      featuredImage,
      speakerImage,
      ${webinarTypeProjection},
      date,
      time,
      duration,
      speaker,
      speakerRole,
      speakers[] {
        _key,
        name,
        role,
        company,
        bio,
        image,
        linkedin
      },
      registrationLink,
      zohoFormLink
    }
  `
  return safeFetch(query)
}

export async function getPastWebinars(): Promise<SanityWebinar[]> {
  const query = `
    *[_type == "webinar" && ${safePublishedFilter} && ${isPastWebinarFilter}] | order(date desc) {
      _id,
      title,
      slug,
      description,
      featuredImage,
      speakerImage,
      ${webinarTypeProjection},
      date,
      time,
      duration,
      speaker,
      speakerRole,
      speakers[] {
        _key,
        name,
        role,
        company,
        bio,
        image,
        linkedin
      },
      watchLink
    }
  `
  return safeFetch(query)
}

export function transformWebinar(webinar: SanityWebinar) {
  return {
    id: webinar._id,
    slug: webinar.slug?.current || '',
    title: webinar.title || '',
    description: webinar.description || '',
    date: webinar.date || '',
    time: webinar.time || '',
    duration: webinar.duration || '',
    speaker: webinar.speaker || '',
    speakerRole: webinar.speakerRole || '',
    speakerImage: getSanityImageUrl(webinar.speakerImage, { width: 200 }) || '',
    featuredImage: getSanityImageUrl(webinar.featuredImage, { width: 800 }) || '',
    webinarType: webinar.webinarType,
    registrationLink: webinar.registrationLink,
    zohoFormLink: webinar.zohoFormLink,
    watchLink: webinar.watchLink,
    speakers: webinar.speakers?.map(s => ({
      _key: s._key,
      name: s.name || '',
      role: s.role || '',
      company: s.company || '',
      bio: s.bio || '',
      image: getSanityImageUrl(s.image, { width: 200 }) || '',
      linkedin: s.linkedin || '',
    })) || [],
  }
}

export async function getWebinarBySlug(slug: string): Promise<SanityWebinar | null> {
  const query = `
    *[_type == "webinar" && ${safePublishedFilter} && slug.current == $slug][0] {
      _id,
      title,
      slug,
      description,
      featuredImage,
      speakerImage,
      ${webinarTypeProjection},
      date,
      time,
      duration,
      speaker,
      speakerRole,
      speakers[] {
        _key,
        name,
        role,
        company,
        bio,
        image,
        linkedin
      },
      registrationLink,
      zohoFormLink,
      watchLink,
      content[]{
        ...,
        _type == "video" => {
          ...,
          "videoFileUrl": videoFile.asset->url,
          "videoFileMimeType": videoFile.asset->mimeType
        }
      },
      htmlContent,
      seo
    }
  `
  return safeFetch(query, { slug })
}

export async function getRelatedWebinars(currentSlug: string, limit: number = 3): Promise<SanityWebinar[]> {
  const query = `
    *[_type == "webinar" && ${safePublishedFilter} && slug.current != $currentSlug] | order(date desc)[0...$limit] {
      _id,
      title,
      slug,
      description,
      featuredImage,
      speakerImage,
      ${webinarTypeProjection},
      date,
      time,
      duration,
      speaker,
      speakerRole,
      speakers[] {
        _key,
        name,
        role,
        company,
        bio,
        image,
        linkedin
      }
    }
  `
  return safeFetch(query, { currentSlug, limit })
}

// Job Position Types and Queries
export interface SanityJobPosition {
  _id: string
  title: string
  slug: { current: string }
  department?: string
  location?: string
  type?: string
  level?: string
  description?: string
  requirements?: string[]
  responsibilities?: string[]
  benefits?: string[]
  salaryRange?: string
  applyLink?: string
  applicationFormUrl?: string
  isActive?: boolean
  publishedAt?: string
  fullDescription?: any[]
  seo?: {
    metaTitle?: string
    metaDescription?: string
    keywords?: string[]
    ogImage?: any
    noIndex?: boolean
    enableKeywords?: boolean
  }
}

export async function getActiveJobPositions(): Promise<SanityJobPosition[]> {
  const query = `
    *[_type == "jobPosition" && isActive == true] | order(publishedAt desc) {
      _id,
      title,
      slug,
      department,
      location,
      type,
      level,
      description,
      requirements,
      responsibilities,
      benefits,
      salaryRange,
      applyLink,
      applicationFormUrl
    }
  `
  return safeFetch(query)
}

export async function getAllJobPositions(): Promise<SanityJobPosition[]> {
  const query = `
    *[_type == "jobPosition"] | order(publishedAt desc) {
      _id,
      title,
      slug,
      department,
      location,
      type,
      level,
      description,
      requirements,
      isActive
    }
  `
  return safeFetch(query)
}

export async function getJobPositionBySlug(slug: string): Promise<SanityJobPosition | null> {
  const query = `
    *[_type == "jobPosition" && slug.current == $slug][0] {
      _id,
      title,
      slug,
      department,
      location,
      type,
      level,
      description,
      requirements,
      responsibilities,
      benefits,
      salaryRange,
      applyLink,
      applicationFormUrl,
      isActive,
      publishedAt,
      fullDescription,
      seo {
        metaTitle,
        metaDescription,
        keywords,
        ogImage,
        noIndex,
        enableKeywords
      }
    }
  `
  return safeFetch(query, { slug })
}

export async function getJobPositionSlugs(): Promise<{ slug: string }[]> {
  const query = `
    *[_type == "jobPosition" && isActive == true] {
      "slug": slug.current
    }
  `
  return safeFetch(query)
}

export async function getRelatedJobs(currentSlug: string, department: string | undefined, limit: number = 3): Promise<SanityJobPosition[]> {
  const query = `
    *[_type == "jobPosition" && isActive == true && slug.current != $currentSlug && department == $department][0...$limit] {
      _id,
      title,
      slug,
      department,
      location,
      type,
      level,
      description
    }
  `
  const jobs: SanityJobPosition[] = await safeFetch(query, { currentSlug, department, limit }) || []
  
  // If not enough related jobs in same department, fetch from other departments
  if (jobs.length < limit) {
    const moreQuery = `
      *[_type == "jobPosition" && isActive == true && slug.current != $currentSlug && !(slug.current in $existingSlugs)][0...$remaining] {
        _id,
        title,
        slug,
        department,
        location,
        type,
        level,
        description
      }
    `
    const existingSlugs = jobs.map((j) => j.slug?.current)
    const moreJobs: SanityJobPosition[] = await safeFetch(moreQuery, { 
      currentSlug, 
      existingSlugs, 
      remaining: limit - jobs.length 
    }) || []
    return [...jobs, ...moreJobs]
  }
  
  return jobs
}

export function transformJobPosition(job: SanityJobPosition) {
  return {
    id: job._id,
    title: job.title || '',
    slug: job.slug?.current || '',
    department: formatDepartment(job.department),
    location: job.location || '',
    type: formatJobType(job.type),
    level: job.level || '',
    description: job.description || '',
    requirements: job.requirements || [],
    responsibilities: job.responsibilities || [],
    benefits: job.benefits || [],
    salaryRange: job.salaryRange || '',
    applyLink: job.applyLink || '',
    applicationFormUrl: job.applicationFormUrl || '',
    isActive: job.isActive ?? true,
  }
}

function formatDepartment(dept: string | undefined): string {
  const depts: Record<string, string> = {
    'engineering': 'Engineering',
    'product': 'Product',
    'design': 'Design',
    'marketing': 'Marketing',
    'sales': 'Sales',
    'operations': 'Operations',
    'finance': 'Finance',
    'hr': 'Human Resources',
    'data-analytics': 'Data & Analytics',
  }
  return depts[dept || ''] || dept || 'General'
}

function formatJobType(type: string | undefined): string {
  const types: Record<string, string> = {
    'full-time': 'Full-time',
    'part-time': 'Part-time',
    'contract': 'Contract',
    'internship': 'Internship',
  }
  return types[type || ''] || type || 'Full-time'
}

// Ebook Types and Queries
export interface ZohoFormFieldData {
  label: string
  zohoFieldName: string
  fieldType: 'text' | 'email' | 'phone' | 'number' | 'textarea' | 'select' | 'radio' | 'checkbox' | 'hidden'
  placeholder?: string
  required?: boolean
  halfWidth?: boolean
  options?: string[]
  defaultValue?: string
  validationPattern?: string
  validationMessage?: string
}

export interface ZohoFormData {
  _id: string
  name: string
  formUrl?: string
  formType?: string
  renderMode: 'iframe' | 'native'
  displayMode?: 'iframe' | 'modal' | 'newtab'
  height?: number
  width?: string
  isActive?: boolean
  assignedPages?: string[]
  // Native mode fields
  zohoFormPermalink?: string
  zohoFormLinkName?: string
  zohoPortalName?: string
  fields?: ZohoFormFieldData[]
  submitButtonText?: string
  successMessage?: string
  successRedirectUrl?: string
}

export interface SanityEbook {
  _id: string
  title: string
  slug: { current: string }
  description?: string
  category?: string
  image?: any
  year?: string
  featured?: boolean
  isNew?: boolean
  viewUrl?: string
  pdfFileUrl?: string
  body?: any[]
  seo?: SanitySEO
}

export async function getAllEbooks(): Promise<SanityEbook[]> {
  const query = `
    *[_type == "ebook" && ${safePublishedFilter}] | order(year desc) {
      _id,
      title,
      slug,
      description,
      category,
      image,
      year,
      featured,
      isNew,
      viewUrl,
      "pdfFileUrl": pdfFile.asset->url
    }
  `
  return safeFetch(query)
}

export async function getEbookBySlug(slug: string): Promise<SanityEbook | null> {
  const query = `
    *[_type == "ebook" && slug.current == $slug][0] {
      _id,
      title,
      slug,
      description,
      category,
      image,
      year,
      featured,
      isNew,
      viewUrl,
      "pdfFileUrl": pdfFile.asset->url,
      body[]{
        ...,
        _type == "video" => {
          ...,
          "videoFileUrl": videoFile.asset->url,
          "videoFileMimeType": videoFile.asset->mimeType
        }
      },
      seo
    }
  `
  return safeFetch(query, { slug })
}

export async function getFeaturedEbook(): Promise<SanityEbook | null> {
  const query = `
    *[_type == "ebook" && ${safePublishedFilter} && featured == true][0] {
      _id,
      title,
      slug,
      description,
      category,
      image,
      year,
      featured,
      isNew,
      viewUrl
    }
  `
  return safeFetch(query)
}

export async function getEbooksByCategory(category: string): Promise<SanityEbook[]> {
  const query = `
    *[_type == "ebook" && ${safePublishedFilter} && category == $category] | order(year desc) {
      _id,
      title,
      slug,
      description,
      category,
      image,
      year,
      featured,
      isNew,
      viewUrl,
      "pdfFileUrl": pdfFile.asset->url
    }
  `
  return safeFetch(query, { category })
}

export function transformEbook(ebook: SanityEbook) {
  // Use viewUrl if set, otherwise use pdfFileUrl if available
  const viewUrl = ebook.viewUrl || ebook.pdfFileUrl || '';
  
  return {
    id: ebook._id,
    title: ebook.title || '',
    slug: ebook.slug?.current || '',
    description: ebook.description || '',
    category: formatEbookCategory(ebook.category),
    image: getSanityImageUrl(ebook.image, { width: 600 }) || '/assets/images/ebook-placeholder.svg',
    year: ebook.year || '',
    featured: ebook.featured || false,
    isNew: ebook.isNew || false,
    viewUrl: viewUrl,
    body: ebook.body || [],
  }
}

function formatEbookCategory(category: string | undefined): string {
  const categories: Record<string, string> = {
    'guide': 'Guide',
    'whitepaper': 'Whitepaper',
    'playbook': 'Playbook',
    'market-report': 'Market Report',
    'case-study': 'Case Study',
  }
  return categories[category || ''] || category || 'Guide'
}

// Location Types and Queries
export interface SanityLocation {
  _id: string
  country: string
  slug: { current: string }
  city?: string
  heroTitle?: string
  heroImage?: any
  ctaButtonText?: string
  showAllLocationsButton?: boolean
  description?: string
  fullDescription?: string
  contactFormUrl?: string
  highVisibilityBillboards?: Array<{
    name: string
    location: string
    reach: string
    impressions: string
    description: string
    image?: any
  }>
  billboardsHeading?: string
  billboardsDailyReachLabel?: string
  billboardsMonthlyImpressionsLabel?: string
  stats?: Array<{ label: string; value: string }>
  mediaTypes?: Array<{
    name: string
    icon: string
    description: string
    link?: string
  }>
  mediaTypesHeading?: string
  faqs?: Array<{
    question: string
    answer: string
  }>
  faqsHeading?: string
  citiesHeading?: string
  citiesSubheading?: string
  order?: number
  isActive?: boolean
  seo?: SanitySEO
  sections?: any[]
  sectionsPosition?: string
  hideDefaultHero?: boolean
}

export async function getAllLocations(): Promise<SanityLocation[]> {
  const query = `
    *[_type == "location" && isActive == true] | order(order asc) {
      _id,
      country,
      slug,
      city,
      heroImage,
      description,
      order
    }
  `
  return safeFetch(query)
}

export async function getLocationBySlug(slug: string, preview: boolean = false): Promise<SanityLocation | null> {
  const query = `
    *[_type == "location" && slug.current == $slug][0] {
      _id,
      country,
      slug,
      city,
      heroTitle,
      heroImage,
      ctaButtonText,
      showAllLocationsButton,
      description,
      fullDescription,
      contactFormUrl,
      highVisibilityBillboards[] {
        name,
        location,
        reach,
        impressions,
        description,
        image
      },
      billboardsHeading,
      billboardsDailyReachLabel,
      billboardsMonthlyImpressionsLabel,
      stats,
      mediaTypes,
      mediaTypesHeading,
      faqs,
      faqsHeading,
      order,
      isActive,
      sections[] {
        ...,
        _type == "successStories" => {
          ...,
          stories[] {
            ...,
            "caseStudy": caseStudyRef-> {
              title,
              "image": featuredImage.asset->url,
              "slug": slug.current,
              "excerpt": seo.metaDescription
            },
            "ebook": ebookRef-> {
              title,
              "image": image.asset->url,
              "slug": slug.current,
              category,
              "excerpt": seo.metaDescription
            }
          }
        }
      },
      hideCityCards,
      citiesHeading,
      citiesSubheading,
      sectionsPosition,
      hideDefaultHero,
      seo {
        metaTitle,
        metaDescription,
        ogImage,
        keywords,
        enableKeywords,
        noIndex
      }
    }
  `
  // Preview mode needs the draft-aware `previewClient` (same pattern as getBlogPostBySlug).
  if (preview) {
    return previewClient.fetch(query, { slug })
  }
  return safeFetch(query, { slug })
}

export function transformLocationForList(location: SanityLocation) {
  return {
    country: location.country || '',
    city: location.city || '',
    slug: location.slug?.current || '',
    href: `/locations/${location.slug?.current || ''}`,
    description: location.description || '',
    image: getSanityImageUrl(location.heroImage, { width: 800 }) || '',
  }
}

export function transformLocationFull(location: SanityLocation) {
  return {
    name: location.country || '',
    slug: location.slug?.current || '',
    city: location.city || '',
    description: location.fullDescription || location.description || '',
    heroTitle: location.heroTitle || '',
    heroImage: getSanityImageUrl(location.heroImage, { width: 1200 }) || '',
    heroImageAlt: location.heroImage?.alt || '',
    ctaButtonText: location.ctaButtonText || '',
    showAllLocationsButton: location.showAllLocationsButton !== false,
    contactFormUrl: location.contactFormUrl || '',
    highVisibilityBillboards: (location.highVisibilityBillboards || []).map(billboard => ({
      name: billboard.name || '',
      location: billboard.location || '',
      reach: billboard.reach || '',
      impressions: billboard.impressions || '',
      description: billboard.description || '',
      image: getSanityImageUrl(billboard.image, { width: 800 }) || '',
    })),
    billboardsHeading: location.billboardsHeading || '',
    billboardsDailyReachLabel: location.billboardsDailyReachLabel || '',
    billboardsMonthlyImpressionsLabel: location.billboardsMonthlyImpressionsLabel || '',
    stats: location.stats || [],
    mediaTypes: location.mediaTypes || [],
    mediaTypesHeading: location.mediaTypesHeading || '',
    faqs: location.faqs || [],
    faqsHeading: location.faqsHeading || '',
    citiesHeading: location.citiesHeading || '',
    citiesSubheading: location.citiesSubheading || '',
    sections: location.sections || [],
    sectionsPosition: location.sectionsPosition || 'after-faqs',
    hideDefaultHero: location.hideDefaultHero || false,
  }
}

export interface SanityLocationCity {
  _id: string
  country: { country: string; slug: { current: string } }
  city: string
  slug: { current: string }
  heroTitle?: string
  heroSubtitle?: string
  heroImage?: any
  ctaButtonText?: string
  showAllLocationsButton?: boolean
  description?: string
  fullDescription?: string
  faqs?: Array<{ question: string; answer: string }>
  faqsHeading?: string
  billboards?: string
  mediaTypes?: Array<{ name: string; icon: string; description: string }>
  mediaTypesHeading?: string
  highVisibilityBillboards?: Array<{
    name: string
    location: string
    reach: string
    impressions: string
    description: string
    image?: any
  }>
  billboardsHeading?: string
  billboardsDailyReachLabel?: string
  billboardsMonthlyImpressionsLabel?: string
  contactFormUrl?: string
  order?: number
  isActive?: boolean
  seo?: SanitySEO
  sections?: any[]
  sectionsPosition?: string
}

const locationCityProjection = `
  _id,
  country->{ country, slug, relatedPagesHeading },
  city,
  slug,
  heroTitle,
  heroSubtitle,
  heroImage,
  ctaButtonText,
  showAllLocationsButton,
  description,
  fullDescription,
  faqs,
  faqsHeading,
  mediaTypes,
  mediaTypesHeading,
  highVisibilityBillboards[] {
    name,
    location,
    reach,
    impressions,
    description,
    image
  },
  billboardsHeading,
  billboardsDailyReachLabel,
  billboardsMonthlyImpressionsLabel,
  contactFormUrl,
  order,
  isActive,
  sections[] {
    ...,
    _type == "successStories" => {
      ...,
      stories[] {
        ...,
        "caseStudy": caseStudyRef-> {
          title,
          "image": featuredImage.asset->url,
          "slug": slug.current,
          "excerpt": seo.metaDescription
        },
        "ebook": ebookRef-> {
          title,
          "image": image.asset->url,
          "slug": slug.current,
          category,
          "excerpt": seo.metaDescription
        }
      }
    }
  },
  sectionsPosition,
  seo {
    metaTitle,
    metaDescription,
    ogImage,
    keywords,
    enableKeywords,
    noIndex
  }
`

export async function getCitiesByCountry(countrySlug: string, preview: boolean = false): Promise<SanityLocationCity[]> {
  const query = `
    *[_type == "locationCity" && isActive == true && country->slug.current == $countrySlug] | order(order asc) {
      _id,
      country->{ country, slug, relatedPagesHeading },
      city,
      slug,
      heroImage,
      description,
      billboards,
      order
    }
  `
  // Preview mode needs the draft-aware `previewClient` (same pattern as getBlogPostBySlug).
  if (preview) {
    return previewClient.fetch(query, { countrySlug })
  }
  return safeFetch(query, { countrySlug })
}

export async function getCityBySlug(countrySlug: string, citySlug: string, preview: boolean = false): Promise<SanityLocationCity | null> {
  const query = `
    *[_type == "locationCity" && slug.current == $citySlug && country->slug.current == $countrySlug][0] {
      ${locationCityProjection}
    }
  `
  // Preview mode needs the draft-aware `previewClient` (same pattern as getBlogPostBySlug).
  if (preview) {
    return previewClient.fetch(query, { countrySlug, citySlug })
  }
  return safeFetch(query, { countrySlug, citySlug })
}

export async function getAllCitySlugPairs(): Promise<Array<{ countrySlug: string; citySlug: string }>> {
  const query = `
    *[_type == "locationCity" && isActive == true && defined(country->slug.current) && defined(slug.current)] {
      "countrySlug": country->slug.current,
      "citySlug": slug.current
    }
  `
  return safeFetch(query)
}

/** Country pages by slug, as link cards (used for the "nearby markets" block). Keeps the order of `slugs`. */
export async function getLocationCardsBySlugs(slugs: string[], preview: boolean = false) {
  if (!slugs.length) return []
  const query = `
    *[_type == "location" && isActive == true && slug.current in $slugs] {
      country, slug, description, heroImage
    }
  `
  const docs: SanityLocation[] = (preview ? await previewClient.fetch(query, { slugs }) : await safeFetch(query, { slugs })) || []
  return slugs
    .map((s) => docs.find((d) => d.slug?.current === s))
    .filter((d): d is SanityLocation => Boolean(d))
    .map((d) => ({
      city: d.country || '',
      href: `/locations/${d.slug.current}`,
      description: d.description || '',
      billboards: '0',
      image: getSanityImageUrl(d.heroImage, { width: 800 }) || '',
      imageAlt: d.heroImage?.alt || '',
    }))
}

export function transformCityForList(city: SanityLocationCity) {
  return {
    country: city.country?.country || '',
    city: city.city || '',
    href: `/locations/${city.country?.slug?.current || ''}/${city.slug?.current || ''}`,
    description: city.description || '',
    billboards: city.billboards || '0',
    image: getSanityImageUrl(city.heroImage, { width: 800 }) || '',
    imageAlt: city.heroImage?.alt || '',
  }
}

export function transformCityFull(city: SanityLocationCity): LocationData {
  return {
    name: city.city || '',
    slug: city.slug?.current || '',
    city: city.country?.country || '',
    description: city.fullDescription || city.description || '',
    heroTitle: city.heroTitle || '',
    heroSubtitle: city.heroSubtitle || '',
    heroImage: getSanityImageUrl(city.heroImage, { width: 1200 }) || '',
    heroImageAlt: city.heroImage?.alt || '',
    ctaButtonText: city.ctaButtonText || '',
    showAllLocationsButton: city.showAllLocationsButton !== false,
    contactFormUrl: city.contactFormUrl || '',
    highVisibilityBillboards: (city.highVisibilityBillboards || []).map(billboard => ({
      name: billboard.name || '',
      location: billboard.location || '',
      reach: billboard.reach || '',
      impressions: billboard.impressions || '',
      description: billboard.description || '',
      image: getSanityImageUrl(billboard.image, { width: 800 }) || '',
    })),
    billboardsHeading: city.billboardsHeading || '',
    billboardsDailyReachLabel: city.billboardsDailyReachLabel || '',
    billboardsMonthlyImpressionsLabel: city.billboardsMonthlyImpressionsLabel || '',
    stats: [],
    mediaTypes: city.mediaTypes || [],
    mediaTypesHeading: city.mediaTypesHeading || '',
    faqs: city.faqs || [],
    faqsHeading: city.faqsHeading || '',
    sections: city.sections || [],
    sectionsPosition: city.sectionsPosition || 'after-faqs',
  }
}

// Product Types and Queries
export interface SanityProductFeature {
  icon?: string
  title: string
  description: string
  metric?: string
}

export interface SanityProductStat {
  value: string
  label: string
  growth?: number
}

export interface SanityProductIntegration {
  name: string
  logo?: any
  category?: string
}

export interface SanityProductTestimonial {
  quote: string
  author: string
  role: string
  company: string
  metric?: string
  avatar?: any
}

export interface SanityProduct {
  _id: string
  name: string
  slug: { current: string }
  tagline?: string
  description?: string
  icon?: string
  heroImage?: any
  category?: string
  heroBadge?: string
  heroTitle?: string
  heroSubtitle?: string
  heroGradient?: string
  heroStats?: Array<{ value: string; label: string }>
  painPointsTitle?: string
  painPointsSubtitle?: string
  painPoints?: Array<{ icon?: string; title: string; description: string; beforeState?: string; afterState?: string }>
  featuresTitle?: string
  featuresSubtitle?: string
  features?: SanityProductFeature[]
  benefits?: string[]
  stats?: SanityProductStat[]
  integrationsTitle?: string
  integrationsSubtitle?: string
  integrations?: SanityProductIntegration[]
  testimonials?: SanityProductTestimonial[]
  useCases?: Array<{ title: string; description: string; industry?: string }>
  howItWorksTitle?: string
  howItWorksSubtitle?: string
  howItWorksSteps?: Array<{ stepNumber?: number; title: string; description?: string; icon?: string; image?: any }>
  detailPageSections?: Array<{
    sectionKey: string
    sectionTitle?: string
    sectionSubtitle?: string
    items?: Array<{
      title: string
      description?: string
      detail?: string
      metric?: string
      metricLabel?: string
      iconName?: string
    }>
  }>
  // Detail page section-specific fields
  measurementSuiteTitle?: string
  measurementSuiteSubtitle?: string
  dashboardTitle?: string
  dashboardSubtitle?: string
  sampleLocations?: Array<{
    name: string
    type: string
    impressions: string
    reach: string
    frequency: number
    cost: string
    cpm: string
    traffic: string
    demographics: string
    peakHours: string
  }>
  formatTypesTitle?: string
  formatTypesSubtitle?: string
  formatTypes?: Array<{
    category: string
    icon?: string
    formats: string[]
    activeLocations: number
    dailyImpressions: string
    avgCPM: string
    performance: string
  }>
  audienceInsightsTitle?: string
  audienceInsightsSubtitle?: string
  audienceMetrics?: Array<{
    title: string
    value: string
    icon?: string
  }>
  demographics?: Array<{
    label: string
    percentage: number
  }>
  audienceInterests?: string[]
  attributionTitle?: string
  attributionSubtitle?: string
  attributionCards?: Array<{
    title: string
    metrics: Array<{ label: string; value: string }>
  }>
  relatedCaseStudies?: SanityCaseStudy[]
  finalCtaTitle?: string
  finalCtaSubtitle?: string
  ctaText?: string
  ctaLink?: string
  secondaryCta?: { text?: string; link?: string; isVideo?: boolean }
  demoVideo?: string
  order?: number
  isActive?: boolean
}

export async function getAllProducts(): Promise<SanityProduct[]> {
  const query = `
    *[_type == "product" && isActive == true] | order(order asc) {
      _id,
      name,
      slug,
      tagline,
      description,
      icon,
      heroImage,
      category,
      order
    }
  `
  return safeFetch(query)
}

export async function getProductBySlug(slug: string): Promise<SanityProduct | null> {
  const query = `
    *[_type == "product" && slug.current == $slug][0] {
      _id,
      name,
      slug,
      tagline,
      description,
      icon,
      heroImage,
      category,
      heroBadge,
      heroTitle,
      heroSubtitle,
      heroGradient,
      heroStats[] { value, label },
      painPointsTitle,
      painPointsSubtitle,
      painPoints[] { icon, title, description, beforeState, afterState },
      featuresTitle,
      featuresSubtitle,
      features,
      benefits,
      stats,
      integrationsTitle,
      integrationsSubtitle,
      integrations[] { name, logo, category },
      testimonials,
      useCases,
      howItWorksTitle,
      howItWorksSubtitle,
      howItWorksSteps[] { stepNumber, title, description, icon, image },
      detailPageSections[] {
        sectionKey,
        sectionTitle,
        sectionSubtitle,
        items[] { title, description, detail, metric, metricLabel, iconName }
      },
      measurementSuiteTitle,
      measurementSuiteSubtitle,
      dashboardTitle,
      dashboardSubtitle,
      sampleLocations[] { name, type, impressions, reach, frequency, cost, cpm, traffic, demographics, peakHours },
      formatTypesTitle,
      formatTypesSubtitle,
      formatTypes[] { category, icon, formats, activeLocations, dailyImpressions, avgCPM, performance },
      audienceInsightsTitle,
      audienceInsightsSubtitle,
      audienceMetrics[] { title, value, icon },
      demographics[] { label, percentage },
      audienceInterests,
      attributionTitle,
      attributionSubtitle,
      attributionCards[] { title, metrics[] { label, value } },
      "relatedCaseStudies": relatedCaseStudies[]->{
        _id,
        title,
        slug,
        client,
        clientLogo,
        featuredImage,
        industry,
        location,
        excerpt,
        publishedAt
      },
      finalCtaTitle,
      finalCtaSubtitle,
      ctaText,
      ctaLink,
      secondaryCta,
      demoVideo,
      order,
      isActive
    }
  `
  return safeFetch(query, { slug })
}

export function transformProduct(product: SanityProduct) {
  return {
    name: product.name || '',
    slug: product.slug?.current || '',
    tagline: product.tagline || '',
    description: product.description || '',
    icon: product.icon || '',
    heroImage: getSanityImageUrl(product.heroImage, { width: 1200 }) || '',
    category: product.category || '',
    features: product.features || [],
    benefits: product.benefits || [],
    stats: product.stats || [],
    integrations: (product.integrations || []).map((i) => ({
      name: i.name,
      logo: getSanityImageUrl(i.logo, { width: 200 }) || '',
      category: i.category || '',
    })),
    testimonials: product.testimonials || [],
    useCases: product.useCases || [],
    ctaText: product.ctaText || 'Get Started',
    ctaLink: product.ctaLink || '/contact',
    demoVideo: product.demoVideo || '',
  }
}

// Company Page Types and Queries
export interface SanityCompanyPageValue {
  icon?: string
  title: string
  description: string
}

export interface SanityCompanyPageAssociation {
  name: string
  logo?: any
  url?: string
}

export interface SanityCompanyPageAward {
  name: string
  year?: string
  description?: string
  logo?: any
}

export interface SanityCompanyPage {
  _id: string
  pageType: string
  title: string
  subtitle?: string
  heroDescription?: string
  heroImage?: any
  mission?: string
  vision?: string
  values?: SanityCompanyPageValue[]
  capabilities?: SanityCompanyPageValue[]
  stats?: Array<{ value: string; label: string }>
  associations?: SanityCompanyPageAssociation[]
  awards?: SanityCompanyPageAward[]
  content?: any
  seoTitle?: string
  seoDescription?: string
}

export async function getCompanyPage(pageType: string): Promise<SanityCompanyPage | null> {
  const query = `
    *[_type == "companyPage" && pageType == $pageType][0] {
      _id,
      pageType,
      title,
      subtitle,
      heroDescription,
      heroImage,
      mission,
      vision,
      values,
      capabilities,
      stats,
      associations,
      awards,
      content,
      seoTitle,
      seoDescription
    }
  `
  return safeFetch(query, { pageType })
}

export function transformCompanyPage(page: SanityCompanyPage) {
  return {
    pageType: page.pageType,
    title: page.title || '',
    subtitle: page.subtitle || '',
    heroDescription: page.heroDescription || '',
    heroImage: getSanityImageUrl(page.heroImage, { width: 1200 }) || '',
    mission: page.mission || '',
    vision: page.vision || '',
    values: page.values || [],
    capabilities: page.capabilities || [],
    stats: page.stats || [],
    associations: (page.associations || []).map((a) => ({
      name: a.name,
      logo: getSanityImageUrl(a.logo, { width: 200 }) || undefined,
      url: a.url || '',
    })),
    awards: (page.awards || []).map((a) => ({
      name: a.name,
      year: a.year || '',
      description: a.description || '',
      logo: getSanityImageUrl(a.logo, { width: 200 }) || '',
    })),
  }
}

// Timeline Event Types and Queries
export interface SanityTimelineEvent {
  _id: string
  year: string
  quarter?: string
  title: string
  description?: string
  achievement?: string
  icon?: string
  color?: string
  phase?: string
  metrics?: Array<{ label: string; value: string }>
  order: number
  isHighlight?: boolean
}

export async function getTimelineEvents(): Promise<SanityTimelineEvent[]> {
  const query = `
    *[_type == "timelineEvent"] | order(order asc) {
      _id,
      year,
      quarter,
      title,
      description,
      achievement,
      icon,
      color,
      phase,
      metrics,
      order,
      isHighlight
    }
  `
  return safeFetch(query)
}

export async function getTimelineEventsByPhase(phase: string): Promise<SanityTimelineEvent[]> {
  const query = `
    *[_type == "timelineEvent" && phase == $phase] | order(order asc) {
      _id,
      year,
      quarter,
      title,
      description,
      achievement,
      icon,
      color,
      phase,
      metrics,
      order,
      isHighlight
    }
  `
  return safeFetch(query, { phase })
}

export function transformTimelineEvent(event: SanityTimelineEvent) {
  return {
    year: event.year,
    quarter: event.quarter || '',
    title: event.title,
    description: event.description || '',
    achievement: event.achievement || '',
    icon: event.icon || '',
    color: event.color || 'blue',
    phase: event.phase || '',
    metrics: event.metrics || [],
    isHighlight: event.isHighlight || false,
  }
}

// Office Types and Queries
export interface SanityOffice {
  _id: string
  city: string
  country: string
  type?: string
  address?: string
  phone?: string
  email?: string
  flag?: string
  coordinates?: { lat: number; lng: number }
  image?: any
  timezone?: string
  workingHours?: string
  isHeadquarters?: boolean
  order?: number
  isActive?: boolean
}

export async function getAllOffices(): Promise<SanityOffice[]> {
  const query = `
    *[_type == "office" && isActive == true] | order(order asc) {
      _id,
      city,
      country,
      type,
      address,
      phone,
      email,
      flag,
      coordinates,
      image,
      timezone,
      workingHours,
      isHeadquarters,
      order
    }
  `
  return safeFetch(query)
}

export async function getHeadquarters(): Promise<SanityOffice | null> {
  const query = `
    *[_type == "office" && isHeadquarters == true][0] {
      _id,
      city,
      country,
      type,
      address,
      phone,
      email,
      flag,
      coordinates,
      image,
      timezone,
      workingHours,
      isHeadquarters
    }
  `
  return safeFetch(query)
}

export function transformOffice(office: SanityOffice) {
  return {
    city: office.city,
    country: office.country,
    type: office.type || 'regional',
    address: office.address || '',
    phone: office.phone || '',
    email: office.email || '',
    flag: office.flag || '',
    coordinates: office.coordinates || null,
    image: getSanityImageUrl(office.image, { width: 600 }) || '',
    timezone: office.timezone || '',
    workingHours: office.workingHours || '',
    isHeadquarters: office.isHeadquarters || false,
  }
}

// ============================================
// AUDIENCE PAGE TYPES AND QUERIES
// ============================================

export interface SanityAudiencePage {
  _id: string
  pageType: 'agencies' | 'brands' | 'media-owners'
  title: string
  titleHighlight?: string
  subtitle?: string
  primaryCTA?: { text: string; href: string }
  secondaryCTA?: { text: string; href: string }
  heroImage?: any
  platformSectionTitle?: string
  platformSectionSubtitle?: string
  platformFeatures?: Array<{
    _key: string
    id: string
    tabLabel?: string
    name: string
    title: string
    description: string
    image?: any
    icon?: string
    features?: string[]
    linkHref?: string
    linkText?: string
  }>
  trustBarTitle?: string
  customerLogos?: Array<{
    _key: string
    name: string
    logo?: any
  }>
  journeyTitle?: string
  journeySubtitle?: string
  journeySteps?: Array<{
    _key: string
    stepLabel: string
    stepName: string
    description: string
    items: string[]
  }>
  caseStudySectionTitle?: string
  caseStudySectionSubtitle?: string
  caseStudies?: Array<{
    _key: string
    client: string
    category: string
    title: string
    description: string
    image?: any
    duration: string
    budget: string
    metrics: Array<{ label: string; value: string }>
  }>
  featureGridTitle?: string
  featureGridSubtitle?: string
  featureGrid?: Array<{
    _key: string
    title: string
    description: string
    iconName?: string
  }>
  benefits?: Array<{
    _key: string
    title: string
    description: string
    icon?: string
    image?: any
  }>
  stats?: Array<{
    _key: string
    value: string
    label: string
  }>
  services?: Array<{
    _key: string
    title: string
    description: string
    icon?: string
    image?: any
    offerings: string[]
  }>
  faqs?: Array<{
    _key: string
    question: string
    answer: string
  }>
  seoTitle?: string
  seoDescription?: string
}

export async function getAudiencePage(pageType: string): Promise<SanityAudiencePage | null> {
  const query = `
    *[_type == "audiencePage" && pageType == $pageType][0] {
      _id,
      pageType,
      title,
      titleHighlight,
      subtitle,
      primaryCTA,
      secondaryCTA,
      heroImage,
      platformSectionTitle,
      platformSectionSubtitle,
      platformFeatures,
      trustBarTitle,
      customerLogos[] {
        _key,
        name,
        logo
      },
      journeyTitle,
      journeySubtitle,
      journeySteps,
      caseStudySectionTitle,
      caseStudySectionSubtitle,
      caseStudies[] {
        _key,
        client,
        category,
        title,
        description,
        image,
        duration,
        budget,
        metrics
      },
      featureGridTitle,
      featureGridSubtitle,
      featureGrid,
      benefits,
      stats,
      services,
      faqs,
      seoTitle,
      seoDescription
    }
  `
  return safeFetch(query, { pageType })
}

export function transformAudiencePage(page: SanityAudiencePage) {
  return {
    pageType: page.pageType,
    title: page.title || '',
    titleHighlight: page.titleHighlight || '',
    subtitle: page.subtitle || '',
    primaryCTA: page.primaryCTA || { text: 'Contact Us', href: '/contact' },
    secondaryCTA: page.secondaryCTA || { text: 'Learn More', href: '#' },
    heroImage: getSanityImageUrl(page.heroImage, { width: 1200 }) || '',
    platformSectionTitle: page.platformSectionTitle || '',
    platformSectionSubtitle: page.platformSectionSubtitle || '',
    platformFeatures: (page.platformFeatures || []).map(f => ({
      ...f,
      image: f.image ? getSanityImageUrl(f.image, { width: 800 }) : '',
    })),
    trustBarTitle: page.trustBarTitle || '',
    customerLogos: (page.customerLogos || []).map(l => ({
      name: l.name,
      logo: l.logo ? getSanityImageUrl(l.logo, { width: 240 }) : '',
    })),
    journeyTitle: page.journeyTitle || '',
    journeySubtitle: page.journeySubtitle || '',
    journeySteps: page.journeySteps || [],
    caseStudySectionTitle: page.caseStudySectionTitle || '',
    caseStudySectionSubtitle: page.caseStudySectionSubtitle || '',
    caseStudies: (page.caseStudies || []).map(cs => ({
      ...cs,
      image: cs.image ? getSanityImageUrl(cs.image, { width: 800 }) : '',
    })),
    featureGridTitle: page.featureGridTitle || '',
    featureGridSubtitle: page.featureGridSubtitle || '',
    featureGrid: page.featureGrid || [],
    benefits: (page.benefits || []).map(b => ({
      ...b,
      image: b.image ? getSanityImageUrl(b.image, { width: 600 }) : '',
    })),
    stats: page.stats || [],
    services: (page.services || []).map(s => ({
      ...s,
      image: s.image ? getSanityImageUrl(s.image, { width: 800 }) : '',
    })),
    faqs: page.faqs || [],
    seoTitle: page.seoTitle || '',
    seoDescription: page.seoDescription || '',
  }
}

// ============================================
// INDUSTRY PAGE TYPES AND QUERIES
// ============================================

export interface SanityIndustryPage {
  _id: string
  industry: string
  slug: { current: string }
  badgeText?: string
  title: string
  titleHighlight?: string
  subtitle?: string
  heroImage?: any
  heroStats?: Array<{
    _key: string
    value: string
    label: string
  }>
  benefits?: Array<{
    _key: string
    title: string
    description: string
  }>
  benefitsSectionTitle?: string
  benefitsSectionSubtitle?: string
  services?: Array<{
    _key: string
    title: string
    description: string
    offerings: string[]
  }>
  servicesSectionTitle?: string
  servicesSectionSubtitle?: string
  trustFactors?: Array<{
    _key: string
    metric: string
    description: string
  }>
  caseStudies?: Array<{
    _key: string
    brand: string
    metric: string
    description: string
  }>
  seoTitle?: string
  seoDescription?: string
  order?: number
  isActive?: boolean
}

export async function getIndustryPage(industry: string): Promise<SanityIndustryPage | null> {
  const query = `
    *[_type == "industryPage" && industry == $industry][0] {
      _id,
      industry,
      slug,
      badgeText,
      title,
      titleHighlight,
      subtitle,
      heroImage,
      heroStats,
      benefits,
      benefitsSectionTitle,
      benefitsSectionSubtitle,
      services,
      servicesSectionTitle,
      servicesSectionSubtitle,
      trustFactors,
      caseStudies,
      seoTitle,
      seoDescription
    }
  `
  return safeFetch(query, { industry })
}

export async function getAllIndustryPages(): Promise<SanityIndustryPage[]> {
  const query = `
    *[_type == "industryPage" && isActive == true] | order(order asc) {
      _id,
      industry,
      slug,
      title,
      titleHighlight,
      subtitle,
      heroImage
    }
  `
  return safeFetch(query)
}

export function transformIndustryPage(page: SanityIndustryPage) {
  return {
    industry: page.industry,
    slug: page.slug?.current || '',
    badgeText: page.badgeText || '',
    title: page.title || '',
    titleHighlight: page.titleHighlight || '',
    subtitle: page.subtitle || '',
    heroImage: getSanityImageUrl(page.heroImage, { width: 1200 }) || '',
    heroStats: page.heroStats || [],
    benefits: page.benefits || [],
    benefitsSectionTitle: page.benefitsSectionTitle || '',
    benefitsSectionSubtitle: page.benefitsSectionSubtitle || '',
    services: page.services || [],
    servicesSectionTitle: page.servicesSectionTitle || '',
    servicesSectionSubtitle: page.servicesSectionSubtitle || '',
    trustFactors: page.trustFactors || [],
    caseStudies: page.caseStudies || [],
    seoTitle: page.seoTitle || '',
    seoDescription: page.seoDescription || '',
  }
}

// ============================================
// INTEGRATION TYPES AND QUERIES
// ============================================

export interface SanityIntegration {
  _id: string
  name: string
  slug: { current: string }
  category: string
  description: string
  logo?: any
  logoUrl?: string
  products?: string[]
  features?: string[]
  apiDocs?: string
  apiDocsUrl?: string
  status?: string
  website?: string
  order?: number
  isFeatured?: boolean
  isActive?: boolean
}

export async function getAllIntegrations(): Promise<SanityIntegration[]> {
  const query = `
    *[_type == "integration"] | order(order asc, name asc) {
      _id,
      name,
      slug,
      category,
      description,
      logo,
      logoUrl,
      products,
      features,
      apiDocs,
      apiDocsUrl,
      status,
      website,
      order,
      isFeatured
    }
  `
  return safeFetch(query)
}

// Partner Integrations Logo
export interface SanityPartnerIntegrationLogo {
  _id: string
  name: string
  logo: any
  category: string
  order?: number
  isActive?: boolean
}

export async function getPartnerIntegrationLogos(): Promise<SanityPartnerIntegrationLogo[]> {
  const query = `
    *[_type == "partnerIntegrationLogo" && isActive != false] | order(order asc, name asc) {
      _id,
      name,
      logo,
      category,
      order
    }
  `
  return safeFetch(query)
}

export async function getIntegrationsByCategory(category: string): Promise<SanityIntegration[]> {
  const query = `
    *[_type == "integration" && category == $category] | order(order asc) {
      _id,
      name,
      slug,
      category,
      description,
      logo,
      logoUrl,
      products,
      features,
      apiDocs,
      apiDocsUrl,
      status
    }
  `
  return safeFetch(query, { category })
}

export async function getFeaturedIntegrations(): Promise<SanityIntegration[]> {
  const query = `
    *[_type == "integration" && isFeatured == true] | order(order asc) {
      _id,
      name,
      slug,
      category,
      description,
      logo,
      logoUrl,
      products,
      features,
      status
    }
  `
  return safeFetch(query)
}

export function transformIntegration(integration: SanityIntegration) {
  return {
    id: integration.slug?.current || integration._id,
    name: integration.name,
    category: integration.category,
    description: integration.description || '',
    logo: getSanityImageUrl(integration.logo, { width: 200 }) || integration.logoUrl || '',
    products: integration.products || [],
    features: integration.features || [],
    apiDocs: integration.apiDocs || integration.apiDocsUrl || '/api-reference',
    status: integration.status || 'live',
    website: integration.website || '',
    isFeatured: integration.isFeatured || false,
  }
}

// ============================================
// OOH FORMAT TYPES AND QUERIES
// ============================================

export interface SanityOohFormat {
  _id: string
  name: string
  slug: { current: string }
  category: string
  icon?: string
  longDescription?: string
  specs?: string[]
  benefits?: string[]
  image?: any
  learnMoreEnabled?: boolean
  learnMoreUrl?: string
}

export async function getAllOohFormats(): Promise<SanityOohFormat[]> {
  const query = `
    *[_type == "oohFormat"] | order(name asc) {
      _id,
      name,
      slug,
      category,
      icon,
      longDescription,
      specs,
      benefits,
      image,
      learnMoreEnabled,
      learnMoreUrl
    }
  `
  return safeFetch(query)
}

export async function getOohFormatsByCategory(category: string): Promise<SanityOohFormat[]> {
  const query = `
    *[_type == "oohFormat" && category == $category] | order(name asc) {
      _id,
      name,
      slug,
      category,
      icon,
      specs,
      benefits,
      image
    }
  `
  return safeFetch(query, { category })
}

export async function getOohFormatBySlug(slug: string): Promise<SanityOohFormat | null> {
  const query = `
    *[_type == "oohFormat" && slug.current == $slug][0] {
      _id,
      name,
      slug,
      category,
      icon,
      longDescription,
      specs,
      benefits,
      image,
      learnMoreEnabled,
      learnMoreUrl
    }
  `
  return safeFetch(query, { slug })
}

export function transformOohFormat(format: SanityOohFormat) {
  return {
    name: format.name,
    slug: format.slug?.current || '',
    category: format.category,
    icon: format.icon || 'billboard',
    longDescription: format.longDescription || '',
    specs: format.specs || [],
    benefits: format.benefits || [],
    image: getSanityImageUrl(format.image, { width: 800 }) || '',
    learnMoreEnabled: format.learnMoreEnabled !== false,
    learnMoreUrl: format.learnMoreUrl || '',
  }
}

// ============================================
// PAGE FAQ TYPES AND QUERIES
// ============================================

export interface PageFaq {
  question: string
  answer: string
}

export async function getPageFaqs(pageId: string): Promise<PageFaq[]> {
  const query = `
    *[_type == "pageFaq" && pageId == $pageId && isPublished != false] | order(order asc) {
      question,
      answer
    }
  `
  return safeFetch(query, { pageId })
}

// Analytics Configuration Interface
export interface AnalyticsConfig {
  googleSiteVerification?: string
  googleAnalytics?: {
    enabled: boolean
    measurementId?: string
  }
  googleTagManager?: {
    enabled: boolean
    containerId?: string
  }
  metaPixel?: {
    enabled: boolean
    pixelId?: string
  }
  linkedinInsight?: {
    enabled: boolean
    partnerId?: string
  }
  twitterPixel?: {
    enabled: boolean
    pixelId?: string
  }
  tiktokPixel?: {
    enabled: boolean
    pixelId?: string
  }
  zohoLeadTracking?: {
    enabled: boolean
    cookieExpiryDays?: number
    script?: string
  }
}

// Fetch Analytics Configuration
export async function getAnalyticsConfig(): Promise<AnalyticsConfig | null> {
  try {
    const query = `
      *[_type == "analyticsConfig"][0] {
        googleSiteVerification,
        googleAnalytics,
        googleTagManager,
        metaPixel,
        linkedinInsight,
        twitterPixel,
        tiktokPixel,
        zohoLeadTracking
      }
    `
    return await cachedSanityFetch(query)
  } catch (error) {
    console.error('Failed to fetch analytics config:', error)
    return null
  }
}

// Page SEO Interface
export interface PageSeoConfig {
  pageId: string
  pageName?: string
  seo?: SanitySEO
}

// Fetch SEO configuration for a specific page
export async function getPageSeo(pageId: string): Promise<PageSeoConfig | null> {
  try {
    const query = `
      *[_type == "pageSeo" && pageId == $pageId][0] {
        pageId,
        pageName,
        seo {
          metaTitle,
          metaDescription,
          ogImage,
          keywords,
          enableKeywords,
          noIndex
        }
      }
    `
    return await client.fetch(query, { pageId })
  } catch (error) {
    console.error('Failed to fetch page SEO:', error)
    return null
  }
}

// ============================================
// ENHANCED PRODUCT PAGE TYPES AND QUERIES
// ============================================

export interface SanityProductPainPoint {
  _key?: string
  icon?: string
  title: string
  description: string
  beforeState?: string
  afterState?: string
}

export interface SanityProductHowItWorksStep {
  _key?: string
  stepNumber?: number
  title: string
  description: string
  icon?: string
  image?: any
}

export interface SanityProductExternalResource {
  _key?: string
  title: string
  description?: string
  url: string
  type?: 'documentation' | 'api' | 'guide' | 'video' | 'other'
}

export interface SanityEnhancedProduct extends SanityProduct {
  // Hero Section
  heroBadge?: string
  heroTitle?: string
  heroSubtitle?: string
  heroGradient?: string
  heroVideo?: string
  secondaryCta?: {
    text: string
    link?: string
    isVideo?: boolean
  }
  heroStats?: Array<{ _key?: string; value: string; label: string }>
  
  // Pain Points Section
  painPointsTitle?: string
  painPointsSubtitle?: string
  painPoints?: SanityProductPainPoint[]
  
  // Features Section (enhanced)
  featuresTitle?: string
  featuresSubtitle?: string
  featuresLayout?: '2-col' | '3-col' | 'alternating'
  
  // How It Works Section
  howItWorksTitle?: string
  howItWorksSubtitle?: string
  howItWorksSteps?: SanityProductHowItWorksStep[]
  
  // Integrations Section (enhanced)
  integrationsTitle?: string
  integrationsSubtitle?: string
  
  // Testimonials Section (enhanced)
  testimonialsTitle?: string
  
  // Resources Section
  resourcesTitle?: string
  relatedCaseStudies?: SanityCaseStudy[]
  relatedBlogPosts?: SanityBlogPost[]
  externalResources?: SanityProductExternalResource[]
  
  // Final CTA
  finalCtaTitle?: string
  finalCtaSubtitle?: string
  
  // SEO
  seo?: SanitySEO
}

export async function getEnhancedProductBySlug(slug: string): Promise<SanityEnhancedProduct | null> {
  const query = `
    *[_type == "product" && slug.current == $slug][0] {
      _id,
      name,
      slug,
      tagline,
      description,
      icon,
      heroImage,
      category,
      
      // Hero Section
      heroBadge,
      heroTitle,
      heroSubtitle,
      heroGradient,
      heroVideo,
      secondaryCta,
      heroStats,
      
      // Pain Points Section
      painPointsTitle,
      painPointsSubtitle,
      painPoints[] {
        _key,
        icon,
        title,
        description,
        beforeState,
        afterState
      },
      
      // Features Section
      featuresTitle,
      featuresSubtitle,
      featuresLayout,
      features[] {
        _key,
        icon,
        title,
        description,
        metric
      },
      
      // How It Works Section
      howItWorksTitle,
      howItWorksSubtitle,
      howItWorksSteps[] {
        _key,
        stepNumber,
        title,
        description,
        icon,
        image
      },
      
      // Integrations Section
      integrationsTitle,
      integrationsSubtitle,
      integrations[] {
        _key,
        name,
        logo,
        category
      },
      
      // Testimonials Section
      testimonialsTitle,
      testimonials[] {
        _key,
        quote,
        author,
        role,
        company,
        avatar,
        metric
      },
      
      // Resources Section
      resourcesTitle,
      "relatedCaseStudies": relatedCaseStudies[]->{
        _id,
        title,
        slug,
        client,
        featuredImage,
        excerpt
      },
      "relatedBlogPosts": relatedBlogPosts[]->{
        _id,
        title,
        slug,
        featuredImage,
        "excerpt": seo.metaDescription,
        publishedAt
      },
      externalResources[] {
        _key,
        title,
        description,
        url,
        type
      },
      
      // Final CTA
      finalCtaTitle,
      finalCtaSubtitle,
      
      // Basic fields
      benefits,
      stats,
      useCases,
      ctaText,
      ctaLink,
      demoVideo,
      order,
      isActive,
      
      // SEO
      seo {
        metaTitle,
        metaDescription,
        ogImage,
        keywords,
        enableKeywords,
        noIndex
      }
    }
  `
  return safeFetch(query, { slug })
}

// Transform enhanced product for use with section components
export function transformEnhancedProduct(product: SanityEnhancedProduct) {
  return {
    // Basic Info
    name: product.name || '',
    slug: product.slug?.current || '',
    tagline: product.tagline || '',
    description: product.description || '',
    icon: product.icon || '',
    category: product.category || '',
    
    // Hero Section
    hero: {
      badge: product.heroBadge || '',
      title: product.heroTitle || product.name || '',
      subtitle: product.heroSubtitle || '',
      description: product.tagline || product.description || '',
      gradient: product.heroGradient || 'blue-indigo',
      heroImage: getSanityImageUrl(product.heroImage, { width: 1200 }) || '',
      heroVideo: product.heroVideo || product.demoVideo || '',
      ctaText: product.ctaText || 'Get Started',
      ctaLink: product.ctaLink || '/contact',
      secondaryCta: product.secondaryCta || undefined,
      stats: product.heroStats || product.stats?.map(s => ({ value: s.value, label: s.label })) || [],
    },
    
    // Pain Points Section
    painPoints: {
      title: product.painPointsTitle || 'Common Challenges',
      subtitle: product.painPointsSubtitle || '',
      items: product.painPoints || [],
    },
    
    // Features Section
    features: {
      title: product.featuresTitle || 'Features',
      subtitle: product.featuresSubtitle || '',
      layout: product.featuresLayout || '3-col',
      items: product.features || [],
    },
    
    // How It Works Section
    howItWorks: {
      title: product.howItWorksTitle || 'How It Works',
      subtitle: product.howItWorksSubtitle || '',
      steps: (product.howItWorksSteps || []).map((step, index) => ({
        stepNumber: step.stepNumber || index + 1,
        title: step.title,
        description: step.description,
        icon: step.icon || '',
        image: getSanityImageUrl(step.image, { width: 600 }) || '',
      })),
    },
    
    // Integrations Section
    integrations: {
      title: product.integrationsTitle || 'Seamless Integrations',
      subtitle: product.integrationsSubtitle || '',
      items: (product.integrations || []).map(i => ({
        name: i.name,
        logo: getSanityImageUrl(i.logo, { width: 200 }) || '',
        category: i.category || '',
      })),
    },
    
    // Testimonials Section
    testimonials: {
      title: product.testimonialsTitle || 'What Our Customers Say',
      items: (product.testimonials || []).map(t => ({
        quote: t.quote,
        author: t.author,
        role: t.role,
        company: t.company,
        avatar: getSanityImageUrl(t.avatar, { width: 100 }) || '',
        metric: t.metric || '',
      })),
    },
    
    // Resources Section
    resources: {
      title: product.resourcesTitle || 'Resources',
      caseStudies: (product.relatedCaseStudies || []).map(cs => ({
        _id: cs._id,
        title: cs.title,
        slug: cs.slug,
        client: cs.client,
        heroImage: getSanityImageUrl(cs.featuredImage, { width: 600 }) || '',
        excerpt: cs.excerpt || '',
      })),
      blogPosts: (product.relatedBlogPosts || []).map(bp => ({
        _id: bp._id,
        title: bp.title,
        slug: bp.slug,
        featuredImage: getSanityImageUrl(bp.featuredImage, { width: 600 }) || '',
        excerpt: bp.excerpt || '',
        publishedAt: bp.publishedAt,
      })),
      externalResources: product.externalResources || [],
    },
    
    // Final CTA
    finalCta: {
      title: product.finalCtaTitle || 'Ready to Get Started?',
      subtitle: product.finalCtaSubtitle || `Transform your advertising with ${product.name}.`,
      ctaText: product.ctaText || 'Schedule a Demo',
      ctaLink: product.ctaLink || '/contact',
    },
    
    // Legacy fields for backwards compatibility
    benefits: product.benefits || [],
    useCases: product.useCases || [],
    demoVideo: product.demoVideo || '',
    
    // SEO
    seo: product.seo || {},
  }
}

// ── Zoho Form Queries ──────────────────────────────────────

const zohoFormProjection = `{
  _id,
  name,
  formUrl,
  formType,
  renderMode,
  "displayMode": embedSettings.displayMode,
  "height": embedSettings.height,
  "width": embedSettings.width,
  isActive,
  assignedPages,
  zohoFormPermalink,
  zohoFormLinkName,
  zohoPortalName,
  fields[] {
    label,
    zohoFieldName,
    fieldType,
    placeholder,
    required,
    halfWidth,
    options,
    defaultValue,
    validationPattern,
    validationMessage
  },
  submitButtonText,
  successMessage,
  successRedirectUrl
}`

function transformZohoForm(form: any): ZohoFormData | undefined {
  if (!form || form.isActive === false) return undefined
  return {
    _id: form._id,
    name: form.name,
    formUrl: form.formUrl,
    formType: form.formType,
    renderMode: form.renderMode || 'iframe',
    displayMode: form.displayMode || 'iframe',
    height: form.height || 600,
    width: form.width || '100%',
    isActive: form.isActive,
    assignedPages: form.assignedPages || [],
    zohoFormPermalink: form.zohoFormPermalink,
    zohoFormLinkName: form.zohoFormLinkName,
    zohoPortalName: form.zohoPortalName,
    fields: form.fields || [],
    submitButtonText: form.submitButtonText || 'Submit',
    successMessage: form.successMessage || 'Thank you! Your submission has been received.',
    successRedirectUrl: form.successRedirectUrl,
  }
}

export async function getZohoFormById(formId: string): Promise<ZohoFormData | undefined> {
  try {
    const query = `*[_type == "zohoForm" && _id == $formId][0] ${zohoFormProjection}`
    const form = await client.fetch(query, { formId })
    return transformZohoForm(form)
  } catch (error) {
    console.error('Error fetching Zoho form by ID:', error)
    return undefined
  }
}

export async function getZohoFormsByType(formType: string): Promise<ZohoFormData[]> {
  try {
    const query = `*[_type == "zohoForm" && formType == $formType && isActive != false] ${zohoFormProjection}`
    const forms = await client.fetch(query, { formType })
    return (forms || []).map(transformZohoForm).filter(Boolean) as ZohoFormData[]
  } catch (error) {
    console.error('Error fetching Zoho forms by type:', error)
    return []
  }
}

export async function getAllActiveZohoForms(): Promise<ZohoFormData[]> {
  try {
    const query = `*[_type == "zohoForm" && isActive != false] | order(name asc) ${zohoFormProjection}`
    const forms = await cachedSanityFetch(query)
    return (forms || []).map(transformZohoForm).filter(Boolean) as ZohoFormData[]
  } catch (error) {
    console.error('Error fetching all Zoho forms:', error)
    return []
  }
}

export async function getZohoFormsForPage(pagePath: string): Promise<ZohoFormData[]> {
  try {
    const query = `*[_type == "zohoForm" && isActive != false && $pagePath in assignedPages] | order(name asc) ${zohoFormProjection}`
    const forms = await cachedSanityFetch(query, JSON.stringify({ pagePath }))
    return (forms || []).map(transformZohoForm).filter(Boolean) as ZohoFormData[]
  } catch (error) {
    console.error('Error fetching Zoho forms for page:', error)
    return []
  }
}

export async function getContactZohoForm(): Promise<ZohoFormData | undefined> {
  try {
    const query = `*[_type == "zohoForm" && formType == "contact" && isActive != false] | order(_createdAt asc) [0] ${zohoFormProjection}`
    const form = await cachedSanityFetch(query)
    return transformZohoForm(form)
  } catch (error) {
    console.error('Error fetching contact Zoho form:', error)
    return undefined
  }
}

// URL Redirects
export interface RedirectRule {
  source: string
  destination: string
  permanent: boolean
}

export async function getRedirects(): Promise<RedirectRule[]> {
  try {
    const query = `*[_type == "redirectSettings" && _id == "redirectSettings"][0]{
      "redirects": redirects[isActive == true]{
        source,
        destination,
        permanent
      }
    }`
    const result = await client.fetch(query)
    return result?.redirects || []
  } catch (error) {
    console.error('Error fetching redirects:', error)
    return []
  }
}

// Careers Page Content
export interface CareersPageStat {
  number: string
  label: string
}

export interface CareersPageBenefit {
  title: string
  description: string
  iconName: string
}

export interface CareersPageDepartment {
  name: string
  departmentKey: string
  color: string
  roleCount: number
}

export interface CareersPageContent {
  heroBadge: string
  heroTitle: string
  heroTitleHighlight: string
  heroDescription: string
  heroCtaText: string
  stats: CareersPageStat[]
  benefitsTitle: string
  benefitsDescription: string
  benefits: CareersPageBenefit[]
  departmentsTitle: string
  departmentsDescription: string
  departments: CareersPageDepartment[]
  openPositionsTitle: string
  openPositionsDescription: string
  ctaTitle: string
  ctaDescription: string
  ctaPrimaryButtonText: string
  ctaPrimaryButtonLink: string
  ctaSecondaryButtonText: string
  ctaSecondaryButtonLink: string
}

export async function getCareersPageContent(): Promise<CareersPageContent | null> {
  try {
    const query = `
      *[_type == "careersPage" && _id == "careersPage"][0] {
        heroBadge,
        heroTitle,
        heroTitleHighlight,
        heroDescription,
        heroCtaText,
        stats[] { number, label },
        benefitsTitle,
        benefitsDescription,
        benefits[] { title, description, iconName },
        departmentsTitle,
        departmentsDescription,
        departments[] {
          name,
          departmentKey,
          color,
          "roleCount": count(*[_type == "jobPosition" && isActive == true && department == ^.departmentKey])
        },
        openPositionsTitle,
        openPositionsDescription,
        ctaTitle,
        ctaDescription,
        ctaPrimaryButtonText,
        ctaPrimaryButtonLink,
        ctaSecondaryButtonText,
        ctaSecondaryButtonLink
      }
    `
    return safeFetch(query)
  } catch (error) {
    console.error('Error fetching careers page content:', error)
    return null
  }
}

// Partner pages (/partners, /partners/[slug]). Falls back to src/data/partners.ts
// when Sanity has no published partnerPage documents.
const partnerPageProjection = `{
  name,
  "slug": slug.current,
  "logo": select(defined(logo.asset) => { "url": logo.asset->url, "alt": coalesce(logo.alt, name + " logo") }, null),
  logoBackground, category, summary, order,
  heroEyebrow, heroTitle, heroParagraphs, heroCtaText,
  "heroImage": select(defined(heroImage.asset) => { "url": heroImage.asset->url, "alt": coalesce(heroImage.alt, "") }, null),
  heroIllustration,
  highlights[] { icon, text },
  sections[] { _type, icon, heading, intro, paragraphs, callout, cards[] { icon, title, description }, buttonText },
  metaTitle, metaDescription
}`

export async function getAllPartnerPages(preview: boolean = false): Promise<PartnerPageContent[]> {
  const query = `{
      "docs": *[_type == "partnerPage" && isPublished != false && defined(slug.current)] | order(coalesce(order, 999) asc, name asc) ${partnerPageProjection},
      "total": count(*[_type == "partnerPage"])
    }`
  // Preview mode lists draft partner pages too (draft-aware `previewClient`).
  const result = preview
    ? await previewClient.fetch<{ docs: PartnerPageContent[]; total: number }>(query).catch(() => null)
    : await safeFetch<{ docs: PartnerPageContent[]; total: number } | null>(query, undefined, null)
  return result && result.total > 0 ? result.docs : defaultPartners
}

export async function getPartnerPageBySlug(slug: string, preview: boolean = false): Promise<PartnerPageContent | null> {
  const query = `{
      "doc": *[_type == "partnerPage" && slug.current == $slug && isPublished != false][0] ${partnerPageProjection},
      "total": count(*[_type == "partnerPage"])
    }`
  // Preview mode needs the draft-aware `previewClient` (same pattern as getLocationBySlug).
  const result = preview
    ? await previewClient.fetch<{ doc: PartnerPageContent | null; total: number }>(query, { slug }).catch(() => null)
    : await safeFetch<{ doc: PartnerPageContent | null; total: number } | null>(query, { slug }, null)
  const doc = result?.doc
  if (doc) return { ...doc, heroParagraphs: doc.heroParagraphs || [], sections: doc.sections || [] }
  // Only fall back to the bundled defaults when the CMS has no partner pages at all (or is
  // unreachable) — otherwise a partner hidden in Studio would reappear from the defaults.
  if (result && result.total > 0) return null
  return defaultPartners.find((p) => p.slug === slug) || null
}

// Retail Media Page (/retail) — singleton. Returns the defaults from
// src/data/retail-media-page.ts with any non-empty Sanity fields layered on top.
export async function getRetailMediaPage(): Promise<RetailMediaContent> {
  const query = `
    *[_type == "retailMediaPage" && _id == "retailMediaPage"][0] {
      heroEyebrow, heroTitle, heroSubtitle, heroStats[] { value, label }, heroCtaText,
      contextHeading, contextParagraphs, contextCallout, contextStats[] { value, label }, contextClosing,
      lastMileHeading, lastMileParagraphs,
      momentsHeading, moments[] { stage, where, whatItDoes, whatWeMeasure },
      approachEyebrow, approachHeading, approachIntro, approachPillars[] { title, description },
      categoriesLabel, categories,
      howItWorksEyebrow, howItWorksHeading, howItWorksSteps[] { title, subtitle, description },
      "howItWorksImage": howItWorksImage { "url": asset->url, alt },
      creativeHeading, creativeIntro, creativeItems[] { title, description },
      measurementHeading, measurementIntro, measurementLayers[] { layer, question, method },
      caseEyebrow, caseHeading, caseBody, caseStats[] { value, label },
      "caseImage": caseImage { "url": asset->url, alt },
      caseLinkText, caseLinkUrl,
      ctaHeading, ctaBody, ctaButtonText,
      faqHeading, faqs[] { question, answer }
    }
  `
  const doc = await safeFetch<Partial<Record<keyof RetailMediaContent, unknown>> | null>(query, undefined, null)
  const merged: RetailMediaContent = { ...defaultRetailMediaContent }
  if (!doc) return merged

  for (const key of Object.keys(defaultRetailMediaContent) as Array<keyof RetailMediaContent>) {
    const value = doc[key]
    const fallback = defaultRetailMediaContent[key]
    if (value == null || value === '' || (Array.isArray(value) && value.length === 0)) continue
    if (key === 'howItWorksImage' || key === 'caseImage') {
      const img = value as { url?: string; alt?: string }
      if (!img.url) continue
      const fallbackImg = fallback as RetailMediaContent['howItWorksImage']
      merged[key] = { url: img.url, alt: img.alt || fallbackImg?.alt || '' }
      continue
    }
    ;(merged as unknown as Record<string, unknown>)[key] = value
  }
  return merged
}

// Footer Configuration
// Text fields below are per-locale objects in Sanity (or legacy plain strings) — Footer resolves them.
export interface FooterNavLink {
  name: LocaleValue | string
  href: string
}

export interface FooterNavCategory {
  title: LocaleValue | string
  showLocationIcon: boolean
  links: FooterNavLink[]
}

export interface FooterSocialLink {
  platform: string
  url: string
}

export interface FooterLegalLink {
  label: LocaleValue | string
  href: string
}

export interface FooterContent {
  companyDescription: LocaleValue | string
  navCategories: FooterNavCategory[]
  socialLinks: FooterSocialLink[]
  movingHeartsTitle: string
  movingHeartsStatsValue: string
  movingHeartsStatsLabel: LocaleValue | string
  movingHeartsTagline: LocaleValue | string
  movingHeartsUrl: string
  movingHeartsCtaText: LocaleValue | string
  legalLinks: FooterLegalLink[]
  copyrightText: LocaleValue | string
}

export async function getFooterContent(): Promise<FooterContent | null> {
  try {
    const query = `
      *[_type == "footerConfig" && _id == "footerConfig"][0] {
        companyDescription,
        navCategories[] {
          title,
          showLocationIcon,
          links[] { name, href }
        },
        socialLinks[] { platform, url },
        movingHeartsTitle,
        movingHeartsStatsValue,
        movingHeartsStatsLabel,
        movingHeartsTagline,
        movingHeartsUrl,
        movingHeartsCtaText,
        legalLinks[] { label, href },
        copyrightText
      }
    `
    return await cachedSanityFetch(query)
  } catch (error) {
    console.error('Error fetching footer content:', error)
    return null
  }
}

// Contact Page Configuration
export interface ContactMethod {
  iconType: 'phone' | 'email' | 'location' | 'demo'
  title: string
  details: string
  description: string
}

export interface ContactDepartment {
  title: string
  email: string
  description: string
  iconType: 'growth' | 'settings' | 'enterprise' | 'partnerships' | 'press' | 'careers'
  responseTime: string
}

export interface ContactPageContent {
  heroTitle: string
  heroTitleHighlight: string
  heroDescription: string
  heroCtaText: string
  heroCtaLink: string
  officesSectionTitle: string
  officesSectionDescription: string
  contactMethods: ContactMethod[]
  departments: ContactDepartment[]
  formSectionTitle: string
  formSectionDescription: string
  companyName: string
  companyAddress: string
  companyEmail: string
  zohoFormUrl: string
}

export async function getContactPageContent(): Promise<ContactPageContent | null> {
  try {
    const query = `
      *[_type == "contactPage" && _id == "contactPage"][0] {
        heroTitle,
        heroTitleHighlight,
        heroDescription,
        heroCtaText,
        heroCtaLink,
        officesSectionTitle,
        officesSectionDescription,
        contactMethods[] { iconType, title, details, description },
        departments[] { title, email, description, iconType, responseTime },
        formSectionTitle,
        formSectionDescription,
        companyName,
        companyAddress,
        companyEmail,
        zohoFormUrl
      }
    `
    return safeFetch(query)
  } catch (error) {
    console.error('Error fetching contact page content:', error)
    return null
  }
}

// Trust Bar Configuration
export interface TrustBarStat {
  value: string
  label: string
  labelTranslations?: LocaleTranslations
}

export interface TrustBarContent {
  stats: TrustBarStat[]
}

export async function getTrustBarContent(): Promise<TrustBarContent | null> {
  try {
    const query = `
      *[_type == "trustBar" && _id == "trustBar"][0] {
        stats[] { value, label, labelTranslations }
      }
    `
    return safeFetch(query)
  } catch (error) {
    console.error('Error fetching trust bar content:', error)
    return null
  }
}

// Client Partners Configuration
export interface ClientPartner {
  name: string
  category: string
  logo?: any
  url?: string
}

export interface ClientPartnersContent {
  sectionTitle?: string
  sectionTitleTranslations?: LocaleTranslations
  sectionDescription?: string
  sectionDescriptionTranslations?: LocaleTranslations
  partners: ClientPartner[]
}

export async function getClientPartnersContent(preview: boolean = false): Promise<ClientPartnersContent | null> {
  try {
    const query = `
      *[_type == "clientPartners" && _id == "clientPartners"][0] {
        sectionTitle,
        sectionTitleTranslations,
        sectionDescription,
        sectionDescriptionTranslations,
        partners[] {
          name,
          category,
          logo,
          url
        }
      }
    `
    // Preview mode shows a draft of the homepage Technology Partners list
    if (preview) return previewClient.fetch(query)
    return safeFetch(query)
  } catch (error) {
    console.error('Error fetching client partners content:', error)
    return null
  }
}

// ============================================
// HELP CENTER FAQ TYPES AND QUERIES
// ============================================

export interface HelpCenterFaq {
  _id: string
  category: string
  question: string
  answer: string
  order?: number
}

export async function getHelpCenterFaqs(): Promise<HelpCenterFaq[]> {
  try {
    const query = `
      *[_type == "helpCenterFaq" && isPublished == true] | order(order asc) {
        _id,
        category,
        question,
        answer,
        order
      }
    `
    return safeFetch(query) ?? []
  } catch (error) {
    console.error('Error fetching help center FAQs:', error)
    return []
  }
}

export async function getHelpCenterFaqsByCategory(category: string): Promise<HelpCenterFaq[]> {
  try {
    const query = `
      *[_type == "helpCenterFaq" && isPublished == true && category == $category] | order(order asc) {
        _id,
        category,
        question,
        answer,
        order
      }
    `
    return safeFetch(query, { category }) ?? []
  } catch (error) {
    console.error('Error fetching help center FAQs by category:', error)
    return []
  }
}

// ============================================
// DOCUMENTATION PAGE TYPES AND QUERIES
// ============================================

export interface DocumentationEndpoint {
  method: string
  endpoint: string
  description: string
  params?: string[]
}

export interface DocumentationSdk {
  name: string
  language: string
  installCommand: string
  docsUrl?: string
}

export interface DocumentationPageContent {
  title: string
  subtitle?: string
  endpoints?: DocumentationEndpoint[]
  sdks?: DocumentationSdk[]
  ctaTitle?: string
}

export async function getDocumentationPageContent(): Promise<DocumentationPageContent | null> {
  try {
    const query = `
      *[_type == "apiReferencePage"][0] {
        title,
        subtitle,
        endpoints[] { method, endpoint, description, params },
        sdks[] { name, language, installCommand, docsUrl },
        ctaTitle
      }
    `
    return safeFetch(query)
  } catch (error) {
    console.error('Error fetching documentation page content:', error)
    return null
  }
}

// Translations of a page's copy, all languages (see src/lib/pageTranslations.ts)
export async function getPageTranslations(page: string): Promise<PageTranslations> {
  const docs = await safeFetch<Array<{ language?: string; entries?: Array<{ source?: string; translation?: string }> }>>(
    `*[_type == "pageTranslation" && page == $page && !(_id in path("drafts.**"))]{ language, entries[]{ source, translation } }`,
    { page },
    [],
  )
  return buildPageTranslations(docs)
}
