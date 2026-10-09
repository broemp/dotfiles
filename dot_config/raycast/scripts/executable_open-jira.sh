#!/bin/bash

# Required parameters:
# @raycast.schemaVersion 1
# @raycast.title Open Jira Ticket
# @raycast.mode silent
# @raycast.packageName Development

# Optional parameters:
# @raycast.icon 🎫
# @raycast.argument1 { "type": "text", "placeholder": "1234 (optional)", "optional": true }

# Configuration
JIRA_BASE_URL="https://c24-kreuzfahrten.atlassian.net/browse"
PROJECT_DIR="$HOME/cruise/cruised"
DEFAULT_PROJECT="CRUGO"

input="$1"

# If no input provided, extract from git branch
if [[ -z "$input" ]]; then
  if [[ -d "$PROJECT_DIR/.git" ]]; then
    branch=$(git -C "$PROJECT_DIR" branch --show-current 2>/dev/null)
    # Extract ticket pattern like CRUGO-1234 from branch name
    ticket=$(echo "$branch" | grep -oE '^[A-Z]+-[0-9]+')
  fi
elif [[ "$input" =~ ^[0-9]+$ ]]; then
  # If only a number is provided, prepend the default project
  ticket="${DEFAULT_PROJECT}-${input}"
else
  # Assume full ticket ID was provided
  ticket="$input"
fi

# Validate we have a ticket
if [[ -z "$ticket" ]]; then
  echo "No ticket found. Provide a ticket number or checkout a branch with a ticket prefix."
  exit 1
fi

# Uppercase the ticket (in case user typed lowercase)
ticket=$(echo "$ticket" | tr '[:lower:]' '[:upper:]')

url="${JIRA_BASE_URL}/${ticket}"

# Check if URL is already open in Chrome and focus it, otherwise open new tab
osascript <<EOF
tell application "Google Chrome"
    set found to false
    set targetURL to "$url"
    
    repeat with w in windows
        set tabIndex to 0
        repeat with t in tabs of w
            set tabIndex to tabIndex + 1
            if URL of t contains "atlassian.net/browse/$ticket" then
                set active tab index of w to tabIndex
                set index of w to 1
                activate
                set found to true
                exit repeat
            end if
        end repeat
        if found then exit repeat
    end repeat
    
    if not found then
        activate
        if (count of windows) = 0 then
            make new window
            set URL of active tab of front window to targetURL
        else
            tell front window to make new tab with properties {URL:targetURL}
        end if
    end if
end tell
EOF

if [[ $? -eq 0 ]]; then
  echo "Opened $ticket"
else
  # Fallback to simple open if AppleScript fails
  open "$url"
  echo "Opened $ticket (fallback)"
fi
