import { z } from 'zod';

export const readingSchema = z.object({
  deviceId: z.string().min(1),
  soilMoisture: z.number().min(0).max(100),
  temperature: z.number().min(-40).max(80),
  humidity: z.number().min(0).max(100),
  lightIntensity: z.number().min(0),
  nitrogen: z.number().min(0),
  phosphorus: z.number().min(0),
  potassium: z.number().min(0),
});

export type ReadingInput = z.infer<typeof readingSchema>;
