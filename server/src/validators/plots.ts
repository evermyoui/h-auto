import { z } from 'zod';

export const plotSchema = z.object({
  name: z.string().min(2).max(100),
  location: z.string().max(200).optional(),
  areaSqm: z.number().positive().optional(),
  cropId: z.string().uuid().optional(),
});

export const plotUpdateSchema = plotSchema.partial();

export const deviceSchema = z.object({
  deviceId: z.string().min(4).max(64),
  name: z.string().min(2).max(100),
});

export type PlotInput = z.infer<typeof plotSchema>;
