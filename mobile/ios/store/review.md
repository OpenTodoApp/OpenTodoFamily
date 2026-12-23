# App Store: what to fill in App Store Connect

- **Name:** OpenTodoFamily. **Subtitle, description, keywords, promotional text:** the files in `en-US/` and `it/`.
- **Category:** Productivity; secondary Lifestyle. **Price:** free. **Age rating:** answer "None" to every question:
  rated 4+. Made for: not "Kids".
- **Privacy policy URL:** https://github.com/OpenTodoApp/OpenTodoFamily/blob/main/docs/privacy.md
- **Support URL:** https://github.com/OpenTodoApp/OpenTodoFamily/issues · **Marketing URL:** https://family.open-todo.app
- **Copyright:** the owner's name and the year.
- **App Privacy:** "Data Not Collected". The app talks only to the server the person types at the first start, or to
  the demo.
- **App Review Information:** leave "Sign-in required" off. Notes: "OpenTodoFamily is self-hosted: the app opens the
  home's own server. For the review, tap Try the demo on the first screen: it opens a demo home with sample people and
  chores, no account needed. Settings → Open another home goes back to the first screen."
- **Background:** "Background fetch" reads the home's server inbox, through the web app, for the two notifications that
  are not scheduled on the phone.
- **Encryption:** only the system's https (ITSAppUsesNonExemptEncryption is false): no export documents.
- **Screenshots:** the `ios-screenshots` artifact of the Apps workflow, 6.9" (iPhone Pro Max), 5 per language.
