#!/bin/bash
# Use the icon of the installed Bloom app as the workflow icon
[ -f icon.png ] && exit 0
app="/Applications/Bloom.app"
name=$(/usr/bin/defaults read "$app/Contents/Info" CFBundleIconFile 2>/dev/null) || exit 0
/usr/bin/sips -s format png -Z 256 "$app/Contents/Resources/${name%.icns}.icns" --out icon.png >/dev/null 2>&1
exit 0
