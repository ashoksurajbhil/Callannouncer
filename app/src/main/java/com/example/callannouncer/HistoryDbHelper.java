package com.example.callannouncer;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

public class HistoryDbHelper extends SQLiteOpenHelper {

    public static final String CATEGORY_CALL = "CALL";
    public static final String CATEGORY_BANK = "BANK";
    public static final String CATEGORY_SMS = "SMS";
    public static final String CATEGORY_WHATSAPP = "WHATSAPP";

    private static final String DATABASE_NAME = "announcer_history.db";
    private static final int DATABASE_VERSION = 1;

    private static final String TABLE_HISTORY = "history";
    private static final String COL_ID = "id";
    private static final String COL_CATEGORY = "category";
    private static final String COL_TITLE = "title";
    private static final String COL_SUBTITLE = "subtitle";
    private static final String COL_TIMESTAMP = "timestamp";
    private static final String COL_DATE_ONLY = "date_only";

    public HistoryDbHelper(Context context) {
        super(context, DATABASE_NAME, null, DATABASE_VERSION);
    }

    @Override
    public void onCreate(SQLiteDatabase db) {
        String createSql = "CREATE TABLE " + TABLE_HISTORY + " ("
                + COL_ID + " INTEGER PRIMARY KEY AUTOINCREMENT, "
                + COL_CATEGORY + " TEXT NOT NULL, "
                + COL_TITLE + " TEXT NOT NULL, "
                + COL_SUBTITLE + " TEXT, "
                + COL_TIMESTAMP + " TEXT NOT NULL, "
                + COL_DATE_ONLY + " TEXT NOT NULL"
                + ")";
        db.execSQL(createSql);
    }

    @Override
    public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {
        db.execSQL("DROP TABLE IF EXISTS " + TABLE_HISTORY);
        onCreate(db);
    }

    public long insertLog(String category, String title, String subtitle) {
        Date now = new Date();
        SimpleDateFormat tsFormat = new SimpleDateFormat("dd MMM, hh:mm a", Locale.getDefault());
        SimpleDateFormat dateOnlyFormat = new SimpleDateFormat("yyyy-MM-dd", Locale.US);

        String safeCategory = (category == null || category.trim().isEmpty()) ? CATEGORY_SMS : category.trim();
        String safeTitle = (title == null || title.trim().isEmpty()) ? "Unknown" : title.trim();
        String safeSubtitle = (subtitle == null) ? "" : subtitle.trim();

        ContentValues values = new ContentValues();
        values.put(COL_CATEGORY, safeCategory);
        values.put(COL_TITLE, safeTitle);
        values.put(COL_SUBTITLE, safeSubtitle);
        values.put(COL_TIMESTAMP, tsFormat.format(now));
        values.put(COL_DATE_ONLY, dateOnlyFormat.format(now));

        SQLiteDatabase db = getWritableDatabase();
        return db.insert(TABLE_HISTORY, null, values);
    }

    public List<HistoryItem> getAllLogs() {
        List<HistoryItem> items = new ArrayList<>();
        SQLiteDatabase db = getReadableDatabase();
        try (Cursor cursor = db.query(
                TABLE_HISTORY,
                null,
                null,
                null,
                null,
                null,
                COL_ID + " DESC"
        )) {
            if (cursor != null) {
                while (cursor.moveToNext()) {
                    items.add(readCursorRow(cursor));
                }
            }
        }
        return items;
    }

    public List<HistoryItem> getLogsByCategory(String category) {
        if (category == null || category.trim().isEmpty() || "ALL".equalsIgnoreCase(category)) {
            return getAllLogs();
        }
        List<HistoryItem> items = new ArrayList<>();
        SQLiteDatabase db = getReadableDatabase();
        try (Cursor cursor = db.query(
                TABLE_HISTORY,
                null,
                COL_CATEGORY + " = ?",
                new String[]{category.trim()},
                null,
                null,
                COL_ID + " DESC"
        )) {
            if (cursor != null) {
                while (cursor.moveToNext()) {
                    items.add(readCursorRow(cursor));
                }
            }
        }
        return items;
    }

    public int getTodayCount() {
        SimpleDateFormat dateOnlyFormat = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        String today = dateOnlyFormat.format(new Date());
        SQLiteDatabase db = getReadableDatabase();
        try (Cursor cursor = db.rawQuery(
                "SELECT COUNT(*) FROM " + TABLE_HISTORY + " WHERE " + COL_DATE_ONLY + " = ?",
                new String[]{today}
        )) {
            if (cursor != null && cursor.moveToFirst()) {
                return cursor.getInt(0);
            }
        }
        return 0;
    }

    public void clearAllLogs() {
        SQLiteDatabase db = getWritableDatabase();
        db.delete(TABLE_HISTORY, null, null);
    }

    private HistoryItem readCursorRow(Cursor cursor) {
        long id = cursor.getLong(cursor.getColumnIndexOrThrow(COL_ID));
        String category = cursor.getString(cursor.getColumnIndexOrThrow(COL_CATEGORY));
        String title = cursor.getString(cursor.getColumnIndexOrThrow(COL_TITLE));
        String subtitle = cursor.getString(cursor.getColumnIndexOrThrow(COL_SUBTITLE));
        String timestamp = cursor.getString(cursor.getColumnIndexOrThrow(COL_TIMESTAMP));
        String dateOnly = cursor.getString(cursor.getColumnIndexOrThrow(COL_DATE_ONLY));
        return new HistoryItem(id, category, title, subtitle, timestamp, dateOnly);
    }

    public static class HistoryItem {
        public final long id;
        public final String category;
        public final String title;
        public final String subtitle;
        public final String timestamp;
        public final String dateOnly;

        public HistoryItem(long id, String category, String title, String subtitle, String timestamp, String dateOnly) {
            this.id = id;
            this.category = category;
            this.title = title;
            this.subtitle = subtitle != null ? subtitle : "";
            this.timestamp = timestamp != null ? timestamp : "";
            this.dateOnly = dateOnly != null ? dateOnly : "";
        }
    }
}
