// Hair dyes: colour families, their 6 shades, the two-flower mixing chart and the dye colours of every flower.
// From the owner's screenshots of the game and of a community site (reuse allowed). © COGNOSPHERE.
window.PP_DATA = window.PP_DATA || {};
window.PP_DATA.dye = {
  // Family order as in the game's colour squares; 6 shades each (as drawn in the game).
  fams: ["white", "red", "pink", "purple", "blue", "teal", "green", "yellow", "orange", "black"],
  shades: {
    white: ["#ebedf1", "#b8dfdc", "#eab5b2", "#958a78", "#a8b1ad", "#7c7179"],
    red: ["#9a3f52", "#e56d65", "#752028", "#b44537", "#b75656", "#601d18"],
    pink: ["#e088a3", "#ef8e97", "#b93b5b", "#f58da4", "#e28a7c", "#d25c79"],
    purple: ["#7d5d94", "#61519a", "#946da0", "#c1b5d6", "#97819f", "#442747"],
    blue: ["#397a8b", "#7a86c6", "#98cfdc", "#679bbf", "#293e5d", "#7891b7"],
    teal: ["#277164", "#65b0a6", "#659b9e", "#26544b", "#8abc9e", "#4a7d7f"],
    green: ["#658526", "#81ab67", "#bac554", "#a4d6a5", "#5e8148", "#3d5432"],
    yellow: ["#e4be7b", "#e0c05c", "#f7efc4", "#e3b85e", "#cf9d4b", "#ad9641"],
    orange: ["#dd884b", "#e7a972", "#c86742", "#e68a6a", "#885c3b", "#b16a52"],
    black: ["#59403f", "#3a3829", "#442a27", "#3c271e", "#4e4852", "#453b35"]
  },
  // Two different colours mixed: row × column (same order as fams). The chart is symmetric.
  mix: [
    [null, "pink", "orange", "pink", "teal", "blue", "teal", "orange", "pink", "teal"],
    ["pink", null, "orange", "black", "purple", "white", "orange", "orange", "yellow", "purple"],
    ["orange", "orange", null, "red", "purple", "purple", "orange", "orange", "red", "red"],
    ["pink", "black", "red", null, "teal", "blue", "black", "black", "red", "red"],
    ["teal", "purple", "purple", "teal", null, "green", "teal", "green", "black", "teal"],
    ["blue", "white", "purple", "blue", "green", null, "blue", "green", "yellow", "blue"],
    ["teal", "orange", "orange", "black", "teal", "blue", null, "teal", "yellow", "teal"],
    ["orange", "orange", "orange", "black", "green", "green", "teal", null, "red", "green"],
    ["pink", "yellow", "red", "red", "black", "yellow", "yellow", "red", null, "red"],
    ["teal", "purple", "red", "red", "teal", "blue", "teal", "green", "red", null]
  ],
  // Flowers a dye takes, by rarity (grey, blue, purple, gold): 30, 3, 2, 1. Two flower types: that many of each.
  need: [30, 3, 2, 1],
  // The colour(s) each flower dyes. A flower's colour isn't always its name (Pink Stock dyes purple).
  flowers: {
    "White Lily": ["white"], "Yellow Lily": ["yellow"], "Teal Lily": ["teal"], "Golden Yellow Lily": ["yellow"], "Mauve Lily": ["purple"], "Black Velvet Lily": ["red", "black"],
    "Purple King Protea": ["purple"], "White King Protea": ["white"], "Red King Protea": ["red"], "Blush King Protea": ["pink"], "Russet King Protea": ["red"], "Sunset King Protea": ["yellow", "red"],
    "White Bellflower": ["white"], "Teal Bellflower": ["teal"], "Yellow Bellflower": ["yellow"], "Coral Bellflower": ["pink"], "Sky Blue Bellflower": ["blue"], "Rose Pink Bellflower": ["white", "pink"], "Starlace Bellflower": ["white", "purple"],
    "Orange Amaryllis": ["orange"], "Red Amaryllis": ["red"], "White Amaryllis": ["white"], "Canary Amaryllis": ["yellow"], "Blush Amaryllis": ["pink"], "Lime Amaryllis": ["white", "green"],
    "Red Sunflower": ["red"], "Yellow Sunflower": ["yellow"], "Green Sunflower": ["green"], "Tangerine Sunflower": ["orange"], "Cream Sunflower": ["yellow"], "Pastel Pink Sunflower": ["white", "pink"],
    "White Daisy": ["white"], "Yellow Daisy": ["yellow"], "Teal Daisy": ["teal"], "Pastel Pink Daisy": ["pink"], "Lime Daisy": ["green"], "Violet Daisy": ["blue", "purple"],
    "Pink Mooncycle Rose": ["pink"], "Blue Mooncycle Rose": ["blue"], "Teal Mooncycle Rose": ["teal"], "Mauve Mooncycle Rose": ["purple"], "Cream Mooncycle Rose": ["yellow"], "Black Velvet Mooncycle Rose": ["red", "black"],
    "Yellow Dwarf Dahlia": ["yellow"], "Orange Dwarf Dahlia": ["orange"], "Teal Dwarf Dahlia": ["teal"], "Pastel Pink Dwarf Dahlia": ["pink"], "Cream Dwarf Dahlia": ["yellow"], "Amethyst Dwarf Dahlia": ["red", "purple"], "Blush Dwarf Dahlia": ["white", "pink"],
    "Purple Stock": ["purple"], "Pink Stock": ["purple"], "Teal Stock": ["teal"], "Fuchsia Stock": ["red"], "Primrose Stock": ["yellow"], "Twilight Stock": ["blue", "purple"], "Dusty Stock": ["white", "black"], "Nightstar Stock": ["white", "purple"],
    "Orange Canna": ["orange"], "Yellow Canna": ["yellow"], "Red Canna": ["red"], "Saffron Canna": ["yellow"], "Blush Canna": ["pink"], "Jade Gold Canna": ["white", "yellow"], "Champagne Canna": ["white", "pink"],
    "White Moss Rose": ["white"], "Purple Moss Rose": ["purple"], "Yellow Moss Rose": ["yellow"], "Fuchsia Moss Rose": ["red"], "Tangerine Moss Rose": ["orange"], "Blush Moss Rose": ["white", "pink"], "Alpenglow Moss Rose": ["white", "pink"], "Amberglow Moss Rose": ["yellow", "red"],
    "Blue Agapanthus": ["blue"], "Purple Agapanthus": ["purple"], "White Agapanthus": ["white"], "Blue Ice Agapanthus": ["blue"], "Blush Agapanthus": ["pink"], "Baby Blue Agapanthus": ["white", "blue"], "Black Velvet Agapanthus": ["purple", "black"],
    "Orange Winter Adonis": ["orange"], "Red Winter Adonis": ["red"], "White Winter Adonis": ["white"], "Cream Winter Adonis": ["yellow"], "Blush Winter Adonis": ["pink"], "Sky Blue Winter Adonis": ["blue"], "Frostwhite Winter Adonis": ["white", "blue"],
    "White Petunia": ["white"], "Red Petunia": ["red"], "Purple Petunia": ["purple"], "Lavender Petunia": ["purple"], "Dawn Petunia": ["pink"], "Sky Blue Petunia": ["white", "blue"]
  }
};
