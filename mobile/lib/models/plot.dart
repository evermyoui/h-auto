class PlotCrop {
  final String id;
  final String name;

  const PlotCrop({required this.id, required this.name});

  factory PlotCrop.fromJson(Map<String, dynamic> j) =>
      PlotCrop(id: j['id'] as String, name: j['name'] as String);
}

class PlotDevice {
  final String deviceId;
  final String name;
  final String status;

  const PlotDevice({
    required this.deviceId,
    required this.name,
    required this.status,
  });

  bool get isOnline => status == 'ONLINE';

  factory PlotDevice.fromJson(Map<String, dynamic> j) => PlotDevice(
        deviceId: j['deviceId'] as String,
        name: j['name'] as String,
        status: j['status'] as String,
      );
}

class Plot {
  final String id;
  final String name;
  final String? location;
  final double? areaSqm;
  final PlotCrop? crop;
  final PlotDevice? device;

  const Plot({
    required this.id,
    required this.name,
    this.location,
    this.areaSqm,
    this.crop,
    this.device,
  });

  factory Plot.fromJson(Map<String, dynamic> j) => Plot(
        id: j['id'] as String,
        name: j['name'] as String,
        location: j['location'] as String?,
        areaSqm: (j['areaSqm'] as num?)?.toDouble(),
        crop: j['crop'] != null
            ? PlotCrop.fromJson(j['crop'] as Map<String, dynamic>)
            : null,
        device: j['device'] != null
            ? PlotDevice.fromJson(j['device'] as Map<String, dynamic>)
            : null,
      );
}
