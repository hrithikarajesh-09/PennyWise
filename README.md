# Pennywise — Income & Expense Tracker

A responsive, browser-based finance tracker built with plain HTML, CSS, and JavaScript. Add income and expenses, see totals update immediately, and keep your records between visits in your browser.

## Features

- Add income or expense entries with a description, amount, category, and date
- View total income, total expenses, and current balance
- Search and filter transactions, then delete entries
- See expense totals grouped by category
- Save data with browser `localStorage`
- Switch between light and dark themes
- Export transactions to a CSV file
- Responsive layout for phones, tablets, and desktops

## Run it

No dependencies or build step are needed. Download or clone this repository, then open `index.html` in a modern browser. For a local web server, use the **Live Server** extension in Visual Studio Code and select **Open with Live Server** on `index.html`.

## Publish with GitHub Pages

1. Create a new, public repository on GitHub. Leave **Add a README** unchecked if you are pushing this folder as-is.
2. Open PowerShell or a terminal in this project folder.
3. Run these commands, replacing `YOUR-USERNAME` and `YOUR-REPOSITORY` with your GitHub details:

   ```bash
   git init
   git add index.html style.css script.js README.md .gitignore
   git commit -m "Build Pennywise income and expense tracker"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
   git push -u origin main
   ```

4. On GitHub, open the repository and go to **Settings → Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then click **Save**.
6. Wait for GitHub Pages to finish publishing. The live site URL is usually `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`. Put the repository URL in the “Github URL” field and this live site URL in the “Submission URL” field shown in your screenshot.

For later changes, run `git add .`, `git commit -m "Describe your change"`, and `git push` from the project folder.

## Data and privacy

Transactions and the theme choice are saved in `localStorage` in the current browser. They are not uploaded to a server, and they will not automatically appear on another device or browser. Export a CSV to keep a separate copy of your records.

## Built with

- HTML5, CSS3, and vanilla JavaScript (ES6+)
- Google Fonts (DM Sans and Manrope); system fonts are used if the fonts cannot load

AI assistance was used to help draft and organize the initial project files. Review and understand the code before submitting it, and make any changes needed to match your course requirements.
