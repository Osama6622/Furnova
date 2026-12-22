import { asyncHandler } from '../utils/asyncHandler.js';
import { generateAssistantReply } from '../services/assistant.service.js';

export const chatWithAssistant = asyncHandler(async (req, res) => {
  const { messages, locale, currency } = req.body;
  const result = await generateAssistantReply({
    messages,
    locale: locale || req.lang || 'en',
    currencyCode: currency || req.headers['x-currency'] || 'USD',
  });

  res.json({
    success: true,
    data: result,
  });
});
