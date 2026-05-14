class Alert {
  final String id;
  final String type;
  final String severity;
  final String message;
  final bool isRead;
  final DateTime createdAt;

  const Alert({
    required this.id,
    required this.type,
    required this.severity,
    required this.message,
    required this.isRead,
    required this.createdAt,
  });

  factory Alert.fromJson(Map<String, dynamic> j) => Alert(
        id: j['id'] as String,
        type: j['type'] as String,
        severity: j['severity'] as String,
        message: j['message'] as String,
        isRead: j['isRead'] as bool,
        createdAt: DateTime.parse(j['createdAt'] as String),
      );
}
