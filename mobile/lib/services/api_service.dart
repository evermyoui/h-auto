import 'package:dio/dio.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../config.dart';
import '../models/user.dart';
import '../models/plot.dart';
import '../models/reading.dart';
import '../models/alert.dart';

class ApiService {
  static final _dio = Dio(BaseOptions(
    baseUrl: kBaseUrl,
    connectTimeout: const Duration(seconds: 10),
    receiveTimeout: const Duration(seconds: 10),
  ));

  static Future<String?> _token() async {
    final p = await SharedPreferences.getInstance();
    return p.getString('token');
  }

  static Future<Options> _auth() async {
    final t = await _token();
    return Options(headers: {'Authorization': 'Bearer $t'});
  }

  // ── Auth ────────────────────────────────────────────────────────────────────

  static Future<Map<String, dynamic>> login(
      String email, String password) async {
    final res = await _dio.post(
      '/auth/login',
      data: {'email': email, 'password': password},
    );
    return res.data as Map<String, dynamic>;
  }

  static Future<User> getMe() async {
    final res = await _dio.get('/auth/me', options: await _auth());
    return User.fromJson(res.data['user'] as Map<String, dynamic>);
  }

  // ── Plots ───────────────────────────────────────────────────────────────────

  static Future<List<Plot>> getPlots() async {
    final res = await _dio.get('/plots', options: await _auth());
    return (res.data['plots'] as List)
        .map((p) => Plot.fromJson(p as Map<String, dynamic>))
        .toList();
  }

  // ── Monitoring ──────────────────────────────────────────────────────────────

  static Future<Reading?> getLatestReading(String plotId) async {
    try {
      final res = await _dio.get(
        '/monitoring/plots/$plotId/latest',
        options: await _auth(),
      );
      return Reading.fromJson(res.data['log'] as Map<String, dynamic>);
    } on DioException catch (e) {
      if (e.response?.statusCode == 404) return null;
      rethrow;
    }
  }

  // ── Alerts ──────────────────────────────────────────────────────────────────

  static Future<({List<Alert> alerts, int unreadCount})> getAlerts(
      String plotId) async {
    final res = await _dio.get(
      '/plots/$plotId/alerts',
      options: await _auth(),
    );
    return (
      alerts: (res.data['alerts'] as List)
          .map((a) => Alert.fromJson(a as Map<String, dynamic>))
          .toList(),
      unreadCount: res.data['unreadCount'] as int,
    );
  }

  static Future<void> markAllRead(String plotId) async {
    await _dio.patch(
      '/plots/$plotId/alerts/read-all',
      options: await _auth(),
    );
  }

  static Future<void> markAlertRead(String plotId, String alertId) async {
    await _dio.patch(
      '/plots/$plotId/alerts/$alertId/read',
      options: await _auth(),
    );
  }
}
