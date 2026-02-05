#!/bin/bash

# Premier Partner - Push to GitHub Script
# Run this after creating your repository on GitHub

echo "=================================================="
echo "Premier Partner - GitHub Setup"
echo "=================================================="
echo ""

# Check if user provided repository URL
if [ -z "$1" ]; then
    echo "ERROR: Please provide your GitHub repository URL"
    echo ""
    echo "Usage:"
    echo "  bash push-to-github.sh https://github.com/YOUR_USERNAME/premier-partner.git"
    echo ""
    echo "Steps:"
    echo "  1. Go to https://github.com/new"
    echo "  2. Create a new repository called 'premier-partner'"
    echo "  3. Copy the repository URL"
    echo "  4. Run this script with that URL"
    exit 1
fi

REPO_URL=$1

echo "Your new repository: $REPO_URL"
echo ""
echo "Step 1: Removing old remote..."
git remote remove origin

echo "Step 2: Adding your repository as origin..."
git remote add origin "$REPO_URL"

echo "Step 3: Staging all changes..."
git add .

echo "Step 4: Creating commit..."
git commit -m "Initial commit: Premier Partner Chrome Extension

- Complete extension functionality
- Email templates and automation
- Variable system with dependencies
- Button and category management
- Claymore contact integration
- Analytics and tracking
- Settings and preferences
- All bug fixes and improvements

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"

echo "Step 5: Pushing to GitHub..."
git push -u origin main

echo ""
echo "=================================================="
echo "✅ SUCCESS! Your code is now on GitHub!"
echo "=================================================="
echo ""
echo "View your repository at: $REPO_URL"
echo ""
