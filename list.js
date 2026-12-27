function run(argv) {
  var LAYOUTS = {
    "single": "Single pane", "l1r1": "Left 1 · Right 1", "t1b1": "Top 1 · Bottom 1",
    "l1m1r1": "Left 1 · Middle 1 · Right 1", "t1m1b1": "Top 1 · Middle 1 · Bottom 1",
    "h4x1": "4 columns", "v4x1": "4 rows", "l1r2": "Left 1 · Right 2", "l2r1": "Left 2 · Right 1",
    "t1b2": "Top 1 · Bottom 2", "t2b1": "Top 2 · Bottom 1", "g2x2": "Grid 2 × 2"
  }
  function icon(layout) { return { path: "icons/" + layout + ".png" } }
  function layoutFromGeometry(raw) {
    var panes = (raw || "").split(";").filter(function (x) { return x.length > 0 }).map(function (x) {
      var p = x.split(",").map(Number)
      return { x: p[0], y: p[1], width: p[2], height: p[3] }
    }).filter(function (p) { return isFinite(p.x) && isFinite(p.y) && isFinite(p.width) && isFinite(p.height) })
    if (!panes.length) return ""
    if (panes.length === 1) return "single"
    function distinct(key) {
      var values = panes.map(function (p) { return p[key] }).sort(function (a, b) { return a - b })
      return values.filter(function (v, i) { return i === 0 || Math.abs(v - values[i - 1]) > 10 })
    }
    var xs = distinct("x"), ys = distinct("y")
    if (panes.length === 2) {
      if (ys.length >= 2 && xs.length === 1) return "t1b1"
      if (xs.length >= 2 && ys.length === 1) return "l1r1"
      return Math.abs(panes[0].y - panes[1].y) > Math.abs(panes[0].x - panes[1].x) ? "t1b1" : "l1r1"
    }
    if (panes.length === 3) {
      if (xs.length === 3 && ys.length === 1) return "l1m1r1"
      if (xs.length === 1 && ys.length === 3) return "t1m1b1"
      var byHeight = panes.slice().sort(function (a, b) { return b.height - a.height })
      if (byHeight[0].height > byHeight[1].height + 10) return byHeight[0].x <= xs[0] + 10 ? "l1r2" : "l2r1"
      var byWidth = panes.slice().sort(function (a, b) { return b.width - a.width })
      if (byWidth[0].width > byWidth[1].width + 10) return byWidth[0].y >= ys[ys.length - 1] - 10 ? "t1b2" : "t2b1"
      return xs.length >= ys.length ? "l1m1r1" : "t1m1b1"
    }
    if (panes.length === 4) {
      if (xs.length === 4 && ys.length === 1) return "h4x1"
      if (ys.length === 4 && xs.length === 1) return "v4x1"
      return "g2x2"
    }
    return "g2x2"
  }
  function quote(s) { return "'" + s.split("'").join("'\\''") + "'" }
  var app = Application.currentApplication()
  app.includeStandardAdditions = true
  function osa(script) {
    return app.doShellScript("/usr/bin/osascript -e " + quote(script), { alteringLineEndings: false })
  }
  function invalid(title, sub) {
    return JSON.stringify({ items: [{ title: title, subtitle: sub, valid: false }] })
  }
  function item(title, sub, arg, action, mods) {
    var out = { title: title, subtitle: sub, arg: arg, variables: { action: action }, mods: {} }
    for (var key in mods) {
      out.mods[key] = { subtitle: mods[key][1], arg: arg, variables: { action: mods[key][0] } }
    }
    return out
  }
  try {
    if (argv[0] === "selection") {
      var raw = osa([
        'tell application "Bloom"',
        'set sel to selection of front window',
        'set hfs to {}',
        'repeat with i from 1 to (length of sel)',
        'set end of hfs to (item i of sel) as text',
        'end repeat',
        'end tell',
        'set out to ""',
        'repeat with p in hfs',
        'set out to out & POSIX path of (contents of p) & linefeed',
        'end repeat',
        'return out'
      ].join("\n"))
      var paths = raw.split("\n").filter(function (p) { return p.length > 0 })
        .map(function (p) { return p.replace(/\/+$/, "") })
      if (!paths.length) return invalid("Nothing selected in Bloom", "Select files or folders first")
      var mods = {
        cmd: ["copy", "Copy path"],
        alt: ["terminal", "Open in Terminal"]
      }
      var items = paths.map(function (p) {
        var name = p.split("/").pop()
        var it = item(name, p, p, "open", mods)
        it.type = "file"
        it.match = name + " " + p
        return it
      })
      if (paths.length > 1) {
        items.unshift(item("All " + paths.length + " items", "Copy all paths", paths.join("\n"), "copy", {}))
      }
      return JSON.stringify({ items: items })
    }
    if (argv[0] === "windows") {
      var rawWindows = osa([
        'if application "Bloom" is not running then return ""',
        'set rs to character id 30',
        'set us to character id 31',
        'tell application "Bloom"',
        'set outList to {}',
        'set i to 0',
        'repeat with winRef in (get every window)',
        'set i to i + 1',
        'set w to contents of winRef',
        'try',
        'set wid to id of w as text',
        'on error',
        'set wid to i as text',
        'end try',
        'try',
        'set wname to name of w as text',
        'on error',
        'set wname to "(untitled)"',
        'end try',
        'try',
        'set wpath to rootPath of w as text',
        'on error',
        'set wpath to ""',
        'end try',
        'set pcount to 0',
        'set pgeom to ""',
        'repeat with paneRef in (get every pane of w)',
        'set pcount to pcount + 1',
        'set p to contents of paneRef',
        'try',
        'set pgeom to pgeom & (originX of p as text) & "," & (originY of p as text) & "," & (width of p as text) & "," & (height of p as text) & ";"',
        'end try',
        'end repeat',
        'set end of outList to wid & us & wname & us & wpath & us & (pcount as text) & us & pgeom',
        'end repeat',
        'set AppleScript\'s text item delimiters to rs',
        'return outList as text',
        'end tell'
      ].join("\n"))
      var winRows = rawWindows.split(String.fromCharCode(30)).filter(function (l) { return l.length > 0 })
      if (!winRows.length) return invalid("No Bloom windows found", "Open a window in Bloom first")
      return JSON.stringify({ items: winRows.map(function (line) {
        var p = line.split(String.fromCharCode(31))
        var wid = p[0], name = p[1] || "(untitled)", path = p[2] || "", count = p[3] || "0"
        var currentLayout = layoutFromGeometry(p[4] || "")
        var currentLabel = LAYOUTS[currentLayout] || ""
        var subtitle = path + (path ? " · " : "") + count + " panes" + (currentLabel ? " · " + currentLabel : "")
        var it = item(name, subtitle, wid, "activate-window", {
          alt: ["", "Change this window's layout"]
        })
        // Alt goes straight to the keyword-less layout picker, with an empty query
        it.mods.alt = { subtitle: "Change this window's layout", arg: "", variables: { target_window: wid } }
        if (path) it.mods.cmd = { subtitle: "Copy folder path", arg: path, variables: { action: "copy" } }
        it.match = name + " " + path
        it.icon = currentLayout ? icon(currentLayout) : { path: "icon.png" }
        return it
      }) })
    }
    if (argv[0] === "panes") {
      var rawPanes = osa([
        'if application "Bloom" is not running then return ""',
        'set rs to character id 30',
        'set us to character id 31',
        'tell application "Bloom"',
        'set outList to {}',
        'set i to 0',
        'repeat with winRef in (get every window)',
        'set i to i + 1',
        'set w to contents of winRef',
        'try',
        'set wid to id of w as text',
        'on error',
        'set wid to i as text',
        'end try',
        'try',
        'set wname to name of w as text',
        'on error',
        'set wname to "(untitled)"',
        'end try',
        'set j to 0',
        'repeat with paneRef in (get every pane of w)',
        'set j to j + 1',
        'set p to contents of paneRef',
        'try',
        'set pname to name of p as text',
        'on error',
        'set pname to "(untitled)"',
        'end try',
        'try',
        'set ppath to rootPath of p as text',
        'on error',
        'set ppath to ""',
        'end try',
        'set end of outList to wid & us & (i as text) & us & wname & us & (j as text) & us & pname & us & ppath',
        'end repeat',
        'end repeat',
        'set AppleScript\'s text item delimiters to rs',
        'return outList as text',
        'end tell'
      ].join("\n"))
      var paneRows = rawPanes.split(String.fromCharCode(30)).filter(function (l) { return l.length > 0 })
      if (!paneRows.length) return invalid("No Bloom panes found", "Open a window in Bloom first")
      var groups = {}
      paneRows.forEach(function (line) {
        var p = line.split(String.fromCharCode(31))
        var wid = p[0], winIndex = p[1], winName = p[2] || "Window " + winIndex
        var paneIndex = p[3], paneName = p[4] || "(untitled)", path = p[5] || ""
        if (!groups[wid]) groups[wid] = { name: winName, rows: [] }
        groups[wid].rows.push({ paneIndex: paneIndex, paneName: paneName, path: path })
      })
      var items = []
      Object.keys(groups).forEach(function (wid) {
        var group = groups[wid]
        group.rows.forEach(function (p) {
          var arg = wid + "|" + p.paneIndex
          var it = item(p.paneName, group.name + " · Pane " + p.paneIndex + " · " + p.path, arg, "activate-pane", {})
          if (p.path) {
            it.mods.cmd = { subtitle: "Copy folder path", arg: p.path, variables: { action: "copy" } }
            it.mods.alt = { subtitle: "Open folder in a new window", arg: p.path, variables: { action: "open" } }
          }
          it.mods.ctrl = { subtitle: "Go to another folder in this pane", arg: arg, variables: { action: "pane-goto" } }
          it.match = group.name + " " + p.paneName + " " + p.path
          it.icon = { path: "icon.png" }
          items.push(it)
        })
      })
      return JSON.stringify({ items: items })
    }
    if (argv[0] === "help") {
      var commands = [
        ["kw_sel", "bsel", "Selected Items", "↩ new window · ⌘ copy path · ⌥ Terminal"],
        ["kw_ws", "bws", "Workspaces", "↩ switch · ⌘ window · ⌥ tab · ⇧ duplicate · ⌃ remove"],
        ["kw_find", "bf", "Search Front Folder", "↩ new window · ⌘ copy path · ⌥ show in Bloom"],
        ["kw_layout", "bl", "Window Layout", "Change the front window layout"],
        ["kw_windows", "bwin", "Windows", "↩ activate · ⌘ copy path · ⌥ layout"],
        ["kw_panes", "bdir", "Directories / Panes", "↩ activate · ⌘ copy path · ⌥ new window · ⌃ go to folder"]
      ]
      return JSON.stringify({ items: commands.map(function (c) {
        var key = app.systemAttribute(c[0]) || c[1]
        var it = item(c[2] + " (" + key + ")", c[3], key + " ", "run", {})
        it.match = c[2] + " " + key
        it.icon = { path: "icon.png" }
        return it
      }) })
    }
    if (argv[0] === "layouts" || argv[0] === "window-layouts") {
      var targetWindow = argv[0] === "window-layouts" ? app.systemAttribute("target_window") : ""
      var currentLayout = ""
      if (targetWindow) {
        try {
          currentLayout = layoutFromGeometry(osa([
            'set outText to ""',
            'tell application "Bloom"',
            'repeat with w in (get every window)',
            'if (id of w) is ' + parseInt(targetWindow, 10) + ' then',
            'repeat with p in (get every pane of w)',
            'set outText to outText & (originX of p as text) & "," & (originY of p as text) & "," & (width of p as text) & "," & (height of p as text) & ";"',
            'end repeat',
            'end if',
            'end repeat',
            'end tell',
            'return outText'
          ].join("\n")))
        } catch (e) {
          // The current-layout tick is optional, so still show the picker
        }
      }
      return JSON.stringify({ items: Object.keys(LAYOUTS).map(function (k) {
        var isCurrent = k === currentLayout
        var title = LAYOUTS[k] + (isCurrent ? " ✓ Current" : "")
        var subtitle = isCurrent ? "Already applied to this window" : (targetWindow ? "Apply to selected window" : "Apply to front window")
        var it = item(title, subtitle, targetWindow ? (targetWindow + "|" + k) : k, "layout", {})
        it.match = k + " " + LAYOUTS[k] + (isCurrent ? " current" : "")
        it.icon = icon(k)
        return it
      }) })
    }
    if (argv[0] === "search") {
      var root = osa('tell application "Bloom" to get rootPath of front window')
        .replace(/[\r\n]+$/, "").replace(/\/+$/, "")
      var query = (argv[1] || "").trim()
      var depth = query ? (parseInt(app.systemAttribute("search_depth"), 10) || 5) : 1
      var pattern = "*" + query.replace(/[\\*?\[\]]/g, "\\$&") + "*"
      var found = app.doShellScript("/usr/bin/find " + quote(root + "/") + " -mindepth 1 -maxdepth " + depth +
        " -name '.*' -prune -o -iname " + quote(pattern) + " -print 2>/dev/null | /usr/bin/head -n 100",
        { alteringLineEndings: false }).split("\n").filter(function (p) { return p.length > 0 })
      if (!found.length) return invalid("No matches", "Searched in " + root)
      return JSON.stringify({ items: found.map(function (p) {
        p = p.replace(/\/{2,}/g, "/")
        var it = item(p.split("/").pop(), p.slice(root.length + 1), p, "open", {
          cmd: ["copy", "Copy path"],
          alt: ["reveal", "Show in Bloom"]
        })
        it.type = "file"
        it.icon = { type: "fileicon", path: p }
        return it
      }) })
    }
    var ws = osa([
      'tell application "Bloom"',
      'set out to ""',
      'repeat with s in (get every workspace)',
      'set out to out & (name of s) & (character id 9) & (layout of s) & linefeed',
      'end repeat',
      'end tell',
      'return out'
    ].join("\n")).split("\n").filter(function (l) { return l.length > 0 })
    if (!ws.length) return invalid("No workspaces found", "Save one in Bloom first")
    return JSON.stringify({ items: ws.map(function (line) {
      var parts = line.split("\t")
      var it = item(parts[0], (LAYOUTS[parts[1]] || parts[1]) + " · Switch front window", parts[0], "ws-switch", {
        cmd: ["ws-window", "Open in new window"],
        alt: ["ws-tab", "Open in new tab"],
        shift: ["ws-duplicate", "Duplicate workspace"],
        ctrl: ["ws-remove", "Remove workspace (asks first)"]
      })
      it.match = parts[0]
      if (LAYOUTS[parts[1]]) it.icon = icon(parts[1])
      return it
    }) })
  } catch (e) {
    return invalid("Could not read from Bloom", String(e.message || e))
  }
}
