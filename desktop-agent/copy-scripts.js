const fs = require("fs");
const path = require("path");
const dest = path.join(__dirname, "dist", "scripts");
fs.mkdirSync(dest, { recursive: true });
fs.copyFileSync(
  path.join(__dirname, "scripts", "get-active-window.ps1"),
  path.join(dest, "get-active-window.ps1")
);
