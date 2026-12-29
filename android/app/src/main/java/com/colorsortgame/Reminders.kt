package com.colorsortgame

// The daily reminders: JavaScript sends the list of times and messages, Android
// shows each one when its time comes. No server and no library.
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.ActivityInfo
import android.os.Build
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.uimanager.ViewManager

private const val CHANNEL = "reminders"
private const val MOST = 14 // reminders that can be waiting at once

private fun alarm(context: Context, id: Int, title: String = "", text: String = ""): PendingIntent {
  val intent =
    Intent(context, ReminderReceiver::class.java)
      .putExtra("title", title)
      .putExtra("text", text)
  return PendingIntent.getBroadcast(
    context, id, intent,
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
  )
}

class RemindersModule(private val app: ReactApplicationContext) :
  ReactContextBaseJavaModule(app) {
  override fun getName() = "Reminders"

  // The racing game is drawn for a phone held sideways. (It lives here only
  // so the app needs one small native module, not two.)
  @ReactMethod
  fun landscape(on: Boolean) {
    val activity = app.currentActivity ?: return
    activity.runOnUiThread {
      activity.requestedOrientation =
        if (on) ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
        else ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
    }
  }

  // Replaces everything waiting with this list; an empty list turns them off.
  @ReactMethod
  fun set(list: ReadableArray) {
    val alarms = app.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    for (id in 0 until MOST) alarms.cancel(alarm(app, id))
    for (i in 0 until minOf(list.size(), MOST)) {
      val item = list.getMap(i) ?: continue
      // An ordinary alarm: a few minutes early or late does not matter.
      alarms.set(
        AlarmManager.RTC_WAKEUP,
        item.getDouble("at").toLong(),
        alarm(app, i, item.getString("title") ?: "", item.getString("text") ?: ""),
      )
    }
  }
}

class ReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    val builder =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        manager.createNotificationChannel(
          NotificationChannel(CHANNEL, "Daily reminder", NotificationManager.IMPORTANCE_DEFAULT),
        )
        Notification.Builder(context, CHANNEL)
      } else {
        @Suppress("DEPRECATION") Notification.Builder(context)
      }
    val open =
      PendingIntent.getActivity(
        context, 0, Intent(context, MainActivity::class.java),
        PendingIntent.FLAG_IMMUTABLE,
      )
    // Does nothing if the player has not allowed notifications.
    manager.notify(
      1,
      builder
        .setSmallIcon(R.drawable.ic_reminder)
        .setContentTitle(intent.getStringExtra("title"))
        .setContentText(intent.getStringExtra("text"))
        .setContentIntent(open)
        .setAutoCancel(true)
        .build(),
    )
  }
}

class RemindersPackage : ReactPackage {
  @Deprecated("Deprecated in Java")
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
    listOf(RemindersModule(context))

  override fun createViewManagers(context: ReactApplicationContext) =
    emptyList<ViewManager<*, *>>()
}
