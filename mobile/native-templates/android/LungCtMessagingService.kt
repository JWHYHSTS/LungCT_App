package com.anonymous.mobile

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log
import androidx.core.app.NotificationCompat
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

/**
 * LungCtMessagingService:
 * Dich vu Firebase Cloud Messaging (FCM) native tren Android (mien phi hoan toan tren goi Spark).
 * - Nhan thong bao day tu Firebase Console / FCM HTTP v1 API khi app dang mo hoac chay nen.
 * - Tu dong luu FCM Device Token moi nhat vao SharedPreferences va phat su kien ve React Native.
 */
class LungCtMessagingService : FirebaseMessagingService() {

  companion object {
    const val CHANNEL_ID = "lungct_clinical_alerts"
    const val CHANNEL_NAME = "LungCT - Thông báo lâm sàng & hệ thống"
    const val CHANNEL_DESC = "Thông báo trạng thái tài khoản bác sĩ, đồng bộ hồ sơ và cảnh báo hệ thống LungCT"
    const val PREFS_NAME = "lungct_fcm_prefs"
    const val KEY_FCM_TOKEN = "last_fcm_token"

    fun ensureNotificationChannel(context: Context) {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
        if (manager.getNotificationChannel(CHANNEL_ID) == null) {
          val channel = NotificationChannel(
            CHANNEL_ID,
            CHANNEL_NAME,
            NotificationManager.IMPORTANCE_HIGH
          ).apply {
            description = CHANNEL_DESC
            enableVibration(true)
          }
          manager.createNotificationChannel(channel)
        }
      }
    }

    fun displaySystemNotification(
      context: Context,
      title: String,
      body: String,
      channelId: String = CHANNEL_ID
    ) {
      ensureNotificationChannel(context)
      val intent = Intent(context, MainActivity::class.java).apply {
        addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
      }
      val pendingFlags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      } else {
        PendingIntent.FLAG_UPDATE_CURRENT
      }
      val pendingIntent = PendingIntent.getActivity(context, 0, intent, pendingFlags)

      val builder = NotificationCompat.Builder(context, channelId)
        .setSmallIcon(R.mipmap.ic_launcher)
        .setContentTitle(title)
        .setContentText(body)
        .setStyle(NotificationCompat.BigTextStyle().bigText(body))
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setAutoCancel(true)
        .setContentIntent(pendingIntent)

      val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
      val notificationId = (System.currentTimeMillis() and 0x7FFFFFFF).toInt()
      manager?.notify(notificationId, builder.build())
    }
  }

  override fun onNewToken(token: String) {
    super.onNewToken(token)
    Log.i("LungCtFCM", "Nhan FCM Device Token moi (do dai=${token.length})")
    try {
      getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .edit()
        .putString(KEY_FCM_TOKEN, token)
        .apply()
      LungCtNotificationsModule.emitTokenRefresh(token)
    } catch (e: Exception) {
      Log.w("LungCtFCM", "Khong the luu/phat FCM token moi: ${e.message}")
    }
  }

  override fun onMessageReceived(remoteMessage: RemoteMessage) {
    super.onMessageReceived(remoteMessage)
    val title = remoteMessage.notification?.title
      ?: remoteMessage.data["title"]
      ?: "LungCT"
    val body = remoteMessage.notification?.body
      ?: remoteMessage.data["body"]
      ?: "Bạn có thông báo mới từ hệ thống LungCT."

    Log.i("LungCtFCM", "Nhan thong bao FCM: title=$title")
    displaySystemNotification(applicationContext, title, body, CHANNEL_ID)
    LungCtNotificationsModule.emitIncomingMessage(title, body, remoteMessage.data)
  }
}
