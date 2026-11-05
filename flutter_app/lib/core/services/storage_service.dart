import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import '../constants/api_constants.dart';
import '../models/chat_message.dart';

class StorageService {
  static const String _keyBaseUrl = 'app_base_url';
  static const String _keySelectedModel = 'app_selected_model';
  static const String _keyChatHistory = 'app_chat_history';
  static const String _keyNvidiaApiKey = 'app_nvidia_api_key';
  static const String _keyOpenRouterApiKey = 'app_openrouter_api_key';
  static const String _keyDirectApiMode = 'app_direct_api_mode';

  static Future<String> getNvidiaApiKey() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_keyNvidiaApiKey) ?? ApiConstants.defaultNvidiaApiKey;
  }

  static Future<void> setNvidiaApiKey(String key) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_keyNvidiaApiKey, key);
  }

  static Future<String> getOpenRouterApiKey() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_keyOpenRouterApiKey) ?? '';
  }

  static Future<void> setOpenRouterApiKey(String key) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_keyOpenRouterApiKey, key);
  }

  static Future<bool> isDirectApiMode() async {
    final prefs = await SharedPreferences.getInstance();
    // Direct mode is enabled by default so mobile users connect straight to provider APIs without network timeout
    return prefs.getBool(_keyDirectApiMode) ?? true;
  }

  static Future<void> setDirectApiMode(bool enabled) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_keyDirectApiMode, enabled);
  }

  static Future<String> getBaseUrl() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_keyBaseUrl) ?? ApiConstants.defaultBaseUrl;
  }

  static Future<void> setBaseUrl(String url) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_keyBaseUrl, url);
  }

  static Future<String> getSelectedModel() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_keySelectedModel) ?? ApiConstants.defaultModel;
  }

  static Future<void> setSelectedModel(String modelId) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_keySelectedModel, modelId);
  }

  static Future<List<ChatMessage>> loadMessages() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_keyChatHistory);
    if (raw == null || raw.isEmpty) return [];
    try {
      final List<dynamic> list = jsonDecode(raw) as List<dynamic>;
      return list
          .map((item) => ChatMessage.fromJson(item as Map<String, dynamic>))
          .toList();
    } catch (_) {
      return [];
    }
  }

  static Future<void> saveMessages(List<ChatMessage> messages) async {
    final prefs = await SharedPreferences.getInstance();
    final jsonList = messages.map((m) => m.toJson()).toList();
    await prefs.setString(_keyChatHistory, jsonEncode(jsonList));
  }

  static Future<void> clearMessages() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_keyChatHistory);
  }
}
