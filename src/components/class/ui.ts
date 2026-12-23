// Shared looks of the class points page.
export const card = 'min-w-0 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6'
export const PLACE: Record<number, string> = { 1: 'bg-amber-300 text-gray-900', 2: 'bg-gray-200 text-gray-900', 3: 'bg-orange-200 text-gray-900' }
export const btn = (look: 'main' | 'plain' | 'on') =>
  `inline-flex min-h-11 flex-shrink-0 items-center justify-center whitespace-nowrap rounded-lg border px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]/40 focus-visible:ring-offset-1 ${{
    main: 'border-[#2563eb] bg-[#2563eb] text-white hover:bg-[#1d4ed8] disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-600',
    plain: 'border-gray-300 bg-white text-gray-900 hover:border-[#2563eb] hover:text-[#2563eb] disabled:opacity-50',
    on: 'border-[#2563eb] bg-mw-blue-50 text-[#2563eb]',
  }[look]}`
export const field = 'h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 text-base text-gray-900 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30'
// The site's CSS removes the browser's own arrow, so the select draws one.
export const select = `${field} appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2020%2020'%20fill='%234b5563'%3E%3Cpath%20d='M5.3%207.3a1%201%200%200%201%201.4%200L10%2010.6l3.3-3.3a1%201%200%201%201%201.4%201.4l-4%204a1%201%200%200%201-1.4%200l-4-4a1%201%200%200%201%200-1.4Z'/%3E%3C/svg%3E")] bg-[length:1rem] bg-[position:right_0.75rem_center] bg-no-repeat pr-9 text-sm`
