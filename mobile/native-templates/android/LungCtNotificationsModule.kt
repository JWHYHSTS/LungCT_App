package com.anonymous.mobile

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.util.Log
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.modules.core.PermissionAwareActivity
import com.facebook.react.modules.core.PermissionListener
import com.google.firebase.messaging.FirebaseMessaging

/**
 * LungCtNotificationsModule:
 * Cau noi Native React Native <-> Android NotificationManager & Firebase Cloud Messaging (FCM).
 * Ho tro:
 * - Xin quyen thong bao POST_NOTIFICATIONS tren Android 13+ (API 33+).
 * - Lay FCM Device Token that cua thiet bi (goi Spark mien phi 100%).
 * - Hien thi thong bao he thong Android cho cac su kien nghiep vu (dong bo ho so, duyet tai khoan).
 */
class LungCtNotificationsModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  companion object {
    private const val NOTIFICATION_PERMISSION_REQUEST_CODE = 41299
    @Volatile
    private var activeContext: ReactApplicationContext? = null

    fun emitTokenRefresh(token: String) {
      val ctx = activeContext ?: return
      if (!ctx.hasActiveReactInstance()) return
      try {
        val map = Arguments.createMap().apply {
          putString("token", token)
        }
        ctx.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit("LungCtFcmTokenRefresh", map)
      } catch (e: Exception) {
        Log.w("LungCtNotifications", "Bo qua emitTokenRefresh: ${e.message}")
      }
    }

    fun emitIncomingMessage(title: String, body: String, data: Map<String, String>) {
      val ctx = activeContext ?: return
      if (!ctx.hasActiveReactInstance()) return
      try {
        val dataMap = Arguments.createMap()
        for ((k, v) in data) {
          dataMap.putString(k, v)
        }
        val payload = Arguments.createMap().apply {
          putString("title", title)
          putString("body", body)
          putMap("data", dataMap)
          putDouble("receivedAt", System.currentTimeMillis().toDouble())
        }
        ctx.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit("LungCtFcmMessage", payload)
      } catch (e: Exception) {
        Log.w("LungCtNotifications", "Bo qua emitIncomingMessage: ${e.message}")
      }
    }
  }

  init {
    activeContext = reactContext
    LungCtMessagingService.ensureNotificationChannel(reactContext)
  }

  override fun getName(): String = "LungCtNotificationsModule"

  override fun invalidate() {
    super.invalidate()
    if (activeContext == reactContext) {
      activeContext = null
    }
  }

  @ReactMethod
  fun addListener(eventName: String) {
    // Can thiet de tranh canh bao NativeEventEmitter trong React Native
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    // Can thiet de tranh canh bao NativeEventEmitter trong React Native
  }

  @ReactMethod
  fun requestNotificationPermission(promise: Promise) {
    try {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
        promise.resolve("granted")
        return
      }

      val status = ContextCompat.checkSelfPermission(
        reactContext,
        Manifest.permission.POST_NOTIFICATIONS
      )
      if (status == PackageManager.PERMISSION_GRANTED) {
        promise.resolve("granted")
        return
      }

      val activity = reactContext.currentActivity as? PermissionAwareActivity
      if (activity == null) {
        promise.resolve("undetermined")
        return
      }

      activity.requestPermissions(
        arrayOf(Manifest.permission.POST_NOTIFICATIONS),
        NOTIFICATION_PERMISSION_REQUEST_CODE,
        PermissionListener { requestCode, _, grantResults ->
          if (requestCode == NOTIFICATION_PERMISSION_REQUEST_CODE) {
            val granted = grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED
            promise.resolve(if (granted) "granted" else "denied")
            true
          } else {
            false
          }
        }
      )
    } catch (e: Exception) {
      promise.reject("ERR_NOTIF_PERM", "Lỗi xin quyền thông báo: ${e.message}", e)
    }
  }

  @ReactMethod
  fun getFcmToken(promise: Promise) {
    try {
      FirebaseMessaging.getInstance().token
        .addOnCompleteListener { task ->
          if (task.isSuccessful && !task.result.isNullOrBlank()) {
            val token = task.result
            try {
              reactContext.getSharedPreferences(LungCtMessagingService.PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putString(LungCtMessagingService.KEY_FCM_TOKEN, token)
                .apply()
            } catch (_: Exception) {
            }
            Log.i("LungCtNotifications", "Lay FCM Token thanh cong (do dai=${token.length})")
            promise.resolve(token)
          } else {
            val cached = reactContext
              .getSharedPreferences(LungCtMessagingService.PREFS_NAME, Context.MODE_PRIVATE)
              .getString(LungCtMessagingService.KEY_FCM_TOKEN, null)
            if (!cached.isNullOrBlank()) {
              promise.resolve(cached)
            } else {
              val msg = task.exception?.message ?: "Không thể lấy FCM token (thiết bị ngoại tuyến hoặc thiếu Google Play Services)"
              Log.w("LungCtNotifications", msg)
              promise.reject("ERR_FCM_TOKEN", msg, task.exception)
            }
          }
        }
    } catch (e: Throwable) {
      Log.w("LungCtNotifications", "FCM chua kha dung: ${e.message}")
      promise.reject("ERR_FCM_INIT", "Firebase Messaging chưa sẵn sàng: ${e.message}", e)
    }
  }

  @ReactMethod
  fun showLocalNotification(title: String, body: String, channelId: String?, promise: Promise) {
    try {
      val targetChannel = if (channelId.isNullOrBlank()) LungCtMessagingService.CHANNEL_ID else channelId
      LungCtMessagingService.displaySystemNotification(reactContext, title, body, targetChannel)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("ERR_LOCAL_NOTIF", "Lỗi hiển thị thông báo hệ thống: ${e.message}", e)
    }
  }
}
