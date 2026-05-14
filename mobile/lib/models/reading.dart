class Reading {
  final String id;
  final double soilMoisture;
  final double temperature;
  final double humidity;
  final double lightIntensity;
  final double nitrogen;
  final double phosphorus;
  final double potassium;
  final DateTime recordedAt;

  const Reading({
    required this.id,
    required this.soilMoisture,
    required this.temperature,
    required this.humidity,
    required this.lightIntensity,
    required this.nitrogen,
    required this.phosphorus,
    required this.potassium,
    required this.recordedAt,
  });

  factory Reading.fromJson(Map<String, dynamic> j) => Reading(
        id: j['id'] as String,
        soilMoisture: (j['soilMoisture'] as num).toDouble(),
        temperature: (j['temperature'] as num).toDouble(),
        humidity: (j['humidity'] as num).toDouble(),
        lightIntensity: (j['lightIntensity'] as num).toDouble(),
        nitrogen: (j['nitrogen'] as num).toDouble(),
        phosphorus: (j['phosphorus'] as num).toDouble(),
        potassium: (j['potassium'] as num).toDouble(),
        recordedAt: DateTime.parse(j['recordedAt'] as String),
      );
}
