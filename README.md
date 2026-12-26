# Bloom for Alfred

Alfred workflow for the [Bloom](https://bloomapp.club) file manager. Version 0.3.5.

| Keyword | Name | Keys |
|---|---|---|
| `bsel` | Selected Items | ↩ folder in new Bloom window (files open normally), ⌘ copy path, ⌥ open in Terminal |
| `bws` | Workspaces | ↩ switch, ⌘ new window, ⌥ new tab, ⇧ duplicate, ⌃ remove |
| `bf` | Search Front Folder | ↩ folder in new Bloom window (files open normally), ⌘ copy path, ⌥ show in Bloom |
| `bl` | Window Layout | ↩ apply to front window |
| `bloom` | Command list | ↩ start the command |

Keywords, Terminal app and search depth are set in the workflow configuration.

## Development

`./dev.sh` builds `dist/Bloom.alfredworkflow` and opens it (Alfred asks to import or replace).
`./dev.sh --sync` copies the files into the installed workflow with no prompt (import it once first).
`./dev.sh --build` only builds the package.
