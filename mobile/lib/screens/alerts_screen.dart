import 'package:flutter/material.dart';
import '../models/alert.dart';
import '../models/plot.dart';
import '../services/api_service.dart';

class AlertsScreen extends StatefulWidget {
  const AlertsScreen({super.key});

  @override
  State<AlertsScreen> createState() => _AlertsScreenState();
}

class _AlertsScreenState extends State<AlertsScreen> {
  List<Plot> _plots = [];
  Plot? _selected;
  List<Alert> _alerts = [];
  int _unread = 0;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final plots = await ApiService.getPlots();
      final plot = plots.isNotEmpty ? plots.first : null;
      if (plot != null) {
        final result = await ApiService.getAlerts(plot.id);
        setState(() {
          _plots = plots;
          _selected = plot;
          _alerts = result.alerts;
          _unread = result.unreadCount;
        });
      } else {
        setState(() => _plots = plots);
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(const SnackBar(content: Text('Could not load alerts')));
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _loadAlerts(Plot plot) async {
    setState(() {
      _selected = plot;
      _loading = true;
    });
    try {
      final result = await ApiService.getAlerts(plot.id);
      setState(() {
        _alerts = result.alerts;
        _unread = result.unreadCount;
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _markAllRead() async {
    if (_selected == null) return;
    try {
      await ApiService.markAllRead(_selected!.id);
      setState(() {
        _alerts = _alerts.map((a) => Alert(
              id: a.id,
              type: a.type,
              severity: a.severity,
              message: a.message,
              isRead: true,
              createdAt: a.createdAt,
            )).toList();
        _unread = 0;
      });
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            const Text('Alerts'),
            if (_unread > 0) ...[
              const SizedBox(width: 8),
              Badge(label: Text('$_unread')),
            ],
          ],
        ),
        actions: [
          if (_plots.length > 1)
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: DropdownButtonHideUnderline(
                child: DropdownButton<Plot>(
                  value: _selected,
                  items: _plots
                      .map((p) => DropdownMenuItem(
                            value: p,
                            child: Text(p.name),
                          ))
                      .toList(),
                  onChanged: (p) {
                    if (p != null) _loadAlerts(p);
                  },
                ),
              ),
            ),
          if (_unread > 0)
            TextButton(
              onPressed: _markAllRead,
              child: const Text('Mark all read'),
            ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _alerts.isEmpty
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.notifications_none,
                          size: 64, color: Colors.grey.shade300),
                      const SizedBox(height: 12),
                      const Text('No alerts',
                          style: TextStyle(color: Colors.grey)),
                    ],
                  ),
                )
              : RefreshIndicator(
                  onRefresh: () async {
                    if (_selected != null) await _loadAlerts(_selected!);
                  },
                  child: ListView.separated(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 16, vertical: 12),
                    itemCount: _alerts.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 8),
                    itemBuilder: (_, i) => _AlertTile(alert: _alerts[i]),
                  ),
                ),
    );
  }
}

class _AlertTile extends StatelessWidget {
  final Alert alert;
  const _AlertTile({required this.alert});

  @override
  Widget build(BuildContext context) {
    final (color, bg, icon) = switch (alert.severity) {
      'CRITICAL' => (Colors.red, Colors.red.shade50, Icons.error_outline),
      'WARNING' => (Colors.orange, Colors.orange.shade50, Icons.warning_amber),
      _ => (Colors.blue, Colors.blue.shade50, Icons.info_outline),
    };

    return Opacity(
      opacity: alert.isRead ? 0.6 : 1.0,
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: alert.isRead ? Colors.grey.shade50 : bg,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: alert.isRead ? Colors.grey.shade200 : color.withOpacity(0.3),
          ),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, color: color, size: 20),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: color.withOpacity(0.15),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          alert.severity,
                          style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.bold,
                              color: color),
                        ),
                      ),
                      const Spacer(),
                      if (!alert.isRead)
                        Container(
                          width: 7,
                          height: 7,
                          decoration: BoxDecoration(
                              color: color, shape: BoxShape.circle),
                        ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(alert.message,
                      style: const TextStyle(fontSize: 13)),
                  const SizedBox(height: 4),
                  Text(
                    _fmt(alert.createdAt),
                    style: TextStyle(
                        fontSize: 11, color: Colors.grey.shade500),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  String _fmt(DateTime dt) {
    final now = DateTime.now();
    final diff = now.difference(dt);
    if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
    if (diff.inHours < 24) return '${diff.inHours}h ago';
    return '${dt.day}/${dt.month} ${dt.hour.toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')}';
  }
}
