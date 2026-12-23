# App Store: notes for the review and the privacy label

- **App Privacy:** Data Not Collected. The app talks only to the server the person types at the first start.
- **Review notes:** OpenTodo Family is self-hosted: the app opens the home's own server. For the review, "Tap Try the
  demo on the first screen: it opens a demo home with sample people and chores, no account needed." In App Store
  Connect → App Review Information, leave "Sign-in required" off.
- **Background:** "Background fetch" reads the home's server inbox, through the web app, for the two notifications that
  are not scheduled on the phone.
- **Encryption:** only the system's https (ITSAppUsesNonExemptEncryption is false).
- **Support URL:** https://github.com/OpenTodoApp/OpenTodoFamily/issues · **Privacy policy:** SECURITY.md in the repository.
