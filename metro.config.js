const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Run Metro transforms smoothly in single-process environments where spawning
// child worker processes is restricted (fixes spawn EPERM on Windows).
config.maxWorkers = 0;

module.exports = config;
