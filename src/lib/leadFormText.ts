// Labels of the website's own lead form (components/forms/LeadForm.tsx) on the language editions of
// the location pages (/locations/vietnam-vi, indonesia-id, thailand-th, malaysia-ms and their cities).
// Those pages take most of the Google Ads clicks, and the Zoho forms they replaced were translated
// (Rif, 21 Dec 2026). Only what the visitor reads changes: every value sent to the CRM (business type,
// interest, country) stays the English picklist value the CRM expects.

import type { BUSINESS_TYPES, INTERESTS } from '@/lib/leadFields'

export type LeadFormLang = 'en' | 'vi' | 'id' | 'th' | 'ms'

/** The language of a location page from its slug suffix (/locations/vietnam-vi/...), else English. */
export function leadFormLangFor(pathname: string | null | undefined): LeadFormLang {
  const l = pathname?.match(/^\/locations\/[^/]+-(vi|id|th|ms)(\/|$)/)?.[1]
  return (l as LeadFormLang | undefined) ?? 'en'
}

type Text = {
  firstName: string; lastName: string; optional: string; company: string; email: string; emailHint: string; emailWrong: string
  phone: string; dialCode: string; numbersOnly: string; iAm: string; business: Record<(typeof BUSINESS_TYPES)[number], string>
  country: string; interest: string; selectOne: string; interests: Record<(typeof INTERESTS)[number], string>
  message: string; messagePlaceholder: string; agree: string; send: string; sending: string; cancel: string
  thanks: string; reply: (country: string) => string; close: string; error: string
  /** The six markets' names in this language; other countries keep their English (CRM) name. */
  countries: Partial<Record<string, string>>
}

export const LEAD_FORM_TEXT: Record<LeadFormLang, Text> = {
  en: {
    firstName: 'First name', lastName: 'Last name', optional: '(optional)', company: 'Company name', email: 'Company email',
    emailHint: 'Please use your company email.', emailWrong: 'Please check your email address.', phone: 'Phone number', dialCode: 'Country code', numbersOnly: 'Numbers only',
    iAm: 'I am a…', business: { Brand: 'Brand', Agency: 'Agency', 'Media Owner': 'Media Owner', Others: 'Others' },
    country: 'Country', interest: 'I am interested in…', selectOne: 'Select one',
    interests: {
      'Advertising on OOH / DOOH': 'Advertising on OOH / DOOH', 'Selling / Connecting Media Networks': 'Selling / Connecting Media Networks',
      'OOH Software Demo': 'OOH Software Demo', 'Partnerships & Integrations': 'Partnerships & Integrations', Other: 'Other',
    },
    message: 'Tell us more about your request', messagePlaceholder: 'Dates, budget, what you want to achieve',
    agree: 'By sending this you agree to be contacted by Moving Walls about outdoor advertising. We never share your details.',
    send: 'Send enquiry', sending: 'Sending…', cancel: 'Cancel', thanks: 'Thank you',
    reply: c => `Our ${c} team will be in touch soon.`, close: 'Close',
    error: 'Something went wrong. Please try again or email us.', countries: {},
  },
  vi: {
    firstName: 'Tên', lastName: 'Họ', optional: '(không bắt buộc)', company: 'Tên công ty', email: 'Email công ty',
    emailHint: 'Vui lòng dùng email công ty của bạn.', emailWrong: 'Vui lòng kiểm tra lại địa chỉ email của bạn.', phone: 'Số điện thoại', dialCode: 'Mã quốc gia', numbersOnly: 'Chỉ nhập số',
    iAm: 'Tôi là…', business: { Brand: 'Thương hiệu', Agency: 'Đại lý quảng cáo', 'Media Owner': 'Chủ sở hữu truyền thông', Others: 'Khác' },
    country: 'Quốc gia', interest: 'Tôi quan tâm đến…', selectOne: 'Chọn một mục',
    interests: {
      'Advertising on OOH / DOOH': 'Quảng cáo ngoài trời (OOH / DOOH)', 'Selling / Connecting Media Networks': 'Bán / kết nối mạng lưới truyền thông',
      'OOH Software Demo': 'Demo phần mềm OOH', 'Partnerships & Integrations': 'Hợp tác & tích hợp', Other: 'Khác',
    },
    message: 'Cho chúng tôi biết thêm về yêu cầu của bạn', messagePlaceholder: 'Thời gian, ngân sách, mục tiêu bạn muốn đạt được',
    agree: 'Khi gửi, bạn đồng ý để Moving Walls liên hệ với bạn về quảng cáo ngoài trời. Chúng tôi không bao giờ chia sẻ thông tin của bạn.',
    send: 'Gửi yêu cầu', sending: 'Đang gửi…', cancel: 'Hủy', thanks: 'Cảm ơn bạn',
    reply: c => `Đội ngũ ${c} của chúng tôi sẽ sớm liên hệ với bạn.`, close: 'Đóng',
    error: 'Đã có lỗi xảy ra. Vui lòng kiểm tra lại thông tin, thử lại hoặc gửi email cho chúng tôi.',
    countries: { Thailand: 'Thái Lan', Vietnam: 'Việt Nam' },
  },
  id: {
    firstName: 'Nama depan', lastName: 'Nama belakang', optional: '(opsional)', company: 'Nama perusahaan', email: 'Email perusahaan',
    emailHint: 'Gunakan email perusahaan Anda.', emailWrong: 'Periksa kembali alamat email Anda.', phone: 'Nomor telepon', dialCode: 'Kode negara', numbersOnly: 'Hanya angka',
    iAm: 'Saya adalah…', business: { Brand: 'Merek', Agency: 'Agensi', 'Media Owner': 'Pemilik Media', Others: 'Lainnya' },
    country: 'Negara', interest: 'Saya tertarik dengan…', selectOne: 'Pilih salah satu',
    interests: {
      'Advertising on OOH / DOOH': 'Beriklan di OOH / DOOH', 'Selling / Connecting Media Networks': 'Menjual / menghubungkan jaringan media',
      'OOH Software Demo': 'Demo perangkat lunak OOH', 'Partnerships & Integrations': 'Kemitraan & integrasi', Other: 'Lainnya',
    },
    message: 'Ceritakan lebih lanjut tentang kebutuhan Anda', messagePlaceholder: 'Tanggal, anggaran, tujuan yang ingin dicapai',
    agree: 'Dengan mengirim formulir ini, Anda setuju untuk dihubungi oleh Moving Walls tentang iklan luar ruang. Kami tidak pernah membagikan data Anda.',
    send: 'Kirim permintaan', sending: 'Mengirim…', cancel: 'Batal', thanks: 'Terima kasih',
    reply: c => `Tim ${c} kami akan segera menghubungi Anda.`, close: 'Tutup',
    error: 'Terjadi kesalahan. Periksa kembali data Anda, coba lagi, atau kirim email kepada kami.',
    countries: { Philippines: 'Filipina' },
  },
  th: {
    firstName: 'ชื่อ', lastName: 'นามสกุล', optional: '(ไม่บังคับ)', company: 'ชื่อบริษัท', email: 'อีเมลบริษัท',
    emailHint: 'กรุณาใช้อีเมลของบริษัท', emailWrong: 'กรุณาตรวจสอบอีเมลของคุณอีกครั้ง', phone: 'เบอร์โทรศัพท์', dialCode: 'รหัสประเทศ', numbersOnly: 'ตัวเลขเท่านั้น',
    iAm: 'ฉันเป็น…', business: { Brand: 'แบรนด์', Agency: 'เอเจนซี่', 'Media Owner': 'เจ้าของสื่อ', Others: 'อื่นๆ' },
    country: 'ประเทศ', interest: 'ฉันสนใจ…', selectOne: 'เลือกหนึ่งรายการ',
    interests: {
      'Advertising on OOH / DOOH': 'ลงโฆษณา OOH / DOOH', 'Selling / Connecting Media Networks': 'ขาย / เชื่อมต่อเครือข่ายสื่อ',
      'OOH Software Demo': 'สาธิตซอฟต์แวร์ OOH', 'Partnerships & Integrations': 'พันธมิตรและการเชื่อมต่อระบบ', Other: 'อื่นๆ',
    },
    message: 'บอกเราเพิ่มเติมเกี่ยวกับความต้องการของคุณ', messagePlaceholder: 'ช่วงเวลา งบประมาณ และเป้าหมายที่ต้องการ',
    agree: 'เมื่อส่งแบบฟอร์มนี้ คุณยินยอมให้ Moving Walls ติดต่อเกี่ยวกับโฆษณานอกบ้าน เราไม่เปิดเผยข้อมูลของคุณกับผู้อื่น',
    send: 'ส่งคำขอ', sending: 'กำลังส่ง…', cancel: 'ยกเลิก', thanks: 'ขอบคุณ',
    reply: c => `ทีม${c}ของเราจะติดต่อกลับโดยเร็ว`, close: 'ปิด',
    error: 'เกิดข้อผิดพลาด กรุณาตรวจสอบข้อมูล ลองอีกครั้ง หรือส่งอีเมลถึงเรา',
    countries: { Malaysia: 'มาเลเซีย', Singapore: 'สิงคโปร์', Indonesia: 'อินโดนีเซีย', Thailand: 'ประเทศไทย', Philippines: 'ฟิลิปปินส์', Vietnam: 'เวียดนาม' },
  },
  ms: {
    firstName: 'Nama pertama', lastName: 'Nama akhir', optional: '(pilihan)', company: 'Nama syarikat', email: 'E-mel syarikat',
    emailHint: 'Sila gunakan e-mel syarikat anda.', emailWrong: 'Sila semak semula alamat e-mel anda.', phone: 'Nombor telefon', dialCode: 'Kod negara', numbersOnly: 'Nombor sahaja',
    iAm: 'Saya seorang…', business: { Brand: 'Jenama', Agency: 'Agensi', 'Media Owner': 'Pemilik Media', Others: 'Lain-lain' },
    country: 'Negara', interest: 'Saya berminat dengan…', selectOne: 'Pilih satu',
    interests: {
      'Advertising on OOH / DOOH': 'Pengiklanan OOH / DOOH', 'Selling / Connecting Media Networks': 'Menjual / menghubungkan rangkaian media',
      'OOH Software Demo': 'Demo perisian OOH', 'Partnerships & Integrations': 'Perkongsian & integrasi', Other: 'Lain-lain',
    },
    message: 'Ceritakan lebih lanjut tentang permintaan anda', messagePlaceholder: 'Tarikh, bajet, matlamat yang ingin dicapai',
    agree: 'Dengan menghantar borang ini, anda bersetuju untuk dihubungi oleh Moving Walls tentang pengiklanan luar rumah. Kami tidak akan berkongsi maklumat anda.',
    send: 'Hantar pertanyaan', sending: 'Menghantar…', cancel: 'Batal', thanks: 'Terima kasih',
    reply: c => `Pasukan ${c} kami akan menghubungi anda tidak lama lagi.`, close: 'Tutup',
    error: 'Ralat berlaku. Sila semak maklumat anda, cuba lagi atau e-mel kami.',
    countries: { Singapore: 'Singapura', Philippines: 'Filipina' },
  },
}
