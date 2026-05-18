# 💻 UnixUtils: The Ultimate Browser-Based Unix Sandbox & Developer Toolkit

**UnixUtils** is a high-fidelity, interactive, client-side Unix playground and systems utility suite designed for developers, students, and terminal enthusiasts. It runs entirely in the browser, offering four premium systems engineering tools and a fully-simulated Unix Terminal sandbox complete with a persistent Virtual File System (VFS), interactive retro text editing (`nano`), and multi-command piping (`|`).

---

## 🌟 Premium Utilities & Key Features

### 1. 🐚 Simulated Terminal Sandbox
An isolated Unix command-line playground with zero system risk.
* **Persistent Virtual File System (VFS)**: Fully serialized to `localStorage` so files and directories survive reloads.
* **Unix Pipes (`|`)**: Support for robust multi-command chaining (e.g., `cat readme.txt | grep -i unix | cowsay`).
* **Visual `nano` Editor**: A simulated vintage PICO 5.09-themed interactive terminal file editor (Save with `Ctrl+X`, Cancel with `Ctrl+C`).
* **Shell Utilities**: Standard commands like `pwd`, `ls`, `cd`, `mkdir`, `rm`, `echo` (with `>` and `>>` output redirection), `grep` (with visual token highlighting), `wc`, `fortune`, and `cowsay`.

![Terminal Sandbox](screenshots/terminal_sandbox.png)

### 2. 🔐 Bidirectional Permissions Calculator
An absolute visual representation of Unix octal and symbolic permission modes.
* **Bidirectional Interactive Binding**: State synchronization between interactive checkbox grids, octal numeric inputs (e.g., `755`), and symbolic strings (e.g., `rwxr-xr-x`).
* **Chmod Command Helper**: Live copyable CLI code compilation (e.g., `chmod 0755 file.txt`) with an instant copy button.

![Permissions Calculator](screenshots/permissions_calculator.png)

### 3. ⏰ Cron Expression Generator
A visual scheduling helper and parser with dynamic execution date calculation.
* **Visual Builder Helpers**: High-legibility dropdown selects and quick-preset badges to construct complex cron patterns.
* **JS Execution Engine**: Resolves and lists the **next 5 execution dates** computed on-the-fly inside local JavaScript.

![Cron Generator](screenshots/cron_generator.png)

### 4. 🧭 Comparative Epoch Clock
A real-time ticker and comparative timezone conversion grid.
* **Ticking Clock**: Real-time ticking global Unix Epoch clock header.
* **Multi-Timezone Conversion Grid**: Live comparative conversion panel comparing Local Time, UTC, US Eastern (EST/EDT), US Pacific (PST/PDT), Japan Standard (JST), and Greenwich Mean Time (GMT).

![Timestamp Converter](screenshots/timestamp_converter.png)

---

## 🚀 Getting Started

### Local Execution (No Server Required)
Since the app is purely client-side, you can run it directly:
1. Double-click [index.html](index.html) to open it in any modern browser.
2. Alternatively, run a lightweight static web server:
   ```bash
   # Using Node.js
   npx http-server ./
   
   # Using Python
   python -m http.server 8080
   ```

---

## 🛠️ Technology Stack
* **HTML5**: Structured semantic web views.
* **Vanilla CSS3**: Tailored HSL color palette, glowing cyber-dark panels, fluid micro-transitions, and responsive grids.
* **Pure JavaScript**: Custom VFS, cron scheduling iteration algorithm, timezone converters, and bidirectional permission solvers. No third-party bundle dependencies!

---

## 📜 License
MIT License. Feel free to fork, upgrade, and enjoy!
