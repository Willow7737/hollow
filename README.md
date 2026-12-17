# Hollow
[Open the Hollow Knight save editor](https://willow7737.github.io/hollow/)

Edit a save in your browser and download it as an encrypted PC file or plain Switch JSON. File contents stay in your browser.
This fork builds on [bloodorca/hollow](https://github.com/bloodorca/hollow).

The decryption and encryption logic was ported from [@KayDeeTee](https://github.com/KayDeeTee)'s [Hollow Knight Save Manager](https://github.com/KayDeeTee/Hollow-Knight-SaveManager).

---

### Instructions
1. Close the game and copy your original save (for example, `user1.dat`) to a backup folder.
2. Leave **Nintendo Switch Mode** off for encrypted PC files. Turn it on for plain JSON. Select a file or drop it onto the page.
3. Edit the file. **Quick Edit** shows recognized fields already present in your save. For nested saves it edits `playerData`. Use the JSON editor for other fields.
4. Select the change count to review edits. Select a tree key or change to jump to its location. A removed field points to its parent.
5. Choose **PC Save** or **Switch** to download the format you need. Rename the download for the correct slot before copying it into your save folder. Keep your original backup until you have checked the result in the game.

**History** keeps unencrypted copies of opened files in browser storage when available. It does not autosave edits. Use **Remove** to delete an entry on a shared device. Valid JSON alone does not guarantee a playable save.

### Features
- **Code Editor** — Full-featured CodeMirror 6 JSON editor with syntax highlighting, line numbers, code folding, bracket matching, autocomplete, and real-time JSON linting
- **Search & Replace** — Built-in search panel (Ctrl+F / Cmd+F) with regex support, case sensitivity, and replace
- **JSON Tree View** — Expandable tree navigator for browsing your save file structure; click any key to jump to it
- **Quick Edit Panel** — Edit common Hollow Knight fields (geo, health, charms, abilities, nail upgrades) with labeled inputs, descriptions, and min/max ranges
- **Diff View** — See exactly what you've changed compared to the original save file
- **Dark / Light Mode** — Toggle between dark and light themes (respects your system preference)
- **Format / Minify** — One-click JSON pretty-print or minify
- **Nintendo Switch Mode** — Convert between PC (encrypted) and Switch (plain text) save formats
- **History** — Recently opened files stored locally for quick access
- **Keyboard Shortcuts** — Full keyboard support (press `?` to see all shortcuts)
- **Drag & Drop** — Drop save files directly onto the page to open them
- **Go to Line** — Jump to any line number (Ctrl+G)

### Development

Use Node.js 22 or newer. Commit the rebuilt `docs/` output alongside changes to the app so GitHub Pages serves the updated editor.

```bash
npm ci
npm test         # Run the Node regression tests
npm run dev      # Start dev server on port 8080
npm run build    # Build to docs/ for GitHub Pages
```

### Where is my save folder?
The Hollow Knight save folder may be different depending on your OS (Windows, Mac, Linux) and game platform (Steam, GOG, etc). Google it like so: `hollow knight mac steam save file location`.
