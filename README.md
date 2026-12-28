# Bloom for Alfred

Alfred workflow for the [Bloom](https://bloomapp.club) file manager. Version 0.6.0.

| Keyword | Name | Keys |
|---|---|---|
| `bsel` | Selected Items | ↩ folder in new Bloom window (files open normally), ⌘ copy path, ⌥ open in Terminal |
| `bws` | Workspaces | ↩ switch, ⌘ new window, ⌥ new tab, ⇧ duplicate, ⌃ remove |
| `bf` | Search Front Folder | ↩ folder in new Bloom window (files open normally), ⌘ copy path, ⌥ show in Bloom |
| `bl` | Window Layout | ↩ apply to front window |
| `bwin` | Windows | ↩ activate window, ⌘ copy path, ⌥ choose layout for that window |
| `bdir` | Directories / Panes | ↩ activate pane, ⌘ copy path, ⌥ open in new window, ⌃ go to folder |
| `bloom` | Command list | ↩ start the command |

Universal Action **Open in Bloom**: select files or folders, then run Alfred's Universal Actions. Folders open in a new window; files are selected in a new window on their parent folder.

`bwin` lists open Bloom windows with their root folder, pane count, and detected current layout. Press Return to activate a window; press ⌥ Return to open the layout picker for that specific window. The current layout is marked in the picker. `bdir` lists panes grouped by window; press Return to activate the chosen pane.

Keywords, Terminal app and search depth are set in the workflow configuration.

## Development

`./dev.sh` builds `dist/Bloom.alfredworkflow` and opens it (Alfred asks to import or replace).
`./dev.sh --sync` copies the files into the installed workflow with no prompt (import it once first).
`./dev.sh --build` only builds the package.
