import prisma from '../config/prisma.js';
import { getEffectivePrice, roundMoney } from '../utils/pricing.js';

const PRODUCT_INCLUDE = {
  category: { select: { id: true, name: true, nameAr: true, slug: true } },
  brand: { select: { id: true, name: true, slug: true } },
  images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
};

const ROOM_BLUEPRINTS = {
  living: {
    room: 'living',
    titleEn: 'Living Room Edit',
    titleAr: 'تنسيق غرفة المعيشة',
    coreSlots: ['sofas-couches', 'tables', 'lighting'],
    bonusSlot: 'home-decor',
  },
  bedroom: {
    room: 'bedroom',
    titleEn: 'Bedroom Sanctuary',
    titleAr: 'تنسيق غرفة النوم',
    coreSlots: ['beds-mattresses', 'wardrobes', 'lighting'],
    bonusSlot: 'home-decor',
  },
  dining: {
    room: 'dining',
    titleEn: 'Dining Room Set',
    titleAr: 'تنسيق غرفة الطعام',
    coreSlots: ['tables', 'chairs', 'lighting'],
    bonusSlot: 'storage',
  },
  office: {
    room: 'office',
    titleEn: 'Home Office Setup',
    titleAr: 'تنسيق المكتب المنزلي',
    coreSlots: ['tables', 'chairs', 'lighting'],
    bonusSlot: 'storage',
  },
  entryway: {
    room: 'entryway',
    titleEn: 'Entryway & Storage Edit',
    titleAr: 'تنسيق المدخل والتخزين',
    coreSlots: ['storage', 'lighting', 'home-decor'],
    bonusSlot: 'chairs',
  },
};

export function formatAssistantProduct(product) {
  const effectivePrice = roundMoney(getEffectivePrice(product));
  const images = (product.images || []).slice(0, 1).map((img) => ({
    url: img.url,
    altText: img.altText || product.name,
  }));

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    nameAr: product.nameAr || null,
    shortDesc: product.shortDesc || null,
    shortDescAr: product.shortDescAr || null,
    price: Number(product.price),
    discountPrice: product.discountPrice !== null ? Number(product.discountPrice) : null,
    effectivePrice,
    stock: Number(product.stock || 0),
    avgRating: Number(product.avgRating || 0),
    reviewCount: Number(product.reviewCount || 0),
    colors: product.colors || [],
    sizes: product.sizes || [],
    material: product.material || null,
    dimensions: product.dimensions || null,
    warranty: product.warranty || null,
    image: images[0]?.url || null,
    images,
    category: product.category || null,
    brand: product.brand || null,
  };
}

function buildEffectiveMaxClause(maxPriceUsd) {
  return {
    OR: [
      { discountPrice: { lte: maxPriceUsd } },
      { AND: [{ discountPrice: null }, { price: { lte: maxPriceUsd } }] },
    ],
  };
}

function buildEffectiveMinClause(minPriceUsd) {
  return {
    OR: [
      { discountPrice: { gte: minPriceUsd } },
      { AND: [{ discountPrice: null }, { price: { gte: minPriceUsd } }] },
    ],
  };
}

function buildOrderBy(sort) {
  switch (sort) {
    case 'price_asc':
      return [{ price: 'asc' }];
    case 'price_desc':
      return [{ price: 'desc' }];
    case 'rating':
      return [{ avgRating: 'desc' }, { reviewCount: 'desc' }];
    case 'newest':
      return [{ createdAt: 'desc' }];
    case 'popularity':
    default:
      return [{ isBestSeller: 'desc' }, { avgRating: 'desc' }, { soldCount: 'desc' }];
  }
}

function productSearchText(product) {
  return [
    product.name,
    product.nameAr,
    product.shortDesc,
    product.shortDescAr,
    product.description,
    product.descriptionAr,
    product.material,
    product.category?.name,
    product.category?.nameAr,
    product.brand?.name,
    ...(product.colors || []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export async function searchCatalogProducts({
  query = '',
  categorySlug = '',
  material = '',
  color = '',
  maxPriceUsd = null,
  minPriceUsd = null,
  sort = 'popularity',
  inStockOnly = true,
  limit = 4,
} = {}) {
  const andClauses = [{ isActive: true }];

  if (inStockOnly) {
    andClauses.push({ stock: { gt: 0 } });
  }

  if (categorySlug) {
    andClauses.push({ category: { slug: categorySlug } });
  }

  if (material && material.trim()) {
    const mat = material.trim();
    andClauses.push({
      OR: [
        { material: { contains: mat, mode: 'insensitive' } },
        { description: { contains: mat, mode: 'insensitive' } },
        { name: { contains: mat, mode: 'insensitive' } },
      ],
    });
  }

  if (maxPriceUsd !== null && Number.isFinite(Number(maxPriceUsd)) && Number(maxPriceUsd) > 0) {
    andClauses.push(buildEffectiveMaxClause(Number(maxPriceUsd)));
  }

  if (minPriceUsd !== null && Number.isFinite(Number(minPriceUsd)) && Number(minPriceUsd) > 0) {
    andClauses.push(buildEffectiveMinClause(Number(minPriceUsd)));
  }

  const tokens = String(query || '')
    .trim()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  for (const token of tokens.slice(0, 5)) {
    andClauses.push({
      OR: [
        { name: { contains: token, mode: 'insensitive' } },
        { nameAr: { contains: token, mode: 'insensitive' } },
        { shortDesc: { contains: token, mode: 'insensitive' } },
        { shortDescAr: { contains: token, mode: 'insensitive' } },
        { description: { contains: token, mode: 'insensitive' } },
        { descriptionAr: { contains: token, mode: 'insensitive' } },
        { material: { contains: token, mode: 'insensitive' } },
        { category: { name: { contains: token, mode: 'insensitive' } } },
        { category: { nameAr: { contains: token, mode: 'insensitive' } } },
        { brand: { name: { contains: token, mode: 'insensitive' } } },
      ],
    });
  }

  const safeLimit = Math.min(8, Math.max(1, Number(limit) || 4));
  const raw = await prisma.product.findMany({
    where: { AND: andClauses },
    orderBy: buildOrderBy(sort),
    take: Math.max(safeLimit * 4, 24),
    include: PRODUCT_INCLUDE,
  });

  let formatted = raw.map(formatAssistantProduct);

  // Double-check effective price boundaries because discounted vs regular price can overlap.
  if (maxPriceUsd !== null && Number.isFinite(Number(maxPriceUsd)) && Number(maxPriceUsd) > 0) {
    const cap = Number(maxPriceUsd);
    formatted = formatted.filter((p) => p.effectivePrice <= cap);
  }
  if (minPriceUsd !== null && Number.isFinite(Number(minPriceUsd)) && Number(minPriceUsd) > 0) {
    const floor = Number(minPriceUsd);
    formatted = formatted.filter((p) => p.effectivePrice >= floor);
  }

  if (color && color.trim()) {
    const targetColor = color.trim().toLowerCase();
    formatted = formatted.filter((p) => {
      const hasColorTag = p.colors.some((c) => c.toLowerCase().includes(targetColor));
      return hasColorTag || productSearchText(p).includes(targetColor);
    });
  }

  if (sort === 'price_asc') {
    formatted.sort((a, b) => a.effectivePrice - b.effectivePrice);
  } else if (sort === 'price_desc') {
    formatted.sort((a, b) => b.effectivePrice - a.effectivePrice);
  }

  return formatted.slice(0, safeLimit);
}

function scoreRoomCandidate(product, room, slotSlug, styleKeywords) {
  const haystack = productSearchText(product);
  let score = Number(product.avgRating || 0) * 2 + (product.isBestSeller ? 2.5 : 0);

  if (room === 'dining') {
    if (slotSlug === 'tables' && /dining|سفرة|طعام/.test(haystack)) score += 6;
    if (slotSlug === 'chairs' && /dining|طعام/.test(haystack)) score += 5;
    if (slotSlug === 'lighting' && /chandelier|pendant|ثريا|معلق/.test(haystack)) score += 3;
  } else if (room === 'office') {
    if (slotSlug === 'tables' && /desk|office|study|مكتب/.test(haystack)) score += 7;
    if (slotSlug === 'chairs' && /office|ergonomic|task|swivel|leather|مكتب/.test(haystack)) score += 6;
    if (slotSlug === 'lighting' && /desk|task|table lamp|مكتب/.test(haystack)) score += 4;
  } else if (room === 'living') {
    if (slotSlug === 'tables' && /coffee|side|console|قهوة|جانبية/.test(haystack)) score += 6;
    if (slotSlug === 'sofas-couches' && product.isBestSeller) score += 2;
  } else if (room === 'bedroom') {
    if (slotSlug === 'lighting' && /table|sconce|bedside|طاولة|جانبي/.test(haystack)) score += 3;
  }

  for (const kw of styleKeywords) {
    if (kw && haystack.includes(String(kw).toLowerCase())) {
      score += 3;
    }
  }

  return score;
}

export async function buildRoomBundle({ room = 'living', maxBudgetUsd = null, styleKeywords = [] } = {}) {
  const blueprint = ROOM_BLUEPRINTS[room] || ROOM_BLUEPRINTS.living;
  const allSlots = [...blueprint.coreSlots, blueprint.bonusSlot].filter(Boolean);

  const rawProducts = await prisma.product.findMany({
    where: {
      isActive: true,
      stock: { gt: 0 },
      category: { slug: { in: allSlots } },
    },
    include: PRODUCT_INCLUDE,
  });

  const formattedBySlot = new Map();
  for (const slot of allSlots) {
    const candidates = rawProducts
      .filter((p) => p.category?.slug === slot)
      .map((p) => {
        const formatted = formatAssistantProduct(p);
        return {
          ...formatted,
          _score: scoreRoomCandidate(p, blueprint.room, slot, styleKeywords),
        };
      });
    formattedBySlot.set(slot, candidates);
  }

  const budget = maxBudgetUsd && Number(maxBudgetUsd) > 0 ? Number(maxBudgetUsd) : null;
  let chosen = [];
  let withinBudget = true;

  if (!budget) {
    for (const slot of allSlots) {
      const list = [...(formattedBySlot.get(slot) || [])].sort((a, b) => b._score - a._score);
      if (list[0]) chosen.push(list[0]);
    }
  } else {
    // 1. Start with the most affordable item in each core slot.
    const corePicks = new Map();
    for (const slot of blueprint.coreSlots) {
      const byPrice = [...(formattedBySlot.get(slot) || [])].sort(
        (a, b) => a.effectivePrice - b.effectivePrice
      );
      if (byPrice[0]) corePicks.set(slot, byPrice[0]);
    }

    const totalOf = (items) =>
      roundMoney(items.reduce((sum, item) => sum + Number(item.effectivePrice || 0), 0));

    let current = blueprint.coreSlots.map((s) => corePicks.get(s)).filter(Boolean);

    if (totalOf(current) > budget) {
      // Try best 2-piece subset that fits within budget.
      const pairs = [];
      for (let i = 0; i < blueprint.coreSlots.length; i++) {
        for (let j = i + 1; j < blueprint.coreSlots.length; j++) {
          const sA = blueprint.coreSlots[i];
          const sB = blueprint.coreSlots[j];
          const listA = [...(formattedBySlot.get(sA) || [])].sort(
            (a, b) => a.effectivePrice - b.effectivePrice
          );
          const listB = [...(formattedBySlot.get(sB) || [])].sort(
            (a, b) => a.effectivePrice - b.effectivePrice
          );
          for (const itemA of listA) {
            for (const itemB of listB) {
              const sum = itemA.effectivePrice + itemB.effectivePrice;
              if (sum <= budget) {
                pairs.push({
                  items: [itemA, itemB],
                  score: itemA._score + itemB._score,
                  sum,
                });
              }
            }
          }
        }
      }

      if (pairs.length > 0) {
        pairs.sort((a, b) => b.score - a.score || b.sum - a.sum);
        chosen = pairs[0].items;
      } else {
        withinBudget = false;
        chosen = current
          .sort((a, b) => a.effectivePrice - b.effectivePrice)
          .slice(0, 2);
      }
    } else {
      // 2. Greedily upgrade core slots to higher-scoring pieces while respecting budget.
      let upgraded = true;
      while (upgraded) {
        upgraded = false;
        for (const slot of blueprint.coreSlots) {
          const currentItem = corePicks.get(slot);
          if (!currentItem) continue;
          const restTotal = totalOf(
            blueprint.coreSlots
              .filter((s) => s !== slot)
              .map((s) => corePicks.get(s))
              .filter(Boolean)
          );
          const remaining = budget - restTotal;
          const better = (formattedBySlot.get(slot) || [])
            .filter(
              (c) =>
                c.id !== currentItem.id &&
                c.effectivePrice <= remaining &&
                c._score > currentItem._score
            )
            .sort((a, b) => b._score - a._score);
          if (better[0]) {
            corePicks.set(slot, better[0]);
            upgraded = true;
          }
        }
      }

      chosen = blueprint.coreSlots.map((s) => corePicks.get(s)).filter(Boolean);

      // 3. Add a bonus piece if budget still has room.
      if (blueprint.bonusSlot) {
        const remaining = budget - totalOf(chosen);
        const bonus = (formattedBySlot.get(blueprint.bonusSlot) || [])
          .filter((c) => c.effectivePrice <= remaining)
          .sort((a, b) => b._score - a._score);
        if (bonus[0]) {
          chosen.push(bonus[0]);
        }
      }
    }
  }

  const cleanItems = chosen.map((item) => {
    const clean = { ...item };
    delete clean._score;
    return clean;
  });
  const totalUsd = roundMoney(
    cleanItems.reduce((sum, item) => sum + Number(item.effectivePrice || 0), 0)
  );

  return {
    room: blueprint.room,
    titleEn: blueprint.titleEn,
    titleAr: blueprint.titleAr,
    items: cleanItems,
    totalUsd,
    budgetUsd: budget ? roundMoney(budget) : null,
    withinBudget,
  };
}

export async function listCatalogCategories() {
  return prisma.category.findMany({
    orderBy: { sortOrder: 'asc' },
    select: {
      id: true,
      slug: true,
      name: true,
      nameAr: true,
      _count: { select: { products: true } },
    },
  });
}
