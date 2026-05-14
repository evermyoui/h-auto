'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Crop } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FlaskConical, Droplets, Thermometer, Sun, Wind } from 'lucide-react';

export default function CropsPage() {
  const [crops, setCrops] = useState<Crop[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/crops').then(({ data }) => setCrops(data.crops)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-5xl w-full space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FlaskConical className="h-6 w-6" /> Crops
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">Optimal growing conditions reference</p>
      </div>

      {loading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : crops.length === 0 ? (
        <p className="text-muted-foreground">No crops added yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {crops.map((crop) => (
            <Card key={crop.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">{crop.name}</CardTitle>
                {crop.description && (
                  <p className="text-sm text-muted-foreground">{crop.description}</p>
                )}
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <RangeRow icon={<Droplets className="h-4 w-4 text-blue-500" />}
                  label="Moisture" min={crop.moistureMin} max={crop.moistureMax} unit="%" />
                <RangeRow icon={<Thermometer className="h-4 w-4 text-orange-500" />}
                  label="Temperature" min={crop.tempMin} max={crop.tempMax} unit="°C" />
                <RangeRow icon={<Wind className="h-4 w-4 text-sky-500" />}
                  label="Humidity" min={crop.humidityMin} max={crop.humidityMax} unit="%" />
                <RangeRow icon={<Sun className="h-4 w-4 text-yellow-500" />}
                  label="Light" min={crop.lightMin} max={crop.lightMax} unit="lux" />
                <div className="flex gap-2 pt-1 flex-wrap">
                  <Badge variant="outline" className="text-green-700 border-green-300 bg-green-50">
                    N: {crop.nitrogenOptimal} mg/kg
                  </Badge>
                  <Badge variant="outline" className="text-purple-700 border-purple-300 bg-purple-50">
                    P: {crop.phosphorusOptimal} mg/kg
                  </Badge>
                  <Badge variant="outline" className="text-amber-700 border-amber-300 bg-amber-50">
                    K: {crop.potassiumOptimal} mg/kg
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function RangeRow({ icon, label, min, max, unit }: {
  icon: React.ReactNode; label: string; min: number; max: number; unit: string;
}) {
  return (
    <div className="flex items-center gap-2">
      {icon}
      <span className="text-muted-foreground w-24">{label}</span>
      <span className="font-medium">{min}–{max} {unit}</span>
    </div>
  );
}
