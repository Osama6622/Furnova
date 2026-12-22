import { z } from 'zod';

export const assistantChatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1, 'Message cannot be empty').max(1200),
      })
    )
    .min(1)
    .max(20)
    .refine((items) => items[items.length - 1]?.role === 'user', {
      message: 'The latest message must come from the user.',
    }),
  locale: z.enum(['en', 'ar']).optional(),
  currency: z.string().trim().min(3).max(5).optional(),
});
