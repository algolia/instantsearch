const fs = require('fs');
const path = require('path');

const semver = require('semver');

const { getAllTemplates, getAppTemplateConfig } = require('../../utils');

const TEMPLATES_DIR = path.resolve(__dirname, '../../templates');
const PACKAGES_DIR = path.resolve(__dirname, '../../../..');

/**
 * The version a stable release publishes: drop the prerelease suffix so that
 * `5.0.0-beta.1` is checked as `5.0.0`, the version the template will resolve
 * to once the release is on npm.
 */
function getReleaseVersion(version) {
  return version.split('-')[0];
}

function getTemplatesWithLocalPackage() {
  return getAllTemplates()
    .map((templateName) => {
      const templatePath = path.join(TEMPLATES_DIR, templateName);
      const configPath = path.join(templatePath, '.template.js');

      if (!fs.existsSync(configPath)) {
        return null;
      }

      const config = getAppTemplateConfig(templatePath);
      const packageJsonPath = path.join(
        PACKAGES_DIR,
        config.libraryName || '',
        'package.json'
      );

      if (!config.libraryName || !fs.existsSync(packageJsonPath)) {
        return null;
      }

      const { version } = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

      return { templateName, config, version };
    })
    .filter(Boolean);
}

describe('template version ranges', () => {
  test.each(getTemplatesWithLocalPackage())(
    '$templateName supports the release of $config.libraryName',
    ({ config, version }) => {
      expect(
        semver.satisfies(getReleaseVersion(version), config.supportedVersion, {
          includePrerelease: true,
        })
      ).toBe(true);
    }
  );
});
