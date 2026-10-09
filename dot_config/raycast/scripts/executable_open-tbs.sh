#!/bin/bash

# Required parameters:
# @raycast.schemaVersion 1
# @raycast.title Open TBS
# @raycast.mode compact

# Optional parameters:
# @raycast.icon 🤖
# @raycast.argument1 { "type": "text", "placeholder": "Enter Ticket Number" }
# @raycast.packageName Cruised

# Documentation:
# @raycast.description Opens the TBS Frontendpage

open "https://crugo-$1-frontend-tbs.kreuzfahrt.check24-test.de/"