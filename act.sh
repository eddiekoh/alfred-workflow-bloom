#!/bin/bash
export LANG=en_US.UTF-8
arg="$1"

# Bring Bloom to the front. AppleScript's `activate` can't do it here: Bloom defines its own
# `activate` (for windows and panes), which shadows the app-level one inside `tell application "Bloom"`.
front() {
	/usr/bin/open -a Bloom
}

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
activate-window|activate-pane)
	# arg is "<window id>" or "<window id>|<pane number>"
	wid="${arg%%|*}"
	pidx=0
	[[ "$arg" == *"|"* ]] && pidx="${arg#*|}"
	/usr/bin/osascript - "$wid" "$pidx" >/dev/null <<'EOF' && front || echo "Could not activate in Bloom"
on run argv
	set wid to (item 1 of argv) as integer
	set pidx to (item 2 of argv) as integer
	tell application "Bloom"
		repeat with w in (get every window)
			if (id of w) is wid then
				set target to contents of w
				activate target
				if pidx > 0 then
					set paneList to (get every pane of target)
					activate (item pidx of paneList)
				end if
				return
			end if
		end repeat
	end tell
	error "Window not found"
end run
EOF
	;;
pane-goto)
	# arg is "<window id>|<pane number>". Cancelling the folder chooser does nothing
	/usr/bin/osascript - "${arg%%|*}" "${arg#*|}" >/dev/null <<'EOF' || echo "Could not change the pane's folder"
on run argv
	set wid to (item 1 of argv) as integer
	set pidx to (item 2 of argv) as integer
	try
		activate
		set chosen to POSIX path of (choose folder with prompt "Go to folder in this pane")
	on error number -128
		return
	end try
	tell application "Bloom"
		repeat with w in (get every window)
			if (id of w) is wid then
				set target to contents of w
				set paneList to (get every pane of target)
				set targetPane to item pidx of paneList
				set rootURL of targetPane to chosen
				activate target
				activate targetPane
				do shell script "/usr/bin/open -a Bloom"
				return
			end if
		end repeat
	end tell
	error "Window not found"
end run
EOF
	;;
copy)
	printf '%s' "$arg" | pbcopy && echo "Copied" ;;
open)
	# Folders open in a new Bloom window, files open in their default app
	if [ -d "$arg" ]; then
		ws 'make new window with url n' >/dev/null && front || echo "Could not open folder in Bloom"
	else
		open "$arg" || echo "Could not open item"
	fi ;;
reveal)
	/usr/bin/osascript - "$(dirname "$arg")" "$arg" >/dev/null <<'EOF' && front || echo "Could not show item in Bloom"
on run argv
	set d to item 1 of argv
	set f to item 2 of argv
	tell application "Bloom"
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
	ws 'open front window workspace n' >/dev/null && front || echo "Could not switch workspace" ;;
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
		# A window picked in bwin: "<window id>|<layout>"
		/usr/bin/osascript - "${arg%%|*}" "${arg#*|}" >/dev/null <<'EOF' && front || echo "Could not change layout"
on run argv
	set wid to (item 1 of argv) as integer
	set n to item 2 of argv
	tell application "Bloom"
		repeat with w in (get every window)
			if (id of w) is wid then
				set target to contents of w
				adjust target layout n
				activate target
				return
			end if
		end repeat
	end tell
	error "Window not found"
end run
EOF
	else
		ws 'adjust front window layout n' >/dev/null && front || echo "Could not change layout"
	fi ;;
ws-window)
	ws 'make new window with workspace n' >/dev/null && front || echo "Could not open workspace" ;;
ws-tab)
	ws 'make new tab with workspace n' >/dev/null && front || echo "Could not open workspace" ;;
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
