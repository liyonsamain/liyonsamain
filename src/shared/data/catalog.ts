export const IMG = {
  hero: 'https://cdn.magicpatterns.com/patterns/generated-images/4527d7f1-8e35-4f98-a236-b98e481eaf14.jpg',
  hairCandy: 'https://cdn.magicpatterns.com/patterns/generated-images/8f0c02ad-261d-4d28-b1e4-f774c3e9781f.jpg',
  studyBunny: 'https://cdn.magicpatterns.com/patterns/generated-images/ccf19bf2-6abe-44c3-85dc-965a350bfe9f.jpg',
  charmWorld: 'https://cdn.magicpatterns.com/patterns/generated-images/078d0c1d-397d-4311-bad4-88c2494cb56a.jpg',
  prettyThings: 'https://cdn.magicpatterns.com/patterns/generated-images/e4682a8d-18c8-4f9e-b27f-8e699ff3d3ea.jpg',
  dailyCutie: 'https://cdn.magicpatterns.com/patterns/generated-images/70278a40-1a02-4fca-9018-8d709c12de5f.jpg',
  giftie: 'https://cdn.magicpatterns.com/patterns/generated-images/c736c013-d2d6-476b-b2aa-212ae012b6d9.jpg',
  clawClip: 'https://cdn.magicpatterns.com/patterns/generated-images/ed5a37b7-34b4-41ea-9049-ec1f21095d97.jpg',
  phoneCharm: 'https://cdn.magicpatterns.com/patterns/generated-images/ca6efd28-bf2a-4615-8868-33422887e5b4.jpg',
  plush: 'https://cdn.magicpatterns.com/patterns/generated-images/6b2bc052-70de-4a87-af11-ab487ed6267d.jpg',
  scrunchie: 'https://cdn.magicpatterns.com/patterns/generated-images/a791265b-0f12-4ca1-8587-8d11d5443529.jpg',
  bow: 'https://cdn.magicpatterns.com/patterns/generated-images/34230fb3-8f0e-4c50-84f5-492a91cfb052.jpg',
  gelPens: 'https://cdn.magicpatterns.com/patterns/generated-images/7c961111-6a88-48d1-a853-5a4dd97d0685.jpg',
  stickers: 'https://cdn.magicpatterns.com/patterns/generated-images/1cc59123-2023-41cd-b911-b492cb8d097f.jpg',
  packaging: 'https://cdn.magicpatterns.com/patterns/generated-images/6da88c2b-5acb-4ba7-a861-b22cbd615aa0.jpg',
}

/** A collection's slug. The six launch collections are listed for reference; admins can add more. */
export type CollectionId = 'hair-candy' | 'study-bunny' | 'charm-world' | 'pretty-things' | 'daily-cutie' | 'giftie-corner' | (string & {})

export type Collection = {
  id: CollectionId
  name: string
  tagline: string
  intro: string
  image: string
  tint: string
  types: string[]
  seoTitle?: string
  seoDescription?: string
}

export const collections: Collection[] = [
  { id: 'hair-candy', name: 'Hair Candy', tagline: 'Make every hairstyle a little sweeter.', intro: 'Mini claw clips, satin scrunchies, ribbon bows and headbands in soft, wearable shades.', image: IMG.hairCandy, tint: 'bg-blush-soft', types: ['Mini claw clips', 'Flower clips', 'Satin scrunchies', 'Ribbon bows', 'Headbands', 'Multipacks'] },
  { id: 'study-bunny', name: 'Study Bunny', tagline: 'Cute essentials for your study days.', intro: 'Notebooks, sticker packs, gel pens and washi tape to make long study sessions feel lighter.', image: IMG.studyBunny, tint: 'bg-lavender/40', types: ['Notebooks', 'Sticker packs', 'Gel pens', 'Sticky notes', 'Washi tape', 'Pencil cases'] },
  { id: 'charm-world', name: 'Charm World', tagline: 'Little charms, big personality.', intro: 'Beaded phone charms, straps, bag charms and plush keychains to make your things yours.', image: IMG.charmWorld, tint: 'bg-mint/40', types: ['Phone charms', 'Phone straps', 'Bag charms', 'Keychains', 'Initial charms', 'Plush keychains'] },
  { id: 'pretty-things', name: 'Pretty Things', tagline: 'Accessories that make you smile.', intro: 'Bow earrings, heart necklaces, bracelets and pearl-style rings for everyday sparkle.', image: IMG.prettyThings, tint: 'bg-butter/40', types: ['Earrings', 'Necklaces', 'Bracelets', 'Rings', 'Jewellery sets'] },
  { id: 'daily-cutie', name: 'Daily Cutie', tagline: 'Cute essentials for everyday life.', intro: 'Makeup pouches, compact mirrors and little organisers that keep your bag happy.', image: IMG.dailyCutie, tint: 'bg-sky/40', types: ['Makeup pouches', 'Compact mirrors', 'Makeup headbands', 'Organisers', 'Travel pouches'] },
  { id: 'giftie-corner', name: 'Giftie Corner', tagline: 'Little gifts for your favourite people.', intro: 'Mini plushies, gift boxes and friendship sets, ready to wrap and give.', image: IMG.giftie, tint: 'bg-blush/50', types: ['Mini plushies', 'Gift boxes', 'Friendship gifts', 'Mini bundles', 'Birthday sets'] },
]

export type Badge = 'New' | 'Best Seller' | 'Trending' | 'Customer Favourite' | 'Sale'

export type Product = {
  id: string
  name: string
  price: number
  original?: number
  collection: CollectionId
  type: 'Accessories' | 'Stationery' | 'Jewellery' | 'Gifts' | 'Everyday Essentials'
  badge?: Badge
  isNew?: boolean
  image: string
  gallery: string[]
  stock: number
  rating: number
  reviews: number
  colours?: string[]
  blurb: string
  /** Fields below come from the database (absent in the Magic Patterns sample data). */
  sku?: string
  variants?: { id: string; name: string; sku: string; stock: number }[]
  bestSeller?: boolean
  featured?: boolean
  lowStock?: boolean
  imageAlt?: string
  description?: string
  seoTitle?: string
  seoDescription?: string
}

const p = (x: Omit<Product, 'gallery'> & { gallery?: string[] }): Product => ({
  ...x,
  gallery: x.gallery ?? [x.image, collections.find((c) => c.id === x.collection)!.image, IMG.packaging],
})

export const products: Product[] = [
  // Hair Candy
  p({ id: 'pink-mini-claw-clip', name: 'Pink Mini Claw Clip', price: 450, collection: 'hair-candy', type: 'Accessories', badge: 'New', isNew: true, image: IMG.clawClip, stock: 24, rating: 4.8, reviews: 36, colours: ['Blush', 'Lavender', 'Cream'], blurb: 'A glossy little claw clip that holds half-up styles and small buns without tugging.' }),
  p({ id: 'flower-hair-clips', name: 'Flower Hair Clips Set', price: 550, collection: 'hair-candy', type: 'Accessories', badge: 'New', isNew: true, image: IMG.hairCandy, stock: 18, rating: 4.7, reviews: 21, blurb: 'A set of daisy snap clips and mini claws for sweet, easy hairstyles.' }),
  p({ id: 'satin-scrunchie', name: 'Satin Scrunchie Trio', price: 390, collection: 'hair-candy', type: 'Accessories', badge: 'New', isNew: true, image: IMG.scrunchie, stock: 40, rating: 4.9, reviews: 58, colours: ['Pastel mix', 'Pinks', 'Neutrals'], blurb: 'Three smooth satin scrunchies that are gentle on hair and look lovely on the wrist.' }),
  p({ id: 'ribbon-hair-bow', name: 'Ribbon Hair Bow', price: 550, collection: 'hair-candy', type: 'Accessories', badge: 'New', isNew: true, image: IMG.bow, stock: 12, rating: 4.8, reviews: 29, colours: ['Blush', 'Cream', 'Black'], blurb: 'An oversized satin bow on a sturdy clip, for ponytails and half-up looks.' }),
  p({ id: 'padded-headband', name: 'Pastel Padded Headband', price: 690, original: 850, collection: 'hair-candy', type: 'Accessories', badge: 'Sale', image: IMG.hairCandy, stock: 9, rating: 4.6, reviews: 14, blurb: 'A soft padded headband that adds a little volume and a lot of cute.' }),
  p({ id: 'claw-clip-multipack', name: 'Mini Claw Clip 6-Pack', price: 990, original: 1250, collection: 'hair-candy', type: 'Accessories', badge: 'Best Seller', image: IMG.clawClip, stock: 30, rating: 4.9, reviews: 112, blurb: 'Six mini claw clips in mixed pastels — one for every outfit this week.' }),
  // Study Bunny
  p({ id: 'kawaii-sticker-pack', name: 'Kawaii Sticker Pack', price: 350, collection: 'study-bunny', type: 'Stationery', badge: 'New', isNew: true, image: IMG.stickers, stock: 60, rating: 4.8, reviews: 44, blurb: 'Three sheets of bunnies, clouds, hearts and stars for journals and laptops.' }),
  p({ id: 'pastel-gel-pens', name: 'Pastel Gel Pen Set', price: 490, collection: 'study-bunny', type: 'Stationery', badge: 'New', isNew: true, image: IMG.gelPens, stock: 35, rating: 4.7, reviews: 39, blurb: 'Six smooth-writing gel pens with tiny bunny and heart toppers.' }),
  p({ id: 'bunny-notebook', name: 'Bunny A5 Notebook', price: 590, collection: 'study-bunny', type: 'Stationery', badge: 'Best Seller', image: IMG.studyBunny, stock: 22, rating: 4.9, reviews: 87, blurb: 'A soft-cover A5 notebook with lined pages and a floral bunny cover.' }),
  p({ id: 'heart-sticky-notes', name: 'Heart Sticky Notes', price: 290, collection: 'study-bunny', type: 'Stationery', image: IMG.studyBunny, stock: 50, rating: 4.6, reviews: 18, blurb: 'Heart-shaped sticky notes in blush and butter yellow.' }),
  p({ id: 'washi-tape-set', name: 'Washi Tape Set', price: 650, collection: 'study-bunny', type: 'Stationery', badge: 'Trending', image: IMG.studyBunny, stock: 16, rating: 4.7, reviews: 26, blurb: 'Eight rolls of patterned washi tape with clouds, stars and florals.' }),
  p({ id: 'pencil-case', name: 'Pink Canvas Pencil Case', price: 750, collection: 'study-bunny', type: 'Stationery', image: IMG.studyBunny, stock: 11, rating: 4.5, reviews: 12, blurb: 'A roomy canvas pencil case with a little cloud zip pull.' }),
  // Charm World
  p({ id: 'cute-phone-charm', name: 'Cute Phone Charm', price: 650, collection: 'charm-world', type: 'Accessories', badge: 'New', isNew: true, image: IMG.phoneCharm, stock: 28, rating: 4.8, reviews: 33, blurb: 'A beaded strap with pearl hearts, stars and flowers for your phone or bag.' }),
  p({ id: 'mini-plush-keychain', name: 'Mini Plush Keychain', price: 890, collection: 'charm-world', type: 'Accessories', badge: 'New', isNew: true, image: IMG.plush, stock: 14, rating: 4.9, reviews: 64, blurb: 'A fluffy bunny with a satin bow, on a gold-tone clasp.' }),
  p({ id: 'beaded-phone-strap', name: 'Beaded Phone Strap', price: 590, collection: 'charm-world', type: 'Accessories', badge: 'Best Seller', image: IMG.charmWorld, stock: 26, rating: 4.8, reviews: 95, blurb: 'Colourful beads, smiley charms and a sturdy loop for everyday carry.' }),
  p({ id: 'bunny-bag-charm', name: 'Bunny Bag Charm', price: 790, collection: 'charm-world', type: 'Accessories', badge: 'Customer Favourite', image: IMG.charmWorld, stock: 8, rating: 4.9, reviews: 71, blurb: 'A plush bunny with beaded straps — clips onto bags, keys and pouches.' }),
  p({ id: 'pearl-initial-charm', name: 'Pearl Initial Charm', price: 450, collection: 'charm-world', type: 'Accessories', image: IMG.phoneCharm, stock: 20, rating: 4.6, reviews: 15, blurb: 'A pearl-bead strap with your initial letter. Choose any letter A–Z.' }),
  // Pretty Things
  p({ id: 'gold-bow-earrings', name: 'Gold Bow Earrings', price: 690, collection: 'pretty-things', type: 'Jewellery', badge: 'Best Seller', image: IMG.prettyThings, stock: 19, rating: 4.8, reviews: 52, blurb: 'Tiny gold-tone bow studs with little sparkling stones.' }),
  p({ id: 'heart-necklace', name: 'Heart Pendant Necklace', price: 990, original: 1290, collection: 'pretty-things', type: 'Jewellery', badge: 'Sale', image: IMG.prettyThings, stock: 10, rating: 4.7, reviews: 31, blurb: 'A hammered gold-tone heart on a fine chain. Lovely for layering.' }),
  p({ id: 'pastel-bracelet', name: 'Pastel Bead Bracelet', price: 490, collection: 'pretty-things', type: 'Jewellery', image: IMG.prettyThings, stock: 25, rating: 4.6, reviews: 17, blurb: 'Stretchy pastel and pearl-style beads with a tiny flower charm.' }),
  p({ id: 'pearl-ring-set', name: 'Pearl Ring Set', price: 590, collection: 'pretty-things', type: 'Jewellery', badge: 'Trending', image: IMG.prettyThings, stock: 13, rating: 4.7, reviews: 23, blurb: 'Two stretch rings with pearl-style beads, one with a statement pearl.' }),
  // Daily Cutie
  p({ id: 'quilted-makeup-pouch', name: 'Quilted Makeup Pouch', price: 1190, collection: 'daily-cutie', type: 'Everyday Essentials', badge: 'Customer Favourite', image: IMG.dailyCutie, stock: 15, rating: 4.9, reviews: 48, blurb: 'A soft quilted pouch with a floral print and a gold-tone zip.' }),
  p({ id: 'heart-compact-mirror', name: 'Heart Compact Mirror', price: 650, collection: 'daily-cutie', type: 'Everyday Essentials', image: IMG.dailyCutie, stock: 21, rating: 4.6, reviews: 19, blurb: 'A rose-gold-tone compact mirror with an engraved heart.' }),
  p({ id: 'bunny-ear-headband', name: 'Bunny Ear Makeup Headband', price: 590, collection: 'daily-cutie', type: 'Everyday Essentials', badge: 'Best Seller', image: IMG.dailyCutie, stock: 27, rating: 4.8, reviews: 66, blurb: 'A fluffy stretch headband that keeps hair back during skincare.' }),
  p({ id: 'mini-travel-pouch', name: 'Mini Travel Pouch', price: 690, collection: 'daily-cutie', type: 'Everyday Essentials', image: IMG.dailyCutie, stock: 0, rating: 4.5, reviews: 9, blurb: 'A palm-sized quilted pouch for lip balms, cards and hair ties.' }),
  // Giftie Corner
  p({ id: 'teddy-gift-box', name: 'Teddy Gift Box', price: 1890, collection: 'giftie-corner', type: 'Gifts', badge: 'Customer Favourite', image: IMG.giftie, stock: 7, rating: 4.9, reviews: 27, blurb: 'A ribbon-tied box with a mini teddy, scrunchies and a sticker sheet.' }),
  p({ id: 'friendship-charm-set', name: 'Friendship Charm Set', price: 990, collection: 'giftie-corner', type: 'Gifts', image: IMG.phoneCharm, stock: 18, rating: 4.7, reviews: 20, blurb: 'Two matching beaded charms — one for you, one for your bestie.' }),
  p({ id: 'birthday-gift-set', name: 'Birthday Gift Set', price: 2290, original: 2590, collection: 'giftie-corner', type: 'Gifts', badge: 'Sale', image: IMG.giftie, stock: 6, rating: 4.8, reviews: 16, blurb: 'A curated birthday box with plush, hair candy and stationery.' }),
  p({ id: 'mini-plush-bunny', name: 'Mini Plush Bunny', price: 1090, collection: 'giftie-corner', type: 'Gifts', image: IMG.plush, stock: 12, rating: 4.8, reviews: 22, blurb: 'A hand-sized bunny plush with a satin neck bow.' }),
]

export const bundles = [
  { id: 'hair-cutie-box', name: 'Hair Cutie Box', price: 1290, worth: 1940, image: IMG.hairCandy, includes: ['pink-mini-claw-clip', 'satin-scrunchie', 'ribbon-hair-bow'] },
  { id: 'study-girl-bundle', name: 'Study Girl Bundle', price: 1490, worth: 2020, image: IMG.studyBunny, includes: ['bunny-notebook', 'pastel-gel-pens', 'kawaii-sticker-pack', 'heart-sticky-notes'] },
  { id: 'charm-lover-set', name: 'Charm Lover Set', price: 1190, worth: 1690, image: IMG.charmWorld, includes: ['cute-phone-charm', 'pearl-initial-charm', 'beaded-phone-strap'] },
  { id: 'surprise-me-box', name: 'Surprise Me Box', price: 1790, worth: 2500, image: IMG.giftie, includes: ['mini-plush-bunny', 'satin-scrunchie', 'kawaii-sticker-pack'] },
]

export const sampleReviews = [
  { name: 'Sanduni', rating: 5, product: 'Mini Claw Clip 6-Pack', text: 'The colours are even softer in person. I wear a different one every day now.' },
  { name: 'Hiruni P.', rating: 5, product: 'Bunny Bag Charm', text: 'So fluffy! It came wrapped in tissue with a little note, which made my day.' },
  { name: 'Tharushi', rating: 4, product: 'Pastel Gel Pen Set', text: 'Writes smoothly and the bunny toppers are adorable. Wish there were more colours.' },
  { name: 'Nethmi K.', rating: 5, product: 'Teddy Gift Box', text: 'Bought this for my sister’s birthday and she loved every little thing in it.' },
]

export const findProduct = (id: string) => products.find((x) => x.id === id) ?? products[0]
export const findCollection = (id: string) => collections.find((c) => c.id === id)
export const rs = (n: number) => `Rs. ${n.toLocaleString('en-LK')}`
