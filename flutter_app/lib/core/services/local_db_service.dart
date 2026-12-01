import 'package:path/path.dart' as p;
import 'package:sqflite/sqflite.dart';

class LocalDbService {
  static Database? _db;

  static Future<Database> get database async {
    if (_db != null) return _db!;
    final dbPath = await getDatabasesPath();
    final path = p.join(dbPath, 'ai_tutor.db');
    _db = await openDatabase(
      path,
      version: 1,
      onCreate: (db, version) async {
        await db.execute('''
          CREATE TABLE IF NOT EXISTS student_mastery (
            topic TEXT PRIMARY KEY,
            status TEXT NOT NULL DEFAULT 'practicing',
            struggle_count INTEGER NOT NULL DEFAULT 0,
            quiz_correct INTEGER NOT NULL DEFAULT 0,
            quiz_attempts INTEGER NOT NULL DEFAULT 0,
            preferred_style TEXT NOT NULL DEFAULT 'mixed',
            updated_at INTEGER NOT NULL
          )
        ''');
      },
    );
    return _db!;
  }

  static String _normalizeTopic(String topic) {
    final clean = topic.trim().toLowerCase().replaceAll(RegExp(r'\s+'), ' ');
    if (clean.isEmpty) return 'general';
    return clean.length > 80 ? clean.substring(0, 80) : clean;
  }

  static Future<void> recordMasterySignal({
    required String topic,
    required String signal,
    String? styleUsed,
  }) async {
    try {
      final db = await database;
      final key = _normalizeTopic(topic);
      final rows = await db.query(
        'student_mastery',
        where: 'topic = ?',
        whereArgs: [key],
        limit: 1,
      );

      final prev = rows.isNotEmpty ? rows.first : null;
      int struggleCount = (prev?['struggle_count'] as int?) ?? 0;
      int quizCorrect = (prev?['quiz_correct'] as int?) ?? 0;
      int quizAttempts = (prev?['quiz_attempts'] as int?) ?? 0;
      String preferredStyle =
          styleUsed ?? (prev?['preferred_style'] as String?) ?? 'mixed';

      switch (signal) {
        case 'simpler_requested':
        case 'tap_question':
          struggleCount += 1;
          break;
        case 'example_requested':
          preferredStyle = 'analogy';
          break;
        case 'quiz_correct':
          quizAttempts += 1;
          quizCorrect += 1;
          break;
        case 'quiz_incorrect':
          quizAttempts += 1;
          struggleCount += 1;
          break;
      }

      String status = 'practicing';
      if (quizAttempts > 0 &&
          quizCorrect / quizAttempts >= 0.75 &&
          struggleCount <= 1) {
        status = 'mastered';
      } else if (struggleCount >= 2 ||
          (quizAttempts > 0 && quizCorrect / quizAttempts < 0.5)) {
        status = 'needs_review';
      }

      final now = DateTime.now().millisecondsSinceEpoch;
      await db.insert(
        'student_mastery',
        {
          'topic': key,
          'status': status,
          'struggle_count': struggleCount,
          'quiz_correct': quizCorrect,
          'quiz_attempts': quizAttempts,
          'preferred_style': preferredStyle,
          'updated_at': now,
        },
        conflictAlgorithm: ConflictAlgorithm.replace,
      );
    } catch (_) {
      // Non-fatal if DB fails on unsupported platform
    }
  }

  static Future<String> getStudentMemoryContext() async {
    try {
      final db = await database;
      final rows = await db.query(
        'student_mastery',
        orderBy: 'updated_at DESC',
        limit: 10,
      );
      if (rows.isEmpty) return '';

      final mastered = rows
          .where((r) => r['status'] == 'mastered')
          .map((r) => r['topic'] as String)
          .toList();
      final needsReview = rows
          .where((r) => r['status'] == 'needs_review')
          .map((r) => r['topic'] as String)
          .toList();
      final practicing = rows
          .where((r) => r['status'] == 'practicing')
          .map((r) => r['topic'] as String)
          .toList();
      final style = (rows.first['preferred_style'] as String?) ?? 'mixed';

      final lines = <String>['## Student Learning Memory (from local SQLite)'];
      if (mastered.isNotEmpty) {
        lines.add('- Already mastered: ${mastered.join(', ')}');
      }
      if (needsReview.isNotEmpty) {
        lines.add('- Needs extra care / review: ${needsReview.join(', ')}');
      }
      if (practicing.isNotEmpty) {
        lines.add('- Currently practicing: ${practicing.join(', ')}');
      }
      lines.add('- Preferred teaching style: $style');
      lines.add(
        'Adapt pacing to this student: connect new ideas to mastered topics and use concrete analogies if a topic needs review.',
      );
      return lines.join('\n');
    } catch (_) {
      return '';
    }
  }
}
