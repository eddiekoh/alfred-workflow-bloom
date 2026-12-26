#!/bin/bash
export LANG=en_US.UTF-8
arg="$1"

ws() {
	/usr/bin/osascript - "$arg" <<EOF
on run argv
	set n to item 1 of argv
	tell application "Bloom"
		$1
	end tell
	return ""
end run
EOF
}

case "$action" in
activate-window)
  /usr/bin/osascript -e "tell application \"Bloom\" to tell window id $arg to activate" || echo "Could not activate Bloom window" ;;
activate-pane)
  IFS='|' read -r wid pidx <<< "$arg"
  /usr/bin/osascript -e "tell application \"Bloom\" to tell pane $pidx of window id $wid to activate" || echo "Could not activate Bloom pane" ;;
window-layout-menu)
  /usr/bin/osascript -e "tell application id \"com.runningwithcrayons.Alfred\" to search \"${kw_layout:-bl} $arg\"" ;;

copy)
	printf '%s' "$arg" | pbcopy && echo "Copied" ;;
open)
	# Folders open in a new Bloom window, files open in their default app
	if [ -d "$arg" ]; then
		ws 'activate
			make new window with url n' >/dev/null || echo "Could not open folder in Bloom"
	else
		open "$arg" || echo "Could not open item"
	fi ;;
reveal)
	/usr/bin/osascript - "$(dirname "$arg")" "$arg" >/dev/null <<'EOF' || echo "Could not show item in Bloom"
on run argv
	set d to item 1 of argv
	set f to item 2 of argv
	tell application "Bloom"
		activate
		set cur to rootPath of front window
		if cur is not d and cur is not (d & "/") then
			set rootURL of front window to d
			delay 0.5
		end if
		tell front window to select files {f}
	end tell
end run
EOF
	;;
ws-switch)
	ws 'activate
		open front window workspace n' >/dev/null || echo "Could not switch workspace" ;;
terminal)
	dir="$arg"
	[ -d "$dir" ] || dir=$(dirname "$dir")
	open -a "${terminal_app:-Terminal}" "$dir" || echo "Could not open Terminal" ;;
run)
	/usr/bin/osascript - "$arg" <<'EOF' || echo "Could not open Alfred"
on run argv
	tell application id "com.runningwithcrayons.Alfred" to search (item 1 of argv)
end run
EOF
	;;
layout)
  if [[ "$arg" == *"|"* ]]; then
    IFS='|' read -r wid layout_id <<< "$arg"
    /usr/bin/osascript -e "tell application \"Bloom\" to tell window id $wid to adjust layout $layout_id" -e "tell application \"Bloom\" to «event miscactv»" || echo "Could not change layout"
  else
    ws 'activate
      adjust front window layout n' >/dev/null || echo "Could not change layout"
  fi ;;
ws-window)
	ws 'activate
		make new window with workspace n' >/dev/null || echo "Could not open workspace" ;;
ws-tab)
	ws 'activate
		make new tab with workspace n' >/dev/null || echo "Could not open workspace" ;;
ws-duplicate)
	ws 'duplicate workspace n with name (n & " copy")' >/dev/null && echo "Duplicated $arg" || echo "Could not duplicate workspace" ;;
ws-remove)
	/usr/bin/osascript - "$arg" >/dev/null 2>&1 <<'EOF' || exit 0
on run argv
	display dialog "Remove workspace " & (item 1 of argv) & "?" buttons {"Cancel", "Remove"} default button "Cancel" cancel button "Cancel"
end run
EOF
	ws 'remove workspace n' >/dev/null && echo "Removed $arg" || echo "Could not remove workspace" ;;
esac
