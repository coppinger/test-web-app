#!/bin/bash

# Merge all plant tracking branches in order
# Session: 2026-01-06 Plant Tracking Implementation

echo "🔀 Starting merge of 17 plant tracking branches..."
echo ""

# Array of branches to merge in order
branches=(
  # Iteration 1 - Core Plant Tracking
  "origin/emergent/1/job-101"  # Tab navigation
  "origin/emergent/1/job-102"  # Data model
  "origin/emergent/1/job-103"  # Plant list view
  "origin/emergent/1/job-104"  # Watering schedule
  "origin/emergent/1/job-105"  # Detail modal
  "origin/emergent/1/job-106"  # Photo upload
  "origin/emergent/1/job-107"  # Plant achievements
  "origin/emergent/1/job-108"  # Mobile responsive

  # Iteration 2 - Refinements
  "origin/emergent/2/job-201"  # Plant data layer
  "origin/emergent/2/job-202"  # Plant list UI
  "origin/emergent/2/job-203"  # Photo upload
  "origin/emergent/2/job-204"  # Watering system
  "origin/emergent/2/job-205"  # Reminders
  "origin/emergent/2/job-206"  # Gamification

  # Iteration 3 - Polish
  "origin/emergent/3/job-301"  # Mobile improvements
  "origin/emergent/3/job-302"  # Keyboard shortcuts
  "origin/emergent/3/job-304"  # Task editing
)

merge_count=0
conflict_count=0
failed_branches=()

for branch in "${branches[@]}"; do
  echo "📦 Merging $branch..."

  # Attempt merge
  if git merge "$branch" --no-ff --no-edit -m "Merge: $branch"; then
    echo "✅ Merged $branch successfully"
    ((merge_count++))
  else
    # Check if it's a conflict
    if git status | grep -q "Unmerged paths"; then
      echo "⚠️  Merge conflict detected in $branch"
      echo "   Attempting auto-resolution with 'ours' strategy..."

      # Accept our version for conflicts
      git checkout --ours .
      git add .

      if git commit --no-edit; then
        echo "✅ Conflict resolved for $branch"
        ((merge_count++))
        ((conflict_count++))
      else
        echo "❌ Failed to resolve conflict for $branch"
        failed_branches+=("$branch")
        git merge --abort
      fi
    else
      echo "❌ Merge failed for $branch"
      failed_branches+=("$branch")
      git merge --abort
    fi
  fi

  echo ""
done

echo "=============================="
echo "📊 Merge Summary"
echo "=============================="
echo "Total branches: ${#branches[@]}"
echo "Successfully merged: $merge_count"
echo "With conflicts (resolved): $conflict_count"
echo "Failed: ${#failed_branches[@]}"

if [ ${#failed_branches[@]} -gt 0 ]; then
  echo ""
  echo "Failed branches:"
  for failed in "${failed_branches[@]}"; do
    echo "  - $failed"
  done
fi

echo ""
echo "🎉 Merge process complete!"
echo ""
echo "Next steps:"
echo "  1. Review the changes: git log --oneline --graph -20"
echo "  2. Test the application locally"
echo "  3. Push to remote: git push origin feature/plant-tracking-integration"
echo "  4. Create a pull request to merge into main"
