import { generateText, isStepCount, tool } from 'ai';
import { z } from 'zod';
import { env } from '../config/env.js';
import { formatInCurrency, resolveCurrency } from '../utils/currency.js';
import { roundMoney } from '../utils/pricing.js';
import {
  buildRoomBundle,
  listCatalogCategories,
  searchCatalogProducts,
} from './assistantCatalog.service.js';

const CATEGORY_PATTERNS = [
  { slug: 'sofas-couches', re: /\b(sofa|sofas|couch|couches|sectional|loveseat|daybed)\b|كنب|كنبة|أريكة|أرائك|صالون/i },
  { slug: 'chairs', re: /\b(chair|chairs|armchair|lounge chair|stool|seating)\b|كرسي|كراسي|مقعد/i },
  { slug: 'tables', re: /\b(table|tables|desk|desks|coffee table|dining table|side table|console)\b|طاولة|طاولات|مكتب|سفرة/i },
  { slug: 'beds-mattresses', re: /\b(bed|beds|mattress|mattresses|headboard|bedframe)\b|سرير|أسرة|مرتبة|مراتب/i },
  { slug: 'wardrobes', re: /\b(wardrobe|wardrobes|armoire|closet|closets|dresser)\b|خزانة|خزائن|دولاب|دواليب/i },
  { slug: 'lighting', re: /\b(light|lights|lighting|lamp|lamps|pendant|chandelier|sconce)\b|إضاءة|اضاءة|مصباح|مصابيح|أباجورة|ثريا|نجفة/i },
  { slug: 'storage', re: /\b(storage|credenza|cabinet|cabinets|shelf|shelves|shelving|bookcase|sideboard|bench)\b|تخزين|خزانه|بوفيه|أرفف|رفوف|مكتبة/i },
  { slug: 'home-decor', re: /\b(decor|rug|rugs|vase|vases|mirror|mirrors|throw|throws|cushion|pillow|accent)\b|ديكور|سجادة|سجاد|مزهرية|مرآة|مرايا|وسادة|إكسسوارات/i },
];

const MATERIAL_SYNONYMS = [
  { value: 'walnut', re: /\bwalnut\b|جوز/i },
  { value: 'oak', re: /\boak\b|بلوط/i },
  { value: 'linen', re: /\blinen\b|كتان/i },
  { value: 'velvet', re: /\bvelvet\b|مخمل|قطيفة/i },
  { value: 'leather', re: /\bleather\b|جلد/i },
  { value: 'bouclé', re: /\bboucl[eé]\b|بوكل[يه]?/i },
  { value: 'brass', re: /\bbrass\b|نحاس/i },
  { value: 'marble', re: /\bmarble\b|رخام/i },
  { value: 'travertine', re: /\btravertine\b|ترافرتين/i },
  { value: 'wool', re: /\bwool\b|صوف/i },
  { value: 'ash', re: /\bash\b|خشب الدردار/i },
  { value: 'teak', re: /\bteak\b|خشب الساج/i },
];

const COLOR_SYNONYMS = [
  { value: 'ivory', re: /\bivory\b|عاجي/i },
  { value: 'beige', re: /\bbeige\b|بيج/i },
  { value: 'sand', re: /\bsand(stone)?\b|رملي/i },
  { value: 'white', re: /\bwhite\b|أبيض|ابيض/i },
  { value: 'black', re: /\bblack\b|أسود|اسود/i },
  { value: 'charcoal', re: /\bcharcoal\b|فحمي/i },
  { value: 'sage', re: /\bsage\b|مريمية/i },
  { value: 'green', re: /\bgreen\b|أخضر|اخضر/i },
  { value: 'cognac', re: /\bcognac\b|كونياك/i },
  { value: 'brown', re: /\bbrown\b|بني/i },
  { value: 'grey', re: /\bgr[ae]y\b|رمادي/i },
  { value: 'terracotta', re: /\bterracotta\b|تيراكوتا/i },
  { value: 'oatmeal', re: /\boatmeal\b|شوفان/i },
];

const ROOM_PATTERNS = [
  { room: 'living', re: /\b(living\s*room|lounge|salon|sitting\s*room)\b|غرفة\s*(?:ال)?معيشة|صالون|غرفة\s*(?:ال)?جلوس|مجلس/i },
  { room: 'bedroom', re: /\b(bedroom|master\s*suite|guest\s*room)\b|غرفة\s*(?:ال)?نوم/i },
  { room: 'dining', re: /\b(dining\s*room|dining\s*area)\b|غرفة\s*(?:ال)?طعام|سفرة/i },
  { room: 'office', re: /\b(home\s*office|office|study|workspace)\b|مكتب|غرفة\s*(?:ال)?عمل/i },
  { room: 'entryway', re: /\b(entryway|foyer|hallway)\b|مدخل/i },
];

const BUNDLE_INTENT_RE =
  /\b(furnish|bundle|room\s*set|complete\s*(?:room|set|look)|full\s*room|decorate\s*my|set\s*up|setup|outfit\s*(?:a|my))\b|تأثيث|تجهيز|طقم|غرفة\s*كاملة|أثث|اثث|جهز|نسق\s*لي\s*غرفة/i;

const GREETING_RE =
  /^\s*(hi|hello|hey|good\s*(morning|afternoon|evening)|مرحبا|مرحبًا|أهلا|أهلاً|اهلا|السلام\s*عليكم|هاي)\b[!?.،\s]*$/i;

const STYLE_WORDS = [
  'modern',
  'minimalist',
  'cozy',
  'warm',
  'nordic',
  'scandinavian',
  'walnut',
  'oak',
  'linen',
  'velvet',
  'leather',
  'boucle',
  'brass',
  'dining',
  'coffee',
  'desk',
];

export function normalizeDigits(input) {
  return String(input || '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/٫/g, '.')
    .replace(/٬/g, '');
}

export function detectReplyLanguage(text, fallback = 'en') {
  const sample = String(text || '');
  if (/[\u0600-\u06FF]/.test(sample)) return 'ar';
  if (/[A-Za-z]/.test(sample)) return 'en';
  return fallback === 'ar' ? 'ar' : 'en';
}

function detectCurrencyToken(snippet) {
  if (!snippet) return null;
  if (/sar|ريال|ر\.س/i.test(snippet)) return 'SAR';
  if (/egp|جنيه|ج\.م/i.test(snippet)) return 'EGP';
  if (/usd|\$|دولار/i.test(snippet)) return 'USD';
  return null;
}

function extractBudget(normalizedText, activeCurrencyCode = 'USD') {
  const patterns = [
    /(?:under|below|less\s*than|up\s*to|max(?:imum)?|within|budget(?:\s*of)?|for)\s*(?:\$|USD|EGP|SAR|ريال|جنيه|دولار)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k\b|USD|EGP|SAR|ريال|جنيه|دولار|\$)?/i,
    /(?:أقل\s*من|تحت|بميزانية|بحد\s*أقصى|لا\s*يتجاوز|في\s*حدود|حوالي)\s*(?:\$|USD|EGP|SAR|ريال|جنيه|دولار)?\s*(\d[\d,]*(?:\.\d+)?)\s*(ألف|الف|USD|EGP|SAR|ريال|جنيه|دولار|\$)?/i,
    /(?:\$|USD|EGP|SAR)\s*(\d[\d,]*(?:\.\d+)?)\b/i,
    /(\d[\d,]*(?:\.\d+)?)\s*(USD|EGP|SAR|ريال|جنيه|دولار|\$)/i,
  ];

  for (const re of patterns) {
    const match = normalizedText.match(re);
    if (!match) continue;
    let amount = Number(String(match[1]).replace(/,/g, ''));
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const suffix = match[2] || '';
    if (/^k$/i.test(suffix) || suffix === 'ألف' || suffix === 'الف') {
      amount *= 1000;
    }
    const detectedCurrency = detectCurrencyToken(match[0]) || activeCurrencyCode;
    return {
      budgetAmount: amount,
      budgetCurrencyCode: detectedCurrency,
    };
  }

  return { budgetAmount: null, budgetCurrencyCode: activeCurrencyCode };
}

export function parseShopperQuery(rawText, activeCurrencyCode = 'USD') {
  const normalized = normalizeDigits(rawText).trim();
  const isGreeting = GREETING_RE.test(normalized);

  const categoryMatch = CATEGORY_PATTERNS.find((c) => c.re.test(normalized));
  const materialMatch = MATERIAL_SYNONYMS.find((m) => m.re.test(normalized));
  const colorMatch = COLOR_SYNONYMS.find((c) => c.re.test(normalized));
  const roomMatch = ROOM_PATTERNS.find((r) => r.re.test(normalized));
  const { budgetAmount, budgetCurrencyCode } = extractBudget(normalized, activeCurrencyCode);

  let sort = 'popularity';
  if (/\b(cheap(?:er|est)?|affordable|budget-friendly|lowest)\b|أرخص|ارخص|اقتصادي/i.test(normalized)) {
    sort = 'price_asc';
  } else if (/\b(luxury|premium|high-end|most\s*expensive)\b|فاخر|فخم|أغلى/i.test(normalized)) {
    sort = 'price_desc';
  } else if (/\b(new(?:est)?|latest|just\s*landed|recent)\b|جديد|أحدث|وصلنا\s*حديثا/i.test(normalized)) {
    sort = 'newest';
  } else if (/\b(top\s*rated|best\s*rated|highest\s*rated)\b|الأعلى\s*تقييما/i.test(normalized)) {
    sort = 'rating';
  }

  const isBundleRequest = BUNDLE_INTENT_RE.test(normalized);

  const extraKeywords = [];
  const lower = normalized.toLowerCase();
  for (const word of STYLE_WORDS) {
    if (lower.includes(word)) extraKeywords.push(word);
  }
  if (/طعام|سفرة/i.test(normalized)) extraKeywords.push('dining');
  if (/قهوة/i.test(normalized)) extraKeywords.push('coffee');
  if (/مكتب/i.test(normalized)) extraKeywords.push('desk');

  return {
    normalized,
    isGreeting,
    isBundleRequest,
    room: roomMatch?.room || (isBundleRequest ? 'living' : null),
    categorySlug: categoryMatch?.slug || '',
    material: materialMatch?.value || '',
    color: colorMatch?.value || '',
    budgetAmount,
    budgetCurrencyCode,
    sort,
    styleKeywords: [...new Set(extraKeywords)],
  };
}

function buildSuggestions(lang, currency, activeRoom = null) {
  const sofaCap = formatInCurrency(2000, currency);
  const livingCap = formatInCurrency(5000, currency);
  const bedroomCap = formatInCurrency(6000, currency);

  if (lang === 'ar') {
    if (activeRoom === 'living') {
      return [
        `جهز لي غرفة نوم بميزانية ${bedroomCap}`,
        'أفضل الإضاءة الأكثر مبيعًا',
        'طاولات طعام من خشب الجوز',
      ];
    }
    return [
      `جهز لي غرفة معيشة كاملة بميزانية ${livingCap}`,
      `كنب مريح بأقل من ${sofaCap}`,
      'أفضل الإضاءة الحديثة',
    ];
  }

  if (activeRoom === 'living') {
    return [
      `Furnish my bedroom under ${bedroomCap}`,
      'Best-selling lighting',
      'Solid walnut dining tables',
    ];
  }
  return [
    `Furnish my living room under ${livingCap}`,
    `Cozy sofas under ${sofaCap}`,
    'Best-selling lighting',
  ];
}

function buildSearchFallbackCopy({ lang, products, parsed, budgetFormatted, relaxed }) {
  if (products.length === 0) {
    return lang === 'ar'
      ? 'لم أجد قطعًا مطابقة تمامًا لهذا الوصف في الكتالوج الحالي. جرّب توسيع الميزانية أو السؤال عن قسم مثل الكنب أو الطاولات أو الإضاءة.'
      : "I couldn't find an exact match in our current stock. Try broadening your budget or asking for a category like sofas, tables, or lighting.";
  }

  const first = products[0];
  const topName = lang === 'ar' ? first.nameAr || first.name : first.name;

  if (lang === 'ar') {
    const budgetNote = budgetFormatted ? ` ضمن ميزانية ${budgetFormatted}` : '';
    const relaxNote = relaxed
      ? 'لم يتطابق كل تفصيل بالكامل، لذا اخترت لك أقرب القطع المناسبة من تشكيلة فورنوفا:\n'
      : '';
    return `${relaxNote}إليك ${products.length} ترشيحات مختارة من كتالوج فورنوفا${budgetNote}، وتبرز منها «${topName}» لتوازنها بين الخامة المتينة والتصميم الهادئ.`;
  }

  const budgetNote = budgetFormatted ? ` within ${budgetFormatted}` : '';
  const relaxNote = relaxed
    ? "Nothing matched every exact filter, so here are the closest curated pieces from Furnova:\n"
    : '';
  const categoryLabel = parsed.categorySlug
    ? parsed.categorySlug.replace('-', ' & ')
    : 'curated';
  return `${relaxNote}Here are ${products.length} ${categoryLabel} recommendations${budgetNote}. Highlights include the ${topName}, chosen for its craftsmanship and proportions.`;
}

async function runSmartCatalogFallback({ messages, replyLang, currency }) {
  const userMessages = messages.filter((m) => m.role === 'user');
  const latestText = userMessages[userMessages.length - 1]?.content || '';
  const prevUserText = userMessages.length > 1 ? userMessages[userMessages.length - 2].content : '';

  let parsed = parseShopperQuery(latestText, currency.code);

  // Merge context from previous user message when the latest message is a short follow-up like "cheaper" or "under 5000".
  if (
    prevUserText &&
    parsed.normalized.length < 45 &&
    !parsed.categorySlug &&
    !parsed.isBundleRequest &&
    !parsed.isGreeting
  ) {
    const prevParsed = parseShopperQuery(prevUserText, currency.code);
    parsed = {
      ...parsed,
      categorySlug: parsed.categorySlug || prevParsed.categorySlug,
      isBundleRequest: parsed.isBundleRequest || prevParsed.isBundleRequest,
      room: parsed.room || prevParsed.room,
      material: parsed.material || prevParsed.material,
    };
  }

  if (parsed.isGreeting) {
    const highlights = await searchCatalogProducts({ sort: 'popularity', limit: 3 });
    const reply =
      replyLang === 'ar'
        ? 'أهلًا بك في فورنوفا! أنا مستشارك للتصميم الداخلي والأثاث. أخبرني بالغرفة أو الخامة أو الميزانية التي تبحث عنها — أو اطلب تنسيق غرفة كاملة — وسأرشّح لك أنسب القطع المتوفرة فورًا.'
        : "Welcome to Furnova! I'm your interior shopping stylist. Tell me the room, material, color, or budget you have in mind — or ask me to furnish a complete room — and I'll curate pieces straight from our catalog.";
    return {
      reply,
      products: highlights,
      bundle: null,
      suggestions: buildSuggestions(replyLang, currency),
      mode: 'catalog-fallback',
    };
  }

  // Resolve budget amount using either the currency mentioned in text or the active shopper currency.
  let maxBudgetUsd = null;
  let budgetDisplay = null;
  if (parsed.budgetAmount) {
    const budgetCurrency =
      parsed.budgetCurrencyCode !== currency.code
        ? await resolveCurrency(parsed.budgetCurrencyCode)
        : currency;
    maxBudgetUsd = roundMoney(parsed.budgetAmount / Number(budgetCurrency.rate || 1));
    budgetDisplay = formatInCurrency(maxBudgetUsd, currency);
  }

  if (parsed.isBundleRequest) {
    const bundle = await buildRoomBundle({
      room: parsed.room || 'living',
      maxBudgetUsd,
      styleKeywords: parsed.styleKeywords,
    });
    const bundleTotalDisplay = formatInCurrency(bundle.totalUsd, currency);
    const title = replyLang === 'ar' ? bundle.titleAr : bundle.titleEn;

    let reply;
    if (replyLang === 'ar') {
      reply = bundle.withinBudget
        ? `أعددت لك «${title}» المكوّن من ${bundle.items.length} قطع متناسقة بإجمالي ${bundleTotalDisplay}${budgetDisplay ? ` (ضمن ميزانيتك ${budgetDisplay})` : ''}. يمكنك إضافة الطقم كاملًا للسلة بضغطة واحدة أو استعراض كل قطعة أدناه.`
        : `أقرب تنسيق اقتصادي لـ «${title}» المتاح حاليًا يضم ${bundle.items.length} قطع بإجمالي ${bundleTotalDisplay}، وهو أعلى قليلًا من ميزانية ${budgetDisplay}. إليك التفاصيل لتختار ما يناسبك:`;
    } else {
      reply = bundle.withinBudget
        ? `I curated a ${bundle.items.length}-piece ${title} totaling ${bundleTotalDisplay}${budgetDisplay ? ` (within your ${budgetDisplay} budget)` : ''}. The materials and proportions balance seamlessly — add the full set or individual pieces below.`
        : `Our closest affordable ${title} combination totals ${bundleTotalDisplay} across ${bundle.items.length} pieces, which sits slightly above ${budgetDisplay}. Here are the best-matched pieces available now:`;
    }

    return {
      reply,
      products: [],
      bundle,
      suggestions: buildSuggestions(replyLang, currency, bundle.room),
      mode: 'catalog-fallback',
    };
  }

  // Standard catalog search with graceful relaxation if strict filters return empty.
  const searchQueryTerm =
    !parsed.categorySlug && !parsed.material && !parsed.color
      ? parsed.normalized.replace(/show me|recommend|looking for|under|below|\d+|usd|egp|sar|أريد|ابحث عن|أقل من/gi, '').trim()
      : '';

  let products = await searchCatalogProducts({
    query: searchQueryTerm,
    categorySlug: parsed.categorySlug,
    material: parsed.material,
    color: parsed.color,
    maxPriceUsd: maxBudgetUsd,
    sort: parsed.sort,
    limit: 4,
  });

  let relaxed = false;
  if (products.length === 0 && (parsed.material || parsed.color || searchQueryTerm)) {
    relaxed = true;
    products = await searchCatalogProducts({
      categorySlug: parsed.categorySlug,
      maxPriceUsd: maxBudgetUsd,
      sort: parsed.sort,
      limit: 4,
    });
  }

  if (products.length === 0 && maxBudgetUsd) {
    relaxed = true;
    products = await searchCatalogProducts({
      categorySlug: parsed.categorySlug,
      sort: 'price_asc',
      limit: 4,
    });
  }

  return {
    reply: buildSearchFallbackCopy({
      lang: replyLang,
      products,
      parsed,
      budgetFormatted: budgetDisplay,
      relaxed,
    }),
    products,
    bundle: null,
    suggestions: buildSuggestions(replyLang, currency),
    mode: 'catalog-fallback',
  };
}

export async function generateAssistantReply({
  messages,
  locale = 'en',
  currencyCode = 'USD',
}) {
  const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
  const replyLang = detectReplyLanguage(lastUserMsg?.content || '', locale);
  const currency = await resolveCurrency(currencyCode);

  const hasGatewayAuth = Boolean(env.aiGatewayApiKey || env.vercelOidcToken);
  if (!hasGatewayAuth || env.nodeEnv === 'test') {
    return runSmartCatalogFallback({ messages, replyLang, currency });
  }

  const collectedProducts = new Map();
  let collectedBundle = null;
  const rate = Number(currency.rate || 1);

  try {
    const tools = {
      searchProducts: tool({
        description:
          'Search Furnova live furniture catalog by keyword, category slug, material, color, or price range in the shopper currency.',
        inputSchema: z.object({
          query: z.string().optional().describe('Keywords e.g. dining walnut ergonomic boucle'),
          categorySlug: z
            .enum([
              'sofas-couches',
              'chairs',
              'tables',
              'beds-mattresses',
              'wardrobes',
              'lighting',
              'storage',
              'home-decor',
            ])
            .optional(),
          material: z.string().optional().describe('Material e.g. oak, walnut, linen, velvet, leather, brass'),
          color: z.string().optional().describe('Color e.g. ivory, sand, charcoal, cognac, sage'),
          maxPriceInUserCurrency: z.number().positive().optional(),
          minPriceInUserCurrency: z.number().positive().optional(),
          sort: z.enum(['popularity', 'price_asc', 'price_desc', 'rating', 'newest']).optional(),
          limit: z.number().int().min(1).max(6).optional(),
        }),
        execute: async ({
          query,
          categorySlug,
          material,
          color,
          maxPriceInUserCurrency,
          minPriceInUserCurrency,
          sort,
          limit,
        }) => {
          const maxPriceUsd = maxPriceInUserCurrency ? roundMoney(maxPriceInUserCurrency / rate) : null;
          const minPriceUsd = minPriceInUserCurrency ? roundMoney(minPriceInUserCurrency / rate) : null;
          const items = await searchCatalogProducts({
            query,
            categorySlug,
            material,
            color,
            maxPriceUsd,
            minPriceUsd,
            sort,
            limit: limit || 4,
          });
          for (const item of items) {
            collectedProducts.set(item.id, item);
          }
          return items.map((item) => ({
            id: item.id,
            slug: item.slug,
            name: replyLang === 'ar' ? item.nameAr || item.name : item.name,
            category: replyLang === 'ar' ? item.category?.nameAr || item.category?.name : item.category?.name,
            brand: item.brand?.name,
            material: item.material,
            colors: item.colors,
            priceFormatted: formatInCurrency(item.effectivePrice, currency),
            stock: item.stock,
            rating: item.avgRating,
          }));
        },
      }),
      buildRoomBundle: tool({
        description:
          'Curate a coordinated multi-piece room furniture bundle (living, bedroom, dining, office, entryway) optimized within an optional budget.',
        inputSchema: z.object({
          room: z.enum(['living', 'bedroom', 'dining', 'office', 'entryway']),
          maxBudgetInUserCurrency: z.number().positive().optional(),
          styleKeywords: z.array(z.string()).optional(),
        }),
        execute: async ({ room, maxBudgetInUserCurrency, styleKeywords }) => {
          const maxBudgetUsd = maxBudgetInUserCurrency
            ? roundMoney(maxBudgetInUserCurrency / rate)
            : null;
          const bundle = await buildRoomBundle({
            room,
            maxBudgetUsd,
            styleKeywords: styleKeywords || [],
          });
          collectedBundle = bundle;
          return {
            title: replyLang === 'ar' ? bundle.titleAr : bundle.titleEn,
            withinBudget: bundle.withinBudget,
            totalFormatted: formatInCurrency(bundle.totalUsd, currency),
            items: bundle.items.map((item) => ({
              name: replyLang === 'ar' ? item.nameAr || item.name : item.name,
              category: replyLang === 'ar' ? item.category?.nameAr || item.category?.name : item.category?.name,
              priceFormatted: formatInCurrency(item.effectivePrice, currency),
            })),
          };
        },
      }),
      listCategories: tool({
        description: 'List Furnova catalog categories and product counts.',
        inputSchema: z.object({}),
        execute: async () => {
          const cats = await listCatalogCategories();
          return cats.map((c) => ({
            slug: c.slug,
            name: replyLang === 'ar' ? c.nameAr || c.name : c.name,
            productCount: c._count.products,
          }));
        },
      }),
    };

    const system = [
      'You are Furnova’s Interior Design & Shopping Stylist — warm, concise, tasteful, and practical.',
      `Respond strictly in ${replyLang === 'ar' ? 'Arabic' : 'English'}.`,
      `The shopper’s active currency is ${currency.code} (1 USD = ${rate} ${currency.code}). Always quote prices in ${currency.code}.`,
      'Always use searchProducts or buildRoomBundle to ground every recommendation in real stock. Never invent product names, prices, or SKUs.',
      'For complete room furnishing requests (e.g. furnish my living room / bedroom / dining / office), call buildRoomBundle.',
      'Keep replies concise (2–4 sentences of interior styling advice explaining why the pieces fit). Do NOT paste image URLs or long bullet lists because interactive product & bundle cards render automatically below your message.',
    ].join('\n');

    const { text } = await generateText({
      model: env.aiGatewayModel,
      system,
      messages: messages.slice(-12),
      tools,
      stopWhen: isStepCount(4),
    });

    return {
      reply: text.trim(),
      products: collectedBundle ? [] : Array.from(collectedProducts.values()).slice(0, 4),
      bundle: collectedBundle,
      suggestions: buildSuggestions(replyLang, currency, collectedBundle?.room),
      mode: 'ai-gateway',
    };
  } catch (err) {
    console.warn('[Assistant] AI Gateway unavailable, falling back to Smart Catalog Assistant:', err.message);
    return runSmartCatalogFallback({ messages, replyLang, currency });
  }
}
