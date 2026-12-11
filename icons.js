// Hand-drawn icon set for Petit Planet Guide (original drawings, 24×24, filled with currentColor).
// Chunky filled shapes with thick, rounded strokes, so they sit well next to the game's glyphs.
window.PP_ICONS = {
  // ---- categories ----
  fish: '<path d="M3 12c2.6-4.2 6.2-6 10-6 3.2 0 5.6 1.6 7 3.6L23 7v10l-3-2.6C18.6 16.4 16.2 18 13 18c-3.8 0-7.4-1.8-10-6z"/><circle cx="8.2" cy="11" r="1.3" fill="var(--icon-eye,#fff)"/>',
  bugs: '<ellipse cx="12" cy="13.5" rx="2" ry="6"/><path d="M11 8c-2-4-7-5-8.4-3S4 12 10.4 11.6zM13 8c2-4 7-5 8.4-3S20 12 13.6 11.6zM10.6 14.6c-3 .4-6.6 2.6-5.6 4.6s4.4 0 5.8-2.6zM13.4 14.6c3 .4 6.6 2.6 5.6 4.6s-4.4 0-5.8-2.6z"/><path d="M11 7.5 9.4 4M13 7.5l1.6-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>',
  shore: '<ellipse cx="12" cy="15" rx="7" ry="4.6"/><path d="M5.6 12.6C3 12 1.6 9.6 2.4 7.2c.4-1.2 2-1.4 2.2-.2.2 1-.8 1.4-.2 2.6s1.6 1.4 2.4 1.2zM18.4 12.6c2.6-.6 4-3 3.2-5.4-.4-1.2-2-1.4-2.2-.2-.2 1 .8 1.4.2 2.6s-1.6 1.4-2.4 1.2z"/><circle cx="10" cy="10.6" r="1.1"/><circle cx="14" cy="10.6" r="1.1"/><path d="M6 18.4 3.6 20.6M18 18.4l2.4 2.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  plants: '<path d="M11 21v-7.6C11 9 8.4 6.4 3.6 6.4 3.6 11 6.4 13.6 11 13.4"/><path d="M13 21v-6.2c0-4.4 2.6-7.4 7.4-7.4 0 4.6-2.8 7.6-7.4 7.4"/><rect x="10.4" y="12" width="3.2" height="9.6" rx="1.6"/>',
  flower: '<circle cx="12" cy="7" r="3.6"/><circle cx="16.8" cy="10.6" r="3.6"/><circle cx="15" cy="16" r="3.6"/><circle cx="9" cy="16" r="3.6"/><circle cx="7.2" cy="10.6" r="3.6"/><circle cx="12" cy="11.8" r="2.6" fill="var(--icon-eye,#fff)"/>',
  tree: '<circle cx="12" cy="8.4" r="5.6"/><circle cx="7.4" cy="12.4" r="4.2"/><circle cx="16.6" cy="12.4" r="4.2"/><rect x="10.4" y="12" width="3.2" height="10" rx="1.4"/>',
  mushroom: '<path d="M2.6 12.4C2.6 7 7 3.4 12 3.4s9.4 3.6 9.4 9c0 .9-.7 1.4-1.6 1.4H4.2c-.9 0-1.6-.5-1.6-1.4z"/><path d="M9 14.6h6l.6 5.4c.1 1-.7 1.6-1.6 1.6h-4c-.9 0-1.7-.6-1.6-1.6z"/><circle cx="8.4" cy="9" r="1.5" fill="var(--icon-eye,#fff)"/><circle cx="14.6" cy="7.4" r="1.3" fill="var(--icon-eye,#fff)"/>',
  wardrobe: '<path d="M12 2.6a2.4 2.4 0 0 1 2.4 2.4c0 1-.6 1.6-1.4 2.1l-.4.3v1.2l8.2 5.6c1.3.9.7 2.8-.9 2.8H4.1c-1.6 0-2.2-1.9-.9-2.8L11.4 8.6V6.8c0-.6.3-1 .8-1.3.6-.3.8-.5.8-.6a1 1 0 0 0-2 0H9.6A2.4 2.4 0 0 1 12 2.6zM6 18.6h12l-1 2.4H7z"/>',
  all: '<rect x="3" y="3" width="8" height="8" rx="2.4"/><rect x="13" y="3" width="8" height="8" rx="2.4"/><rect x="3" y="13" width="8" height="8" rx="2.4"/><rect x="13" y="13" width="8" height="8" rx="2.4"/>',
  crust: '<ellipse cx="12" cy="15" rx="7" ry="4.6"/><path d="M5.6 12.6C3 12 1.6 9.6 2.4 7.2c.4-1.2 2-1.4 2.2-.2.2 1-.8 1.4-.2 2.6s1.6 1.4 2.4 1.2zM18.4 12.6c2.6-.6 4-3 3.2-5.4-.4-1.2-2-1.4-2.2-.2-.2 1 .8 1.4.2 2.6s-1.6 1.4-2.4 1.2z"/><circle cx="10" cy="10.6" r="1.1"/><circle cx="14" cy="10.6" r="1.1"/><path d="M6 18.4 3.6 20.6M18 18.4l2.4 2.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  shell: '<path d="M12 2.6C6.4 2.6 2.4 7.2 3.4 12.8L8.4 19h7.2l5-6.2C21.6 7.2 17.6 2.6 12 2.6z"/><path d="M12 5v13M8.4 5.8l1.8 12M15.6 5.8l-1.8 12M5 9.6l4.6 8.2M19 9.6l-4.6 8.2" stroke="var(--icon-eye,#fff)" stroke-width="1.1" opacity=".75"/><rect x="8.6" y="18.6" width="6.8" height="3" rx="1.2"/>',
  critters: '<path d="M12 2.2c1 0 1.6 3.8 2.6 5.6 1.8.4 6.4.4 6.8 1.4.3 1-3.4 3.2-4.6 4.8.4 2 2 6 1.2 6.8-.8.6-4-2.2-6-2.6-2 .4-5.2 3.2-6 2.6-.8-.8.8-4.8 1.2-6.8C6 12.4 2.3 10.2 2.6 9.2 3 8.2 7.6 8.2 9.4 7.8 10.4 6 11 2.2 12 2.2z"/><circle cx="12" cy="11.6" r="1.4" fill="var(--icon-eye,#fff)"/><circle cx="12" cy="7.2" r=".8" fill="var(--icon-eye,#fff)"/><circle cx="16.4" cy="10.4" r=".8" fill="var(--icon-eye,#fff)"/><circle cx="7.6" cy="10.4" r=".8" fill="var(--icon-eye,#fff)"/>',
  // Dish kinds
  "Stir-Fry": '<ellipse cx="10" cy="14" rx="8" ry="4.4"/><path d="M17 12.4 22.6 9.6" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M6 10c1-2 3-2.6 4-1.4M11 8.8c1.2-1.8 3-1.6 3.6-.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
  "Stew": '<rect x="4" y="9" width="16" height="11" rx="3.4"/><rect x="2" y="7" width="20" height="2.6" rx="1.3"/><path d="M1.6 12.4h2.4M20 12.4h2.4" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><rect x="10" y="4.4" width="4" height="2.2" rx="1"/>',
  "Grilled Dish": '<path d="M3 21 21 3" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><rect x="4.6" y="13.4" width="6" height="6" rx="2" transform="rotate(-45 7.6 16.4)"/><circle cx="12" cy="12" r="3.2"/><rect x="13.4" y="4.6" width="6" height="6" rx="2" transform="rotate(-45 16.4 7.6)"/>',
  "Soup": '<path d="M3 11h18c0 4.6-3.6 8-9 8s-9-3.4-9-8z"/><rect x="2" y="9" width="20" height="2.4" rx="1.2"/><path d="M8.6 7.4c-.8-1.2.8-2-.1-3.4M12 7.4c-.8-1.2.8-2-.1-3.4M15.4 7.4c-.8-1.2.8-2-.1-3.4" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" fill="none"/>',
  "Dessert": '<path d="M3 13h18v7.4H3z"/><path d="M3 13c0-3 2-5 9-5s9 2 9 5z" opacity=".7"/><path d="M3 16h18" stroke="var(--icon-eye,#fff)" stroke-width="1.4"/><circle cx="12" cy="5" r="2.2"/>',
  "Drink": '<path d="M5 7h14l-1.6 13a2 2 0 0 1-2 1.6H8.6a2 2 0 0 1-2-1.6z"/><path d="M13 7l2.6-5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M6.2 11h11.6" stroke="var(--icon-eye,#fff)" stroke-width="1.4"/>',
  "Fried Food": '<path d="M15 2.6c3.6 0 6.4 2.8 6.4 6.4 0 3-2.6 5.4-5.6 5.2L12.4 17.6l.4 1.4a2 2 0 1 1-3 1.6 2 2 0 1 1-1.6-3l1.4.4L13 14.6C12.4 8.6 12.4 2.6 15 2.6z"/>',
  "Main Dish": '<path d="M2.6 12h18.8c0 4.8-4 8.4-9.4 8.4S2.6 16.8 2.6 12z"/><path d="M5 12c0-3 3-4.6 7-4.6S19 9 19 12z" opacity=".6"/><path d="M14 8.6 21.4 2.6M16.6 9.6l6-5.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  recipes: '<path d="M3 11h18c0 4.6-3.6 8-9 8s-9-3.4-9-8z"/><rect x="2" y="9" width="20" height="2.4" rx="1.2"/><path d="M8.6 7.4c-.8-1.2.8-2-.1-3.4M12 7.4c-.8-1.2.8-2-.1-3.4M15.4 7.4c-.8-1.2.8-2-.1-3.4" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" fill="none"/>',

  // ---- spots ----
  "River": '<path d="M2 8c3-2 5 2 8 0s5-2 8 0 4 0 4 0v3s-1 2-4 0-5-2-8 0-5-2-8 0zM2 14c3-2 5 2 8 0s5-2 8 0 4 0 4 0v3s-1 2-4 0-5-2-8 0-5-2-8 0z"/>',
  "Lowland Lake": '<ellipse cx="12" cy="14" rx="10.4" ry="6.4"/><path d="M14.6 12.4a3.4 2.2 0 1 0 0 .01zM14.6 12.4l3-1.6" fill="var(--icon-eye,#fff)" stroke="var(--icon-eye,#fff)" stroke-width="1"/><path d="M5 15.4h4.6M7.4 17.6h4" stroke="var(--icon-eye,#fff)" stroke-width="1.4" stroke-linecap="round"/>',
  "Mountain Lake": '<path d="M1.5 15 8 4.5l3.6 5.6L14.5 6l8 9z"/><ellipse cx="12" cy="18.2" rx="8.5" ry="3"/>',
  "Waterfall Downstream": '<path d="M5 3h6v12H5zM13 3h6v12h-6z" opacity=".55"/><path d="M8 3v13M11 3v14M14 3v14M17 3v13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="12" cy="19.5" rx="9" ry="2.8"/>',
  "Coastal Waters": '<path d="M1 12c2.2 0 2.8-2.4 5.5-2.4S9.8 12 12 12s2.8-2.4 5.5-2.4S20.8 12 23 12v8H1z"/><circle cx="18" cy="5" r="2.6"/>',
  "Shore": '<path d="M1 15c4-3 8-3 12-1.4S20 15 23 13v8H1z"/><path d="M5 11.4 7 7l2 4.4zM15.5 10.6a2.2 2.2 0 1 1 4.4 0z"/>',
  "Grassland": '<path d="M2 20c1-5 2-8 3-9 .6 3 .6 6 0 9zM7 20c.6-6 2-10 3.6-12 .4 4 .2 8-.6 12zM12.4 20c.8-5 2.2-8 4-9.4.2 3.6-.4 7-1.4 9.4zM17.6 20c.6-3.6 1.8-6 3.4-7 0 2.6-.4 5-1 7z"/>',
  "Aerial": '<path d="M3 9c3.6-1.4 6.6-1.4 9 0s5.4 1.4 9 0M3 14c3.6-1.4 6.6-1.4 9 0s5.4 1.4 9 0M6 19c2.4-1 4.4-1 6 0" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" fill="none"/>',
  "Near Flowers": '<circle cx="12" cy="7" r="2.6"/><circle cx="8.2" cy="9.6" r="2.6"/><circle cx="15.8" cy="9.6" r="2.6"/><circle cx="9.6" cy="13.4" r="2.6"/><circle cx="14.4" cy="13.4" r="2.6"/><circle cx="12" cy="10.6" r="2" fill="var(--icon-eye,#fff)"/><path d="M12 15.5V22" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  "Near Shrubs": '<path d="M3 19c-1.6-3 .4-6.4 3.4-6.4.2-3.4 3.6-5.6 6.6-4 2.6-1.6 6.4.2 6.4 3.6 2.6.4 3.6 3.8 2 6.8z"/>',
  "Tree Trunk": '<path d="M9 22c.6-4 .6-9 0-14h6c-.6 5-.6 10 0 14z"/><path d="M5 10C2.6 8.6 3 4.6 6.4 4.4 7.4 1.6 11 1 12.6 3c2-1.8 5.6-.6 5.6 2.2 3 .6 3 4.6.4 5z"/>',
  "Ore": '<path d="M3 19 6 9.6l5-4.6 6.6 2 3.4 8-4 4z"/><path d="M9 11.6 12 9.2l2.2 2.6-2.6 2.4z" fill="var(--icon-eye,#fff)" opacity=".85"/>',
  "Near Crops": '<path d="M12 22V9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 10c-3.4 0-5.4-2.4-5.6-5.8C9.8 4.4 12 6.6 12 10zM12 14c3.4 0 5.4-2.4 5.6-5.8-3.4.2-5.6 2.4-5.6 5.8zM12 17.6c-3 0-4.8-2-5-5 3 .2 5 2 5 5z"/>',
  "Near Cliffs": '<path d="M2 21V8l4-4h5l2 4 4 1 5 5v7z"/><path d="M6 12h4M9 16h5" stroke="var(--icon-eye,#fff)" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>',

  // ---- time / weather / seasons ----
  day: '<circle cx="12" cy="12" r="4.6"/><path d="M12 1.6v3M12 19.4v3M1.6 12h3M19.4 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  night: '<path d="M14.6 2.4A9.6 9.6 0 1 0 21.6 15 7.6 7.6 0 0 1 14.6 2.4z"/>',
  allday: '<circle cx="12" cy="12" r="9.4"/><path d="M12 6.6V12l3.6 2.4" stroke="var(--icon-eye,#fff)" stroke-width="2" stroke-linecap="round" fill="none"/>',
  clear: '<circle cx="9" cy="9" r="4"/><path d="M7 20c-3 0-4.6-2-4.2-4.2.4-2 2.4-3 4.2-2.6.8-2.6 3.4-4 6-3.2 2.2.6 3.4 2.4 3.4 4.4 2.2-.2 4 1.2 4 3s-1.4 2.6-3 2.6z"/>',
  rainy: '<path d="M6.4 14C3.6 14 2 12.2 2.4 10c.4-2 2.4-3 4.2-2.6.8-2.6 3.4-4 6-3.2 2.2.6 3.4 2.4 3.4 4.4 2.2-.2 4 1.2 4 3S18.6 14 17 14z"/><path d="M7 17.4 6 20.6M12 17.4l-1 3.2M17 17.4l-1 3.2" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  snowy: '<path d="M12 2v20M3.4 7l17.2 10M3.4 17 20.6 7" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M9.6 3.4 12 5.6l2.4-2.2M9.6 20.6 12 18.4l2.4 2.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
  spring: '<circle cx="12" cy="6.6" r="3.2"/><circle cx="6.8" cy="10.4" r="3.2"/><circle cx="17.2" cy="10.4" r="3.2"/><circle cx="8.8" cy="16.4" r="3.2"/><circle cx="15.2" cy="16.4" r="3.2"/><circle cx="12" cy="12" r="2.4" fill="var(--icon-eye,#fff)"/>',
  summer: '<circle cx="12" cy="12" r="5.4"/><path d="M12 1.6v3M12 19.4v3M1.6 12h3M19.4 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  autumn: '<path d="M12 2.4 14 7l4-1.6-1 4.4 4 1.4-3.4 3 1.4 3.6-4.4-.6L12 21.6 11.4 17.2 7 17.8l1.4-3.6L5 11.2l4-1.4-1-4.4L12 7z"/><path d="M12 22v-8" stroke="var(--icon-eye,#fff)" stroke-width="1.2"/>',
  winter: '<path d="M12 2v20M3.4 7l17.2 10M3.4 17 20.6 7" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><circle cx="12" cy="12" r="2.6"/>',
  allyear: '<rect x="3" y="4.6" width="18" height="16.4" rx="3.4"/><path d="M3 9.6h18" stroke="var(--icon-eye,#fff)" stroke-width="1.6"/><path d="M8 2.6v4M16 2.6v4" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="m8.6 15 2.4 2.2 4.4-4.4" stroke="var(--icon-eye,#fff)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',

  // ---- where ----
  home: '<path d="M3 11.4 12 3.6l9 7.8V20a1.6 1.6 0 0 1-1.6 1.6H15v-6H9v6H4.6A1.6 1.6 0 0 1 3 20z"/>',
  rocket: '<path d="M12 2c3.6 2.4 5 6.6 4.2 11.6l2.8 3-1.6 3.4-3.2-2.2H9.8L6.6 20 5 16.6l2.8-3C7 8.6 8.4 4.4 12 2z"/><circle cx="12" cy="9.4" r="2" fill="var(--icon-eye,#fff)"/>',
  boat: '<path d="M2.6 14h18.8l-2.8 5.6H5.4z"/><path d="M11.4 2.6V13H4.2zM12.8 5.4V13h5.4z"/>',

  // ---- ui ----
  star: '<path d="M12 2.4c.9 4.6 2 6.6 9.6 7.6-6 1.6-7.2 3.6-7.6 11.6-2-6.4-3.6-7.4-10-6.8C8.6 12 9.6 9.6 12 2.4z"/>',
  // Vignettes: the game's Vignette icon redrawn as a silhouette (map with its grid, a bush, a sparkle)
  vignettes: '<defs><mask id="ppvgm"><rect width="24" height="24" fill="#fff"/><circle cx="17.6" cy="17.6" r="4.9"/><circle cx="20.6" cy="18.9" r="4"/><circle cx="15.2" cy="19.8" r="3.7"/><circle cx="18.6" cy="20.6" r="3.9000000000000004"/><path d="M20.4 0C21.631999999999998 3.168 21.631999999999998 3.168 24.799999999999997 4.4C21.631999999999998 5.632000000000001 21.631999999999998 5.632000000000001 20.4 8.8C19.168 5.632000000000001 19.168 5.632000000000001 15.999999999999998 4.4C19.168 3.168 19.168 3.168 20.4 0z"/></mask></defs><path mask="url(#ppvgm)" fill-rule="evenodd" d="M4.6 4.4h13.2a2.2 2.2 0 0 1 2.2 2.2v11.8a2.2 2.2 0 0 1-2.2 2.2H4.6a2.6 2.6 0 0 1-2.6-2.6V7a2.6 2.6 0 0 1 2.6-2.6zM4.2 6.4h.9v12.2h-.9zM6.1 6.1h10.8v10.8H6.1zM6.9 6.9h2.6v2.6h-2.6zM10.3 6.9h2.6v2.6h-2.6zM13.7 6.9h2.6v2.6h-2.6zM6.9 10.3h2.6v2.6h-2.6zM10.3 10.3h2.6v2.6h-2.6zM13.7 10.3h2.6v2.6h-2.6zM6.9 13.7h2.6v2.6h-2.6zM10.3 13.7h2.6v2.6h-2.6zM13.7 13.7h2.6v2.6h-2.6z"/><circle cx="17.6" cy="17.6" r="3.6"/><circle cx="20.6" cy="18.9" r="2.7"/><circle cx="15.2" cy="19.8" r="2.4"/><circle cx="18.6" cy="20.6" r="2.6"/><path d="M20.4 1.2000000000000002C21.296 3.5040000000000004 21.296 3.5040000000000004 23.599999999999998 4.4C21.296 5.296 21.296 5.296 20.4 7.6000000000000005C19.503999999999998 5.296 19.503999999999998 5.296 17.2 4.4C19.503999999999998 3.5040000000000004 19.503999999999998 3.5040000000000004 20.4 1.2000000000000002z"/>',
  sparkle: '<path d="M12 1.6c1 6.4 3.6 9.4 10.4 10.4-6.8 1-9.4 4-10.4 10.4-1-6.4-3.6-9.4-10.4-10.4C8.4 11 11 8 12 1.6z"/>',
  check: '<path d="m4.4 12.6 4.6 4.6L19.6 6.6" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  lock: '<rect x="4.4" y="10.4" width="15.2" height="11" rx="3"/><path d="M8 10.4V7.6a4 4 0 0 1 8 0v2.8" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  search: '<circle cx="10.4" cy="10.4" r="6.4" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="m15.4 15.4 5.6 5.6" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
  filter: '<path d="M3 5h18l-7 8v6.4l-4 2V13z"/>',
  close: '<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>',
  chevron: '<path d="m8.6 4.6 7.4 7.4-7.4 7.4" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  omnidex: '<path d="M4 4.4C4 3.1 5 2 6.4 2H19a1 1 0 0 1 1 1v15.4a1 1 0 0 1-1 1H6.4a1.4 1.4 0 1 0 0 2.6H19" stroke="currentColor" stroke-width="2.8" fill="none" stroke-linecap="round"/><path d="M4 4.4C4 3.1 5 2 6.4 2H19a1 1 0 0 1 1 1v15.4a1 1 0 0 1-1 1H6.4c-1 0-1.8.4-2.4 1z"/><path d="M12 6.4c.5 2.4 1.2 3.2 4 3.6-2.8.6-3.4 1.4-4 4-.6-2.6-1.2-3.4-4-4 2.8-.4 3.5-1.2 4-3.6z" fill="var(--icon-eye,#fff)"/>',
  net: '<circle cx="9" cy="9" r="6.6" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M5 6.4 13 11.6M5.6 11.8l7-6.2M9 2.4v13.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/><path d="m13.8 13.8 7.4 7.4" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  cook: '<path d="M3 11h18c0 4.6-3.6 8-9 8s-9-3.4-9-8z"/><rect x="2" y="9" width="20" height="2.4" rx="1.2"/><path d="M8.6 7.4c-.8-1.2.8-2-.1-3.4M12 7.4c-.8-1.2.8-2-.1-3.4M15.4 7.4c-.8-1.2.8-2-.1-3.4" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" fill="none"/>',
  settings: '<path d="M10.4 2h3.2l.6 2.8 2 .9 2.4-1.6 2.3 2.3-1.6 2.4.9 2 2.8.6v3.2l-2.8.6-.9 2 1.6 2.4-2.3 2.3-2.4-1.6-2 .9-.6 2.8h-3.2l-.6-2.8-2-.9-2.4 1.6-2.3-2.3 1.6-2.4-.9-2L2 13.6v-3.2l2.8-.6.9-2-1.6-2.4 2.3-2.3 2.4 1.6 2-.9z"/><circle cx="12" cy="12" r="3.4" fill="var(--icon-eye,#fff)"/>',
  coin: '<circle cx="12" cy="12" r="9.4"/><path d="M12 6.6c.5 2.6 1.3 3.5 4.4 4-3 .6-3.8 1.4-4.4 4.4-.6-3-1.4-3.8-4.4-4.4 3.1-.5 3.9-1.4 4.4-4z" fill="var(--icon-eye,#fff)"/>'
};

// Returns an <svg> element for an icon name.
// Official category symbols from the game's Omnidex top bar (© COGNOSPHERE), used as colour masks so
// they follow the app's colours like the drawn icons.
window.PP_MASKS = { fish: "icons/cat-fish.png", bugs: "icons/cat-bugs.png", shore: "icons/cat-shore.png", recipes: "icons/cat-recipes.png",
  "type-simple": "icons/type-simple.png", "type-signature": "icons/type-signature.png",
  "type-banquet": "icons/type-banquet.png", "type-secret": "icons/type-secret.png",
  // the game's sprout (Vegetables, and Plants in the Omnidex) and apple (Fruit), cut from the owner's screenshots
  "ing-veg": "icons/ing-vegetables.png", plants: "icons/cat-plants.png", furniture: "icons/cat-furniture.png",
  // the Omnidex Plants tabs (crops, flowers, wild, mushrooms), cut from the owner's screenshot
  "pl-crops": "icons/pl-crops.png", "pl-flowers": "icons/pl-flowers.png", "pl-wild": "icons/pl-wild.png", "pl-mushrooms": "icons/pl-mushrooms.png", "ing-fruit": "icons/ing-fruit.png",
  // Location icons: Coastal Waters, Lowland Lake, Near Crops, Near Flowers and Grassland cut from the owner's
  // pictures; the others drawn to match (thick rounded shapes, cut-in details). River keeps its drawn icon above.
  "Coastal Waters": "icons/loc-coastal-waters.png", "Lowland Lake": "icons/loc-lowland-lake.png",
  "Near Crops": "icons/loc-near-crops.png", "Near Flowers": "icons/loc-near-flowers.png", "Grassland": "icons/loc-grassland.png",
  "Mountain Lake": "icons/loc-mountain-lake.png", "Waterfall Downstream": "icons/loc-waterfall-downstream.png",
  "Tree Trunk": "icons/loc-tree-trunk.png", "Shore": "icons/loc-shore.png", "Aerial": "icons/loc-aerial.png",
  "Near Shrubs": "icons/loc-near-shrubs.png", "Near Cliffs": "icons/loc-near-cliffs.png" };

window.ppIcon = function (name, cls) {
  const body = window.PP_ICONS[name] || window.PP_ICONS.sparkle;
  const wrap = document.createElement("span");
  wrap.className = "ico" + (cls ? " " + cls : "");
  wrap.setAttribute("aria-hidden", "true");
  if (window.PP_MASKS[name]) {
    wrap.classList.add("mask");
    wrap.style.setProperty("--mask", "url(" + window.PP_MASKS[name] + ")");
    return wrap;
  }
  wrap.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor">' + body + "</svg>";
  return wrap;
};
