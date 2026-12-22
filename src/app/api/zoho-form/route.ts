import { NextRequest, NextResponse } from 'next/server'
import { emailCanReceive, EMAIL_REFUSED } from '@/lib/emailCheck'

interface ZohoSubmissionRequest {
  zohoFormPermalink: string
  zohoFormLinkName: string
  zohoPortalName: string
  fields: Record<string, string>
}

// Simple in-memory rate limiting (per-IP, per form)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>()
const RATE_LIMIT_WINDOW_MS = 60_000 // 1 minute
const RATE_LIMIT_MAX = 5 // max 5 submissions per minute per IP

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const entry = rateLimitMap.get(ip)

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS })
    return false
  }

  entry.count++
  return entry.count > RATE_LIMIT_MAX
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { success: false, error: 'Too many submissions. Please try again later.' },
        { status: 429 }
      )
    }

    const body = (await request.json()) as ZohoSubmissionRequest
    const { zohoFormPermalink, zohoFormLinkName, zohoPortalName, fields } = body

    // Validate required fields
    if (!zohoFormPermalink || !zohoFormLinkName || !fields || typeof fields !== 'object') {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: zohoFormPermalink, zohoFormLinkName, and fields' },
        { status: 400 }
      )
    }

    // Honeypot check — if the hidden field has a value, it's likely a bot
    if (fields._honeypot) {
      // Silently accept to not reveal the honeypot to bots
      return NextResponse.json({ success: true })
    }

    // Remove honeypot field before submission
    const sanitizedFields = { ...fields }
    delete sanitizedFields._honeypot

    // Same email checks as the website's own form. Only fields named as an email are looked at.
    const emails = Object.entries(sanitizedFields).filter(([k, v]) => /e-?mail/i.test(k) && typeof v === 'string' && /^[^\s@]+@[^\s@]+$/.test(v.trim())).map(([, v]) => v)
    for (const email of emails) {
      if (!await emailCanReceive(email)) return NextResponse.json({ success: false, error: EMAIL_REFUSED }, { status: 400 })
    }

    // Build the Zoho Forms submission URL
    const portalName = zohoPortalName || 'movingwallsholdingpteltd'
    const zohoUrl = `https://forms.zohopublic.com/${encodeURIComponent(portalName)}/form/${encodeURIComponent(zohoFormLinkName)}/formperma/${encodeURIComponent(zohoFormPermalink)}/htmlRecords/submit`

    // Build form data for Zoho submission
    const formData = new URLSearchParams()
    for (const [key, value] of Object.entries(sanitizedFields)) {
      if (typeof value === 'string') {
        formData.append(key, value)
      }
    }

    // Submit to Zoho Forms
    const zohoResponse = await fetch(zohoUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    })

    const zohoBody = await zohoResponse.text()
    // Zoho can refuse a submission but still answer 200 with its "ShowError" page
    // (e.g. "This form is temporarily inaccessible"), so check the page as well as the status.
    const zohoRefused = /<title>\s*ShowError\s*<\/title>/i.test(zohoBody) || /temporarily inaccessible/i.test(zohoBody)
    if (!zohoResponse.ok || zohoRefused) {
      const reason = zohoBody.match(/elname="errMsgCont">([^<]*)/)?.[1]?.trim()
      console.error('Zoho form submission failed:', zohoResponse.status, zohoFormLinkName, reason || zohoBody.slice(0, 300))
      return NextResponse.json(
        { success: false, error: 'Form submission failed. Please try again.' },
        { status: 502 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error in Zoho form submission API:', error)
    return NextResponse.json(
      { success: false, error: 'An unexpected error occurred. Please try again.' },
      { status: 500 }
    )
  }
}
