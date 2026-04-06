# Obsidian Tasks — Native Android App

A native Android companion for your Obsidian Tasks.md file.
Built with React Native / Expo. Runs natively — not in a browser.

---

## Quick Start (Expo Go — no build needed)

### On your computer:

1. **Install Node.js** (if not already): https://nodejs.org — download the LTS version

2. **Create the project folder** and copy all these files into it, preserving the folder structure:
   ```
   ObsidianTasks/
   ├── App.js
   ├── app.json
   ├── package.json
   ├── babel.config.js
   └── src/
       ├── parser.js
       ├── theme.js
       ├── components/
       │   ├── TaskCard.js
       │   └── AddTaskModal.js
       └── screens/
           └── HomeScreen.js
   ```

3. **Open a terminal** in the ObsidianTasks folder and run:
   ```bash
   npm install
   npx expo start
   ```

4. A QR code will appear in your terminal.

### On your Android phone:

5. Install **Expo Go** from the Google Play Store (free).

6. Open Expo Go → tap **"Scan QR Code"** → scan the QR code from step 4.

7. The app will load on your phone. Done!

---

## Using the App

### Import
- Tap the **📂** button → navigate to your Obsidian vault → select **Tasks.md**
- Your tasks are cached locally, so you only need to re-import if you made changes on desktop

### Edit
- **Tap the circle** to toggle a task complete/incomplete (auto-stamps ✅ date)
- **Tap subtask checkbox** to toggle individual subtasks
- **Long-press** any task to delete it (and its subtasks)
- **Tap the subtask count bar** to collapse/expand subtasks

### Add Tasks
- Tap **+ Add Task** at the bottom
- Fill in: task text, priority, due date (YYYY-MM-DD), tags (comma-separated)

### Filters & Sorting
- **Active / All / Done** tabs to filter by status
- **Tag chips** to filter by #tag
- **Sort button** → Priority, Due Date, Tag, or File Order

### Export
- Tap **↑ Export** → share sheet opens → save to Files, Google Drive, etc.
- Move/replace your vault's Tasks.md with the exported file

---

## Build a Standalone APK (optional)

If you want an installable APK that doesn't require Expo Go:

```bash
npm install -g eas-cli
eas login         # create a free Expo account if needed
eas build -p android --profile preview
```

This builds an APK you can download and install directly on your phone.

---

## File Format Compatibility

Fully compatible with the Obsidian Tasks plugin format:
- `- [ ]` / `- [x]` checkboxes
- `🔺 ⏫ 🔼 🔽` priority emojis
- `📅 YYYY-MM-DD` due dates
- `[due:: YYYY-MM-DD]` dataview format
- `⏳` scheduled dates
- `✅ YYYY-MM-DD` completion dates
- `➕ YYYY-MM-DD` creation dates
- `#tags`
- `[[wikilinks]]` (displayed as plain text)
- `🆔` task IDs
- Subtasks at any depth (tab-indented)

---

## Notes

- Changes are **auto-cached** in the app — you won't lose edits if you close it
- The app never uploads your data anywhere — everything stays local
- For Windows support down the road, the same Expo project can run as a desktop app
