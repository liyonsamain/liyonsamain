import React, { useSyncExternalStore } from 'react'

import Dashboard from '../qsTg6uQ94yL4sgUApvSY6M.frame'
import Orders from '../kewjiNwAaYKmaLLHzD4Cdt.frame'
import OrderDetails from '../o2NULPkXpWiU7DJ1RQebd2.frame'
import Products from '../wve6H67FdKHhEVsP7ZoEWw.frame'
import ProductEditor from '../hyxyTk5NPGD8PLwWn8kZY3.frame'
import Categories from '../cPnQkfUfZ8XrjV5ss8LoeC.frame'
import Inventory from '../xuxJhCgiby4631eYHvddzp.frame'
import Suppliers from '../j63wEDBjTyd1bsm2AyFxnV.frame'
import Purchases from '../io8TLJ6kkhNrgPHqtbVPrb.frame'
import Customers from '../u9XewrKXN4gGNtPYuZLeLi.frame'
import Discounts from '../h5ZiyhHoKVwZvychCiojRT.frame'
import Reviews from '../rydAVZH2q5hdV8XsuusDrW.frame'
import Reports from '../irbBHfmtpR3GHXfxif1Czw.frame'
import WebsiteContent from '../bHKiK7RGp9icGBeGA99L1X.frame'
import Settings from '../nKRbmjjLV6afi5fPphhVKX.frame'

import { type Shop, ShopProvider, useCreateShop } from '../shared/store'

const FRAME_TO_PAGE: Record<string, string> = {
  qsTg6uQ94yL4sgUApvSY6M: 'dashboard',
  kewjiNwAaYKmaLLHzD4Cdt: 'orders',
  o2NULPkXpWiU7DJ1RQebd2: 'order',
  wve6H67FdKHhEVsP7ZoEWw: 'products',
  hyxyTk5NPGD8PLwWn8kZY3: 'product-edit',
  cPnQkfUfZ8XrjV5ss8LoeC: 'categories',
  xuxJhCgiby4631eYHvddzp: 'inventory',
  j63wEDBjTyd1bsm2AyFxnV: 'suppliers',
  io8TLJ6kkhNrgPHqtbVPrb: 'purchases',
  u9XewrKXN4gGNtPYuZLeLi: 'customers',
  h5ZiyhHoKVwZvychCiojRT: 'discounts',
  rydAVZH2q5hdV8XsuusDrW: 'reviews',
  irbBHfmtpR3GHXfxif1Czw: 'reports',
  bHKiK7RGp9icGBeGA99L1X: 'content',
  nKRbmjjLV6afi5fPphhVKX: 'settings',
}

/** The size every frame draws at, unless one exports its own. */
export const viewport = 'web'

export const folders = [
  { id: 'sales', name: 'Sales', frames: ['qsTg6uQ94yL4sgUApvSY6M', 'kewjiNwAaYKmaLLHzD4Cdt', 'o2NULPkXpWiU7DJ1RQebd2', 'u9XewrKXN4gGNtPYuZLeLi', 'h5ZiyhHoKVwZvychCiojRT', 'rydAVZH2q5hdV8XsuusDrW'] },
  { id: 'catalog', name: 'Catalog & stock', frames: ['wve6H67FdKHhEVsP7ZoEWw', 'hyxyTk5NPGD8PLwWn8kZY3', 'cPnQkfUfZ8XrjV5ss8LoeC', 'xuxJhCgiby4631eYHvddzp', 'j63wEDBjTyd1bsm2AyFxnV', 'io8TLJ6kkhNrgPHqtbVPrb'] },
  { id: 'store', name: 'Store', frames: ['irbBHfmtpR3GHXfxif1Czw', 'bHKiK7RGp9icGBeGA99L1X', 'nKRbmjjLV6afi5fPphhVKX'] },
]

type Props = { start?: string; shop?: Shop }

export default function Admin({ start, shop: shared }: Props) {
  const own = useCreateShop({ route: { page: (start && FRAME_TO_PAGE[start]) || 'dashboard' } })
  // The routed app (src/app) passes one shared, URL-aware shop; the canvas uses its own.
  const shop = shared ?? own
  const { route } = useSyncExternalStore(shop.subscribe, shop.getState, shop.getState)
  const p = route.params ?? {}

  let screen: React.ReactNode
  switch (route.page) {
    case 'orders': screen = <Orders />; break
    case 'order': screen = <OrderDetails orderId={p.id ?? 'LY-10433'} />; break
    case 'products': screen = <Products />; break
    case 'product-edit': screen = <ProductEditor mode={p.mode ?? (p.id ? 'edit' : 'add')} productId={p.id ?? 'ribbon-hair-bow'} />; break
    case 'categories': screen = <Categories />; break
    case 'inventory': screen = <Inventory tab={p.tab ?? 'stock'} productId={p.id ?? 'bunny-bag-charm'} />; break
    case 'suppliers': screen = <Suppliers />; break
    case 'purchases': screen = <Purchases view={p.view ?? (p.id ? 'detail' : 'list')} purchaseId={p.id ?? 'PO-0220'} supplierId={p.supplier ?? ''} status={p.status ?? 'All'} />; break
    case 'customers': screen = <Customers customerId={p.id ?? ''} />; break
    case 'discounts': screen = <Discounts />; break
    case 'reviews': screen = <Reviews />; break
    case 'reports': screen = <Reports tab={p.tab ?? 'sales'} />; break
    case 'content': screen = <WebsiteContent tab={p.tab ?? 'homepage'} />; break
    case 'settings': screen = <Settings tab={p.tab ?? 'store'} />; break
    default: screen = <Dashboard />
  }
  return <ShopProvider shop={shop}>{screen}</ShopProvider>
}
