const {
  withAndroidManifest,
  withMainActivity,
} = require("@expo/config-plugins");
module.exports = (config) =>
  withMainActivity(
    withAndroidManifest(config, (c) => {
      const manifest = c.modResults.manifest,
        app = manifest.application[0];
      manifest.queries ??= [{}];
      (manifest.queries[0].package ??= []).push({
        $: { "android:name": "com.google.android.apps.healthdata" },
      });
      (app["activity-alias"] ??= []).push({
        $: {
          "android:name": "ViewPermissionUsageActivity",
          "android:exported": "true",
          "android:targetActivity": ".MainActivity",
          "android:permission":
            "android.permission.START_VIEW_PERMISSION_USAGE",
        },
        "intent-filter": [
          {
            action: [
              {
                $: {
                  "android:name": "android.intent.action.VIEW_PERMISSION_USAGE",
                },
              },
            ],
            category: [
              {
                $: {
                  "android:name": "android.intent.category.HEALTH_PERMISSIONS",
                },
              },
            ],
          },
        ],
      });
      return c;
    }),
    (c) => {
      const delegate =
        "dev.matinzd.healthconnect.permissions.HealthConnectPermissionDelegate.setPermissionDelegate(this)";
      if (!c.modResults.contents.includes(delegate))
        c.modResults.contents = c.modResults.contents.replace(
          /super\.onCreate\([^)]*\)/,
          "$&\n    " + delegate,
        );
      if (!c.modResults.contents.includes(delegate))
        throw Error("Health Connect delegate missing");
      return c;
    },
  );
