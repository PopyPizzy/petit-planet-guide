// Petit Planet — flower breeding: which two flowers of the same kind grow a new colour.
// [what grows, parent 1, parent 2], by colour name (the flower's kind is added by breeding.js).
// Pairs from NiaDB (meowdb.com, used with permission); the gold pairs and Blush Dwarf Dahlia from
// Bunnyxo (@hey.bunnyxo), used with permission.
window.PP_DATA = window.PP_DATA || {};
window.PP_DATA.breeding = {
  "Lily": [["Golden Yellow", "White", "Yellow"], ["Mauve", "Teal", "Teal"], ["Black Velvet", "Mauve", "Mauve"]],
  "King Protea": [["Blush", "Purple", "White"], ["Russet", "Red", "Red"], ["Sunset", "Russet", "Russet"]],
  "Bellflower": [["Coral", "White", "White"], ["Sky Blue", "Teal", "Yellow"], ["Rose Pink", "Coral", "Yellow"], ["Starlace", "Rose Pink", "Sky Blue"]],
  "Amaryllis": [["Blush", "Red", "White"], ["Canary", "Orange", "Orange"], ["Lime", "Canary", "Canary"]],
  "Sunflower": [["Tangerine", "Red", "Yellow"], ["Cream", "Green", "Green"], ["Pastel Pink", "Cream", "Tangerine"]],
  "Daisy": [["Pastel Pink", "White", "Yellow"], ["Lime", "Teal", "Teal"], ["Violet", "Lime", "Pastel Pink"]],
  "Mooncycle Rose": [["Mauve", "Blue", "Pink"], ["Cream", "Teal", "Teal"], ["Black Velvet", "Mauve", "Mauve"]],
  "Dwarf Dahlia": [["Cream", "Teal", "Yellow"], ["Pastel Pink", "Orange", "Yellow"], ["Amethyst", "Pastel Pink", "Pastel Pink"], ["Blush", "Cream", "Pastel Pink"]],
  "Canna": [["Saffron", "Yellow", "Yellow"], ["Blush", "Orange", "Red"], ["Jade Gold", "Saffron", "Saffron"], ["Champagne", "Jade Gold", "Blush"]],
  "Moss Rose": [["Fuchsia", "Purple", "White"], ["Tangerine", "Purple", "Yellow"], ["Blush", "Fuchsia", "White"], ["Alpenglow", "Blush", "Blush"], ["Amberglow", "Blush", "Yellow"]],
  "Agapanthus": [["Blue Ice", "Blue", "White"], ["Blush", "Purple", "White"], ["Baby Blue", "Blue Ice", "White"], ["Black Velvet", "Blush", "Purple"]],
  "Winter Adonis": [["Cream", "Orange", "White"], ["Blush", "Red", "White"], ["Sky Blue", "Cream", "White"], ["Frostwhite", "Sky Blue", "White"]],
  "Stock": [["Fuchsia", "Pink", "Purple"], ["Primrose", "Pink", "Teal"], ["Twilight", "Fuchsia", "Purple"], ["Dusty", "Twilight", "Twilight"], ["Nightstar", "Primrose", "Twilight"]]
};
