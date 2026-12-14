# Tasks

## 1. The queue

- [x] 1.1 Shopping changes wait, everything else goes back. Verify: unit tests of the store for every scenario of "Shopping goes on" and "Nothing else is pretended".
- [x] 1.2 The copy of the home and the queue in the browser; removed at sign-out, the home hidden when the sign-in ended. Verify: unit tests, broken and forbidden storage included.

## 2. Opening

- [x] 2.1 Service worker with the list of built files. Verify: Playwright opens the app offline after a reload; an update replaces all files together.
- [x] 2.2 Manifest and icons, so that it can be added to the home screen. Verify: the browser finds the app installable.

## 3. The whole trip

- [x] 3.1 Playwright against the real server: ten ticks and one addition offline, the page closed, bread added at home meanwhile, then online. Verify: OpenTodo has every thing once.
- [x] 3.2 The screen stays on. Verify: a test with a counted wake lock: taken on touch, released after five minutes and on leaving.
