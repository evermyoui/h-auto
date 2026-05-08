import { z } from 'zod';

const rangeField = (min: number, max: number) =>
  z.object({
    min: z.number().min(min).max(max),
    max: z.number().min(min).max(max),
  }).refine((v) => v.min <= v.max, { message: 'min must be ≤ max' });

export const cropSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  imageUrl: z.string().url().optional(),
  moisture: rangeField(0, 100),
  temperature: rangeField(-10, 60),
  humidity: rangeField(0, 100),
  light: rangeField(0, 200000),
  nitrogenOptimal: z.number().min(0),
  phosphorusOptimal: z.number().min(0),
  potassiumOptimal: z.number().min(0),
});

export const cropUpdateSchema = cropSchema.partial();

export type CropInput = z.infer<typeof cropSchema>;
