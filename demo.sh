#!/bin/bash

# AppleScript autopilot for recording the nansen-alpha-agent Ink dashboard.
# This project's TUI is a live four-pane dashboard, not a multi-step wizard,
# so the demo focuses on launching the app, letting each pipeline stage render,
# and exiting cleanly for a polished screen capture.

set -euo pipefail

APP_DIR="/Users/kamal/Pentagon/F3802216-59EC-46F8-B942-0EFFA6EE55A4/trading-agents/nansen-alpha-agent"

if [[ "$(uname -s)" != "Darwin" ]]; then
	echo "demo.sh requires macOS because it uses AppleScript and Terminal."
	exit 1
fi

if [[ ! -d "$APP_DIR" ]]; then
	echo "App directory not found: $APP_DIR"
	exit 1
fi

run_osa() {
	osascript -e "$1"
}

# Open a fresh Terminal window for the recording session.
run_osa 'tell application "Terminal" to activate'
sleep 1
run_osa 'tell application "Terminal" to do script ""'
sleep 2

# Move into the project directory and clear the terminal for a clean take.
run_osa 'tell application "System Events" to keystroke "cd /Users/kamal/Pentagon/F3802216-59EC-46F8-B942-0EFFA6EE55A4/trading-agents/nansen-alpha-agent"'
run_osa 'tell application "System Events" to key code 36'
sleep 1
run_osa 'tell application "System Events" to keystroke "clear"'
run_osa 'tell application "System Events" to key code 36'
sleep 1

# Launch the app in mock mode with a shorter interval so multiple scan cycles
# appear during a single 45 second recording.
run_osa 'tell application "System Events" to keystroke "npm run mock -- --interval 10"'
run_osa 'tell application "System Events" to key code 36'

# Hold on startup so the header, countdown, and bootstrapping state are visible.
sleep 5

# First scan cycle, multi-chain netflow rows begin to populate in FlowPane.
sleep 10

# Convergence detection and ranked signals settle into the right-side pane.
sleep 10

# AI thesis generation and conviction bars appear in the lower-left pane.
sleep 10

# Performance dashboard remains on screen long enough to capture telemetry,
# tracked signal counts, and accuracy metrics.
sleep 8

# End the recording with a clean Ctrl-C, then close the shell session.
run_osa 'tell application "System Events" to keystroke "c" using control down'
sleep 2
run_osa 'tell application "System Events" to keystroke "exit"'
run_osa 'tell application "System Events" to key code 36'

