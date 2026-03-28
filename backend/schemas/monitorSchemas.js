const { z } = require('zod');

const createMonitorSchema = z.object({
  body: z.object({
    name: z.string({ required_error: 'Monitor name is required' }).trim().min(1, 'Monitor name is required'),
    url: z.string({ required_error: 'URL is required' }).trim().min(1, 'URL is required').regex(/^https?:\/\/.+/, 'URL must start with http:// or https://'),
    interval: z.coerce.number().int().min(1, 'Interval must be between 1 and 60 minutes').max(60, 'Interval must be between 1 and 60 minutes').optional().default(5),
    notifyEmail: z.union([z.string().email(), z.literal('')]).optional().transform(e => e === '' ? undefined : e),
  }),
});

module.exports = { createMonitorSchema };
