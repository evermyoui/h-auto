import 'dart:async';
import 'package:flutter/material.dart';
import '../models/plot.dart';
import '../models/reading.dart';
import '../services/api_service.dart';
import '../widgets/sensor_card.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  List<Plot> _plots = [];
  Plot? _selected;
  Reading? _reading;
  bool _loadingPlots = true;
  bool _loadingReading = false;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _loadPlots();
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _loadPlots() async {
    try {
      final plots = await ApiService.getPlots();
      setState(() {
        _plots = plots;
        _selected = plots.isNotEmpty ? plots.first : null;
        _loadingPlots = false;
      });
      if (_selected != null) {
        await _loadReading();
        _startAutoRefresh();
      }
    } catch (e) {
      setState(() => _loadingPlots = false);
      _showError('Could not load plots');
    }
  }

  Future<void> _loadReading() async {
    if (_selected == null) return;
    setState(() => _loadingReading = true);
    try {
      final r = await ApiService.getLatestReading(_selected!.id);
      if (mounted) setState(() => _reading = r);
    } catch (_) {
      _showError('Could not load readings');
    } finally {
      if (mounted) setState(() => _loadingReading = false);
    }
  }

  void _startAutoRefresh() {
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 30), (_) => _loadReading());
  }

  void _selectPlot(Plot p) {
    setState(() {
      _selected = p;
      _reading = null;
    });
    _loadReading();
    _startAutoRefresh();
  }

  void _showError(String msg) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text(msg)));
  }

  @override
  Widget build(BuildContext context) {
    if (_loadingPlots) {
      return const Center(child: CircularProgressIndicator());
    }

    if (_plots.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.terrain_outlined, size: 64, color: Colors.grey.shade300),
            const SizedBox(height: 12),
            const Text('No plots assigned yet.',
                style: TextStyle(color: Colors.grey)),
          ],
        ),
      );
    }

    final device = _selected?.device;

    return RefreshIndicator(
      onRefresh: _loadReading,
      child: CustomScrollView(
        slivers: [
          // ── App bar ──
          SliverAppBar(
            floating: true,
            title: _plots.length > 1
                ? DropdownButtonHideUnderline(
                    child: DropdownButton<Plot>(
                      value: _selected,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.bold,
                          ),
                      items: _plots
                          .map((p) => DropdownMenuItem(
                                value: p,
                                child: Text(p.name),
                              ))
                          .toList(),
                      onChanged: (p) {
                        if (p != null) _selectPlot(p);
                      },
                    ),
                  )
                : Text(_selected?.name ?? ''),
            actions: [
              if (device != null)
                Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: Chip(
                    avatar: Icon(
                      device.isOnline ? Icons.wifi : Icons.wifi_off,
                      size: 14,
                      color: device.isOnline ? Colors.green : Colors.grey,
                    ),
                    label: Text(
                      device.status,
                      style: TextStyle(
                        fontSize: 11,
                        color: device.isOnline ? Colors.green : Colors.grey,
                      ),
                    ),
                    padding: EdgeInsets.zero,
                    side: BorderSide(
                      color:
                          device.isOnline ? Colors.green.shade200 : Colors.grey.shade300,
                    ),
                  ),
                ),
            ],
          ),

          // ── Plot info ──
          if (_selected != null)
            SliverToBoxAdapter(
              child: Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                child: Wrap(
                  spacing: 12,
                  children: [
                    if (_selected!.crop != null)
                      _InfoChip(
                          icon: Icons.local_florist_outlined,
                          label: _selected!.crop!.name),
                    if (_selected!.location != null)
                      _InfoChip(
                          icon: Icons.place_outlined,
                          label: _selected!.location!),
                    if (_selected!.areaSqm != null)
                      _InfoChip(
                          icon: Icons.square_foot,
                          label: '${_selected!.areaSqm} m²'),
                  ],
                ),
              ),
            ),

          // ── Last updated ──
          if (_reading != null)
            SliverToBoxAdapter(
              child: Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                child: Row(
                  children: [
                    const Icon(Icons.update, size: 13, color: Colors.grey),
                    const SizedBox(width: 4),
                    Text(
                      'Updated ${_formatTime(_reading!.recordedAt)}',
                      style: const TextStyle(
                          fontSize: 12, color: Colors.grey),
                    ),
                  ],
                ),
              ),
            ),

          // ── Sensor grid ──
          SliverPadding(
            padding: const EdgeInsets.all(16),
            sliver: _loadingReading && _reading == null
                ? const SliverToBoxAdapter(
                    child: Center(child: CircularProgressIndicator()))
                : SliverGrid(
                    delegate: SliverChildListDelegate(_buildCards()),
                    gridDelegate:
                        const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2,
                      mainAxisSpacing: 12,
                      crossAxisSpacing: 12,
                      childAspectRatio: 1.1,
                    ),
                  ),
          ),
        ],
      ),
    );
  }

  List<Widget> _buildCards() => [
        SensorCard(
          label: 'Soil Moisture',
          value: _reading?.soilMoisture,
          unit: '%',
          icon: Icons.water_drop_outlined,
          color: Colors.blue,
        ),
        SensorCard(
          label: 'Temperature',
          value: _reading?.temperature,
          unit: '°C',
          icon: Icons.thermostat_outlined,
          color: Colors.orange,
        ),
        SensorCard(
          label: 'Humidity',
          value: _reading?.humidity,
          unit: '%',
          icon: Icons.air,
          color: Colors.cyan,
        ),
        SensorCard(
          label: 'Light',
          value: _reading?.lightIntensity,
          unit: 'lux',
          icon: Icons.wb_sunny_outlined,
          color: Colors.amber,
        ),
        SensorCard(
          label: 'Nitrogen (N)',
          value: _reading?.nitrogen,
          unit: 'mg/kg',
          icon: Icons.science_outlined,
          color: Colors.green,
        ),
        SensorCard(
          label: 'Phosphorus (P)',
          value: _reading?.phosphorus,
          unit: 'mg/kg',
          icon: Icons.science_outlined,
          color: Colors.purple,
        ),
        SensorCard(
          label: 'Potassium (K)',
          value: _reading?.potassium,
          unit: 'mg/kg',
          icon: Icons.science_outlined,
          color: Colors.deepOrange,
        ),
      ];

  String _formatTime(DateTime dt) {
    final now = DateTime.now();
    final diff = now.difference(dt);
    if (diff.inMinutes < 1) return 'just now';
    if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
    return '${dt.hour.toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')}';
  }
}

class _InfoChip extends StatelessWidget {
  final IconData icon;
  final String label;
  const _InfoChip({required this.icon, required this.label});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 13, color: Colors.grey),
        const SizedBox(width: 3),
        Text(label,
            style: const TextStyle(fontSize: 12, color: Colors.grey)),
      ],
    );
  }
}
