#!/bin/bash
# Universal Action "Open in Bloom": each folder opens in a new window; files are selected
# in a new window on their parent folder.
export LANG=en_US.UTF-8

# Alfred may pass several items as separate arguments or as one tab-separated string
items=()
for a in "$@"; do
	IFS=$'\t' read -r -a parts <<<"$a"
	items+=("${parts[@]}")
done

/usr/bin/osascript - "${items[@]}" >/dev/null <<'EOF' && /usr/bin/open -a Bloom || echo "Could not open in Bloom"
on run argv
	set dirs to {}
	set groups to {}
	repeat with a in argv
		set p to contents of a
		if (do shell script "[ -d " & quoted form of p & " ] && echo dir || echo file") is "dir" then
			set end of dirs to p
		else
			set d to do shell script "dirname " & quoted form of p
			set found to false
			repeat with g in groups
				if (dirPath of g) is d then
					set end of (fileList of g) to p
					set found to true
				end if
			end repeat
			if not found then set end of groups to {dirPath:d, fileList:{p}}
		end if
	end repeat
	tell application "Bloom"
		repeat with d in dirs
			make new window with url (contents of d)
		end repeat
		repeat with g in groups
			make new window with url (dirPath of g)
			delay 0.5
			tell front window to select files (fileList of g)
		end repeat
	end tell
	return ""
end run
EOF
