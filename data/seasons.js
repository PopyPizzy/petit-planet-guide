// Seasons (limited-time season events). From NiaDB (meowdb.com/db/petit-planet/season-of-snowfall, used with
// permission), checked 2026-12-12. Times are absolute (the game prints them in UTC+8).
// A new season = a new entry here: its creatures use where: "<where>", its collections, neighbors and items are listed by name/slug.
//   zone:        Starsea zone id (data/starsea.js) that stays open after the season
//   omni:        the season's Omnidex: rewards at so many creatures caught, and a title for finishing before the end
//   neighbors:   seasonal neighbor slugs: meet them twice in Starsea and reach Bond Lv. 2 before the end to invite them later
//   events:      [name, first day, last day (or null)] in server days, shown on the Home season card
//   archiboo:    the daily Archiboo task: its name, slots a day (the tasks change every day) and the tasks seen so far
window.PP_DATA = window.PP_DATA || {};
window.PP_DATA.seasons = [
  {
    id: "snowfall", name: "Season of Snowfall", short: "Snowfall", icon: "icons/season-snowfall.png", iconOn: "icons/season-snowfall-on.png",
    start: "2026-12-11T06:00:00+08:00", end: "2027-02-22T05:59:59+08:00",
    zone: "h84", where: "islet-snow", whereLabel: "Season of Snowfall islets",
    collections: ["Over the Flowing Streams: Snowfall", "Over the Abyssal Deeps: Snowfall",
      "Entomic Chorus of the Forest: Snowfall", "Where the Tides Break: Snowfall"],
    omni: { total: 48, rewards: [[5, "Omni-Vouchers"], [15, "Omni-Vouchers"], [25, "Omni-Vouchers"], [35, "Omni-Vouchers"], [48, "the Omni-Tome"]],
      title: "Snow-Defying Explorer" },
    neighbors: ["heyu", "medowlyn", "rebella"],
    furnitureSets: ["winter-plum", "cuddly-nook", "icy-fluorite", "starry-surprise-night"],
    furniture: ["snowlit-plum-hot-spring"],
    wardrobe: ["frostwaltz-wand"],
    events: [
      ["Story Volume 1 opens", "2026-12-16", null],
      ["Jingle! It's Starry Surprise Day!", "2026-12-16", "2026-12-28"],
      ["New Year Fireworks", "2026-12-31", "2027-01-04"],
      ["Cozy Winter Check-Ins", "2027-01-18", "2027-02-22"],
      ["Spring Revel: Woolsome Reunion", "2027-01-25", "2027-02-22"],
      ["Spring Revel: Fireworks Ring Out the Old", "2027-02-05", "2027-02-05"],
      ["Spring Revel: Traditions Come to Life", "2027-02-06", "2027-02-15"],
      ["Gravity Day: A Starlit Encounter", "2027-02-14", "2027-02-17"],
      ["Spring Revel: Lanterns Light Up the Night", "2027-02-18", "2027-02-22"]
    ],
    archiboo: { name: "Snowspring Archiboos", slots: 4,
      tasks: ["Catch shooting stars", "Catch a drifting star", "Dig up dirt mounds", "Craft a bridge", "Chop wood",
        "Show off an item at the Bazaar", "Collect shells on the beach", "Water a friend's flowers"] }
  }
];
