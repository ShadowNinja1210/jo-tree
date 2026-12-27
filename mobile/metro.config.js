const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
// The app shares the website's stage names and board rules, which live outside mobile/.
config.watchFolders = [path.resolve(__dirname, "../src/lib")];

module.exports = config;
