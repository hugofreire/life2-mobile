#!/bin/bash

echo "🚀 Validating Life2 Mobile Standalone Setup"
echo "==========================================="

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: Not in mobile app directory"
    exit 1
fi

# Check package.json is clean (no workspace config)
if grep -q "workspaces" package.json; then
    echo "❌ Error: package.json still contains workspace configuration"
    exit 1
else
    echo "✅ package.json is clean (no workspace config)"
fi

# Check eas.json is simple
if grep -q "yarn" eas.json; then
    echo "❌ Warning: eas.json contains yarn version (should be auto-detected)"
else
    echo "✅ eas.json is clean (no yarn version specified)"
fi

# Check .easignore is minimal
if grep -q "apps/api" .easignore; then
    echo "❌ Error: .easignore still references monorepo paths"
    exit 1
else
    echo "✅ .easignore is clean (no monorepo references)"
fi

# Check API config exists
if [ -f "constants/config.ts" ]; then
    echo "✅ API configuration file exists"
else
    echo "❌ Error: API configuration file missing"
    exit 1
fi

echo ""
echo "🎯 Next Steps:"
echo "1. Run: npm install"
echo "2. Run: npx expo start"
echo "3. Test: eas build --platform ios --profile development"
echo ""
echo "✅ Setup validation complete!"