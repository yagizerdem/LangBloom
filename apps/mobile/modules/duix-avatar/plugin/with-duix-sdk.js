const { withSettingsGradle } = require("expo/config-plugins");

const MARKER = "// duix-avatar: Duix-Mobile SDK";

/** Adds the fetched Duix SDK (modules/duix-avatar/android/duix-sdk) as a Gradle subproject. */
module.exports = function withDuixSdk(config) {
  return withSettingsGradle(config, (config) => {
    if (!config.modResults.contents.includes(MARKER)) {
      config.modResults.contents += `
${MARKER}
include ':duix-sdk'
project(':duix-sdk').projectDir = new File(rootDir, '../modules/duix-avatar/android/duix-sdk')
`;
    }
    return config;
  });
};
