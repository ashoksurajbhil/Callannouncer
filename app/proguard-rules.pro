# Keep all CallAnnouncer Activities, BroadcastReceivers, Services, and NotificationListenerService safe
-keep class com.example.callannouncer.** { *; }
-keep public class * extends android.app.Activity
-keep public class * extends android.app.Service
-keep public class * extends android.content.BroadcastReceiver
-keep public class * extends android.service.notification.NotificationListenerService
-keep class * extends android.database.sqlite.SQLiteOpenHelper { *; }
-keepclassmembers class * extends android.app.Activity {
    public void *(android.view.View);
}
