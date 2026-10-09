#!/bin/bash

# Required parameters:
# @raycast.schemaVersion 1
# @raycast.title Open Grafana TBS
# @raycast.mode compact

# Optional parameters:
# @raycast.icon 📝
# @raycast.argument1 { "type": "text", "placeholder": "Enter Ticket Number" }
# @raycast.packageName Cruised

# Documentation:
# @raycast.description Opens the TBS Frontendpage

open "https://grafana.kreuzfahrt.check24.de/explore?schemaVersion=1&panes=%7B%22whk%22:%7B%22datasource%22:%22loki-main%22,%22queries%22:%5B%7B%22refId%22:%22A%22,%22hide%22:false,%22datasource%22:%7B%22type%22:%22loki%22,%22uid%22:%22loki-main%22%7D,%22direction%22:%22backward%22,%22editorMode%22:%22builder%22,%22expr%22:%22%7Btbs_ticket%3D%5C%22crugo-$1%5C%22,%20tbs_module%3D%5C%22cruised%5C%22%7D%22,%22queryType%22:%22range%22%7D%5D,%22range%22:%7B%22from%22:%22now-15m%22,%22to%22:%22now%22%7D,%22panelsState%22:%7B%22logs%22:%7B%22sortOrder%22:%22Descending%22%7D%7D,%22compact%22:false%7D%7D&orgId=1"
