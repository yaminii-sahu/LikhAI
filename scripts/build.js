const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('=============================================');
console.log('   LIKH AI - Vercel Web Build Pipeline       ');
console.log('=============================================');

const rootDir = path.resolve(__dirname, '..');
const outputDir = path.join(rootDir, 'build', 'web');
const indexHtml = path.join(outputDir, 'index.html');

// 1. If prebuilt artifacts exist, deploy them immediately
if (fs.existsSync(indexHtml)) {
  console.log('>>> Found prebuilt Flutter Web in build/web. Using prebuilt artifacts.');
  console.log('=============================================');
  process.exit(0);
}

function run(cmd, env = {}) {
  console.log(`>>> ${cmd}`);
  execSync(cmd, {
    cwd: rootDir,
    stdio: 'inherit',
    env: { ...process.env, ...env },
    shell: true,
  });
}

try {
  // 2. Check if Flutter is available in PATH
  let flutterCmd = 'flutter';
  let hasFlutter = false;
  try {
    const res = spawnSync('flutter', ['--version'], { stdio: 'ignore' });
    hasFlutter = res.status === 0;
  } catch (_) {
    hasFlutter = false;
  }

  // 3. If Flutter not available, clone Flutter stable to /tmp
  if (!hasFlutter) {
    const flutterDir = '/tmp/flutter_sdk';
    flutterCmd = path.join(flutterDir, 'bin', 'flutter');

    if (!fs.existsSync(flutterCmd)) {
      console.log('>>> Flutter SDK not detected. Installing Flutter SDK (stable channel)...');
      run(`git clone https://github.com/flutter/flutter.git --depth 1 -b stable ${flutterDir}`);
    } else {
      console.log('>>> Found cached Flutter SDK in /tmp/flutter_sdk');
    }

    process.env.PATH = `${path.join(flutterDir, 'bin')}:${process.env.PATH}`;
  }

  // 4. Verify Flutter and print version
  console.log('>>> Verifying Flutter installation:');
  run(`${flutterCmd} --version`);

  // 5. Configure Flutter for web
  console.log('>>> Configuring Flutter for web:');
  run(`${flutterCmd} config --no-analytics`);
  run(`${flutterCmd} config --enable-web`);

  // 6. Get dependencies
  console.log('>>> Fetching dependencies (flutter pub get):');
  run(`${flutterCmd} pub get`);

  // 7. Inject API environment variables
  let dartDefines = '';
  const apiUrl = process.env.API_BASE_URL || process.env.BACKEND_URL;
  if (apiUrl) {
    console.log(`>>> Injecting API_BASE_URL: ${apiUrl}`);
    dartDefines = `--dart-define=API_BASE_URL=${apiUrl}`;
  }

  // 8. Compile web release
  console.log('>>> Compiling Flutter Web in release mode:');
  run(`${flutterCmd} build web --release ${dartDefines}`);

  console.log('=============================================');
  console.log('   Build completed successfully!             ');
  console.log('   Output directory: build/web               ');
  console.log('=============================================');
} catch (error) {
  console.error('\n❌ Build failed:', error.message);
  console.error('\nTIP: For high-speed caching and guaranteed builds, you can also use');
  console.error('the included GitHub Actions workflow (.github/workflows/deploy-vercel.yml)\n');
  process.exit(1);
}
