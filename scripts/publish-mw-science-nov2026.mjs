// Go-live for the Nov 2026 MW Science update.
//  1. Publishes the drafts of the MW Science product and its pageSeo (written by
//     draft-mw-science-nov2026.mjs) and removes those drafts.
//  2. Sets ONLY the three Products-menu one-liners (MW Science / Influence / Studio, all
//     languages) on the published megaMenu. The megaMenu draft is NOT published: it is an
//     older draft that would also drop the Portuguese menu text and the Get Started label.
//
// Usage: node scripts/publish-mw-science-nov2026.mjs            (dry run)
//        node scripts/publish-mw-science-nov2026.mjs --write

import { createClient } from '@sanity/client'
import fs from 'fs'

const env = Object.fromEntries(
  fs.readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('=') && !l.startsWith('#'))
    .map((l) => {
      const i = l.indexOf('=')
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]
    })
)

const client = createClient({
  projectId: 'u10im6di',
  dataset: 'production',
  apiVersion: '2025-01-01',
  token: env.SANITY_API_TOKEN,
  useCdn: false,
  perspective: 'raw',
})

const write = process.argv.includes('--write')

// Same text as draft-mega-menu-oneliners-nov2026.mjs, keyed by menu link _key.
const MENU_DESCRIPTIONS = {
  '70ahw6ls': { // MW Science
    en: 'The intelligence layer behind every Moving Walls product.',
    es: 'La capa de inteligencia detrás de cada producto de Moving Walls.',
    id: 'Lapisan intelijen di balik setiap produk Moving Walls.',
    ja: 'すべてのMoving Walls製品を支えるインテリジェンスレイヤー。',
    ko: '모든 Moving Walls 제품을 뒷받침하는 인텔리전스 레이어.',
    pt: 'A camada de inteligência por trás de cada produto Moving Walls.',
    zh: '驱动每一款Moving Walls产品的智能层。',
  },
  lrss8in5: { // MW Influence
    en: 'Fill every slot with its highest-value demand.',
    es: 'Asigne cada espacio a la demanda de mayor valor.',
    id: 'Isi setiap slot dengan permintaan bernilai tertinggi.',
    ja: 'すべての枠を最も価値の高い需要で埋める。',
    ko: '모든 슬롯을 가장 가치 높은 수요로 채우세요.',
    pt: 'Preencha cada espaço com a demanda de maior valor.',
    zh: '让每个广告时段匹配最高价值的需求。',
  },
  qdb3prmy: { // MW Studio
    en: 'Organise inventory, deliver content and sell through your own storefront.',
    es: 'Organice su inventario, entregue contenido y venda desde su propia tienda.',
    id: 'Kelola inventaris, kirim konten, dan jual melalui etalase Anda sendiri.',
    ja: '在庫を整理し、コンテンツを配信し、自社ストアフロントで販売。',
    ko: '인벤토리를 정리하고 콘텐츠를 송출하며 자체 스토어프론트로 판매하세요.',
    pt: 'Organize o inventário, entregue conteúdo e venda pela sua própria vitrine.',
    zh: '整理库存、投放内容，并通过自有店面销售。',
  },
}

const tx = client.transaction()

for (const id of ['4WosXPXvlMgq3tPqrTdUBd', 'pageSeo-mw-science']) {
  const draft = await client.getDocument(`drafts.${id}`)
  if (!draft) throw new Error(`No draft for ${id}`)
  const doc = { ...draft, _id: id }
  delete doc._rev
  delete doc._updatedAt
  delete doc._createdAt
  delete doc._system
  tx.createOrReplace(doc)
  tx.delete(`drafts.${id}`)
  console.log(`publish ${id}`)
}

const menu = await client.getDocument('megaMenu')
const set = {}
menu.mainNavItems.forEach((item, i) =>
  (item.columns || []).forEach((col, j) =>
    (col.links || []).forEach((link, k) => {
      const next = MENU_DESCRIPTIONS[link._key]
      if (!next) return
      for (const [lang, text] of Object.entries(next)) {
        set[`mainNavItems[${i}].columns[${j}].links[${k}].description.${lang}`] = text
      }
      console.log(`menu ${link._key}: ${JSON.stringify(link.description?.en)} -> ${JSON.stringify(next.en)}`)
    })
  )
)
if (Object.keys(set).length !== 21) throw new Error(`Expected 21 menu fields, found ${Object.keys(set).length}`)
tx.patch('megaMenu', (p) => p.set(set))

if (!write) {
  console.log('\nDry run: nothing written. Re-run with --write to publish.')
} else {
  await tx.commit()
  console.log('\nPublished.')
}
