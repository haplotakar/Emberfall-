# Emberfall Stories

- Run the root checks for changes to shared source. Package the separate app with `bash stories/package.sh` and run `stories/check.sh` against a fresh extraction of that signed APK. Main app assets are unsuitable for this test.
- Keep app ID, database sandbox and release numbers separate. Inspect the contents and permissions in the finished package. Never copy dist wholesale or enable a native bridge, online provider, untrusted imports or adult choices.
- A new import or artwork needs explicit review in stories/assets.py. Include the matching font and Blood notices and test a cold start under the policy in stories/Main.java.
