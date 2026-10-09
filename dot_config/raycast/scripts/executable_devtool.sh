#!/bin/bash

# @raycast.schemaVersion 1
# @raycast.title Cruised Dev-Tools
# @raycast.mode silent
# @raycast.icon 🌐
# @raycast.argument1 { "type": "text", "placeholder": "Enter Ticket or s/p" }

case "$1" in
s)
  open "https://cruised.kreuzfahrt.check24-test.de/dev-tools"
  ;;
p)
  open "https://cruised.kreuzfahrt.check24.de/dev-tools"
  ;;
*)
  open "https://crugo-$1-cruised-tbs-grpc.kreuzfahrt.check24-test.de/dev-tools/"
  ;;
esac
