# Search, Recent and Favorites

On 7 December 2026 I opened [JellyKit](https://jellykit.site/) in a fresh Chrome profile at 1440 × 900. I checked the empty views, starred Image Compressor and Image Resizer, uploaded a synthetic PNG to Resizer, revisited Compressor and reloaded both library pages.

## Command palette

Cmd+K opened a roughly 720 px wide dialog near the top of the viewport. The empty profile showed categories before tools. Each result had a colored icon, a title and a short description. Typing `resize` narrowed the list to matching tools. Escape dismissed search. The footer showed keyboard controls and the catalog size. After starring two tools and opening the PNG, those two favorites appeared first, followed by the recent file and then categories.

## Recent

[Recent](https://jellykit.site/recent/) separated files from tools. The PNG row showed a thumbnail, name, size, age, tool and a removal control. Image Compressor moved ahead of Image Resizer after the second visit, with a count of two. Both lists survived a reload. Selecting the PNG opened Resizer and asked for the file again. Settings offered optional retained file copies, off by default.

## Favorites

[Favorites](https://jellykit.site/favorites/) suggested starter tools when empty. Starring from the tool header pinned both tools in the order I starred them. Their cards survived reloading the page, and starred tools also appeared in search. I also removed a star from the tool header. A second, already-open Favorites tab still showed the old list during a short observation, then showed the empty state on reload.

## Local Toolkit implementation

Available tools, planned directory entries and categories share a colored icon vocabulary. The command palette only launches available tools. The Recent screen retains up to 30 distinct tools with counts and up to 30 file entries. File previews are at most 96 × 72 px. Optional copies use IndexedDB, are limited to 25 MiB per file and are removed when the file entry is removed or copies are disabled. Existing favorites and tool IDs are migrated on read. Older history had no timestamp or count, so it starts at one recorded visit and displays “Earlier.”
