# Google Play: answers for the review

- **App access:** all of the app can be tried without an account: on the first screen, **Try the demo** opens the
  public demo home (demo-family.open-todo.app), drawn as a real home is. In Play Console → App content → App access,
  choose "All or some functionality is restricted" and write: "Tap Try the demo on the first screen. No account is
  needed. A real home needs the owner's own OpenTodoFamily server."
- **Ads:** none. **Target audience:** adults who share a home; not designed for children.
- **Permissions:** INTERNET (the home's server), POST_NOTIFICATIONS (three notifications, only after the person turns them
  on), RECEIVE_BOOT_COMPLETED (the daily notification is scheduled again after a restart). No exact alarms, no location,
  no camera permission (a photo is chosen through the system's picker).
- **News / health / finance declarations:** not applicable.
- **Privacy policy:** https://github.com/OpenTodoApp/OpenTodoFamily/blob/main/docs/privacy.md
- **Category:** Productivity. **Contact website:** https://family.open-todo.app. **Free.**
- **Content rating (IARC):** category "Utility, productivity, communication or other". Users interact or share content:
  yes, only among the people of one home, on that home's own server. No to every other question: rated for everyone.
- **Graphics:** icon `listings/*/images/icon.png` (512), feature graphic `listings/*/images/featureGraphic.png`
  (1024×500), phone screenshots from the `android-screenshots` artifact of the Apps workflow (1080×1920, 9:16).
- **First release:** the account is personal and new, so the app goes to **closed testing** first, with at least 12
  testers opted in for 14 days in a row, before production can be asked for.

