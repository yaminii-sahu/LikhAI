#!/bin/bash
set -e

echo "============================================="
echo "   LIKH AI - Vercel Web Build Pipeline       "
echo "============================================="

# 1. Install Flutter if not pre-installed in build environment
if ! command -v flutter &> /dev/null; then
  echo ">>> Flutter SDK not detected. Installing Flutter (channel: stable)..."
  mkdir -p /tmp/flutter_sdk
  git clone https://github.com/flutter/flutter.git --depth 1 -b stable /tmp/flutter_sdk
  export PATH="/tmp/flutter_sdk/bin:$PATH"
fi

echo ">>> Flutter Version:"
flutter --version

echo ">>> Configuring Flutter for web..."
flutter config --no-analytics
flutter config --enable-web

echo ">>> Fetching Flutter packages..."
flutter pub get

# 2. Injected compile-time configurations
DART_DEFINES=""
if [ -n "$API_BASE_URL" ]; then
  echo ">>> Injected API_BASE_URL: $API_BASE_URL"
  DART_DEFINES="--dart-define=API_BASE_URL=$API_BASE_URL"
elif [ -n "$BACKEND_URL" ]; then
  echo ">>> Injected BACKEND_URL: $BACKEND_URL"
  DART_DEFINES="--dart-define=API_BASE_URL=$BACKEND_URL"
fi

# 3. Compile Flutter Web in release mode
echo ">>> Building Flutter Web in release mode..."
flutter build web --release $DART_DEFINES

echo "============================================="
echo "   Build completed successfully!             "
echo "   Output directory: build/web               "
echo "============================================="
