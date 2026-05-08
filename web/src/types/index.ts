export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: 'ADMIN' | 'FARMER';
  createdAt: string;
}

export interface Crop {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  moistureMin: number; moistureMax: number;
  tempMin: number; tempMax: number;
  humidityMin: number; humidityMax: number;
  lightMin: number; lightMax: number;
  nitrogenOptimal: number;
  phosphorusOptimal: number;
  potassiumOptimal: number;
}

export interface Device {
  id: string;
  deviceId: string;
  name: string;
  status: 'ONLINE' | 'OFFLINE' | 'MAINTENANCE';
  lastSeen: string | null;
}

export interface Plot {
  id: string;
  name: string;
  location: string | null;
  areaSqm: number | null;
  userId: string;
  cropId: string | null;
  crop: Pick<Crop, 'id' | 'name' | 'imageUrl'> | null;
  device: Device | null;
  createdAt: string;
}

export interface MonitoringLog {
  id: string;
  plotId: string;
  deviceId: string;
  soilMoisture: number;
  temperature: number;
  humidity: number;
  lightIntensity: number;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  recordedAt: string;
}

export interface Alert {
  id: string;
  type: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  message: string;
  isRead: boolean;
  plotId: string;
  createdAt: string;
}
