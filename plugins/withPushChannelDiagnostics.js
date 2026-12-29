const fs = require('node:fs/promises');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');

const marker = '// SegarLaut: preserve Android channel stack traces in Logcat.';
const anchor = '        } catch (e: Throwable) {\n';
const logging = `${marker}
          if (moduleName == "ExpoNotificationChannelManager") {
            android.util.Log.e("SegarLautPush", "$moduleName.$name failed", e)
          }`;

function patchPushChannelDiagnostics(source) {
  if (source.includes(marker)) return source;
  if (source.split(anchor).length !== 2) {
    throw new Error(
      'Format expo-modules-core berubah. Tinjau plugin diagnostik push sebelum build Android.',
    );
  }
  return source.replace(anchor, anchor + '          ' + logging + '\n');
}

function withPushChannelDiagnostics(config) {
  return withDangerousMod(config, [
    'android',
    async (mod) => {
      const manifest = require.resolve('expo-modules-core/package.json', {
        paths: [mod.modRequest.projectRoot],
      });
      const target = path.join(
        path.dirname(manifest),
        'android/src/main/java/expo/modules/kotlin/functions/AsyncFunctionComponent.kt',
      );
      const original = await fs.readFile(target, 'utf8');
      const patched = patchPushChannelDiagnostics(original);
      if (original !== patched) await fs.writeFile(target, patched);
      return mod;
    },
  ]);
}
module.exports = withPushChannelDiagnostics;
module.exports.patchPushChannelDiagnostics = patchPushChannelDiagnostics;
