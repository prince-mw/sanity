import { defineField, defineType } from 'sanity'

// A website form submission (the site's own lead form, not Zoho Forms).
// Written by /api/leads as the durable copy; the same request creates the
// lead in Zoho CRM. "crmId" is set once the CRM has it, so unsent ones can be
// retried. Contains personal data: keep Studio access to editors only.
export default defineType({
  name: 'leadSubmission',
  title: 'Lead submission (website form)',
  type: 'document',
  readOnly: true,
  fields: [
    defineField({ name: 'submittedAt', type: 'datetime' }),
    defineField({ name: 'purpose', type: 'string', description: 'enquiry | mockup | proposal' }),
    defineField({ name: 'name', type: 'string' }),
    defineField({ name: 'email', type: 'string' }),
    defineField({ name: 'company', type: 'string' }),
    defineField({ name: 'firstName', type: 'string' }),
    defineField({ name: 'lastName', type: 'string' }),
    defineField({ name: 'phone', type: 'string' }),
    defineField({ name: 'businessType', title: 'I am a', type: 'string' }),
    defineField({ name: 'interest', title: 'Interested in', type: 'string' }),
    defineField({ name: 'country', type: 'string' }),
    defineField({ name: 'message', type: 'text' }),
    defineField({ name: 'siteId', type: 'string' }),
    defineField({ name: 'siteName', type: 'string' }),
    defineField({ name: 'pageUrl', type: 'url' }),
    defineField({ name: 'utm', type: 'object', fields: [
      { name: 'source', type: 'string' }, { name: 'medium', type: 'string' }, { name: 'campaign', type: 'string' },
      { name: 'term', type: 'string' }, { name: 'content', type: 'string' }, { name: 'gclid', type: 'string' },
    ] }),
    defineField({ name: 'mockup', type: 'image', description: 'The clean ad mock-up they downloaded, if any.' }),
    defineField({ name: 'clip', type: 'file', description: 'A short recording of the moving mock-up, when their creative was a video.' }),
    defineField({ name: 'crmId', title: 'Zoho CRM lead id', type: 'string' }),
    defineField({ name: 'crmError', type: 'string' }),
    defineField({ name: 'intent', title: 'What the message asks for', type: 'string', description: 'advertise | list | none, read by Claude on the server' }),
    defineField({ name: 'dealId', title: 'Zoho CRM deal id', type: 'string' }),
    defineField({ name: 'dealError', type: 'string' }),
    // The team's follow-up on the staff dashboard (Rif, 18 Dec 2026)
    defineField({ name: 'teamStatus', title: 'Follow-up', type: 'string', options: { list: ['new', 'replied', 'deal', 'not-lead'] } }),
    defineField({ name: 'statusBy', type: 'string' }),
    defineField({ name: 'statusAt', type: 'datetime' }),
    defineField({ name: 'remindedAt', title: 'Cliq reminder sent', type: 'datetime' }),
    defineField({ name: 'sample', title: 'Sample data (testing only, hidden on movingwalls.com)', type: 'boolean' }),
  ],
  preview: { select: { title: 'email', subtitle: 'purpose' } },
})
