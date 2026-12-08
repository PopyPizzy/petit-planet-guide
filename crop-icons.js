// Small crop pictures for the field grids (drawn for this app). viewBox 0 0 24 24.
window.PP_CROP_ICONS = {
  Rice:
    '<path d="M12 22V9" stroke="#8aa64a" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
    '<path d="M12 10c3-1 6-4 6-7" stroke="#8aa64a" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
    '<g fill="#f7f1dc" stroke="#c9b98a" stroke-width=".8"><ellipse cx="9.4" cy="6" rx="1.5" ry="2.3" transform="rotate(-25 9.4 6)"/><ellipse cx="14.6" cy="9" rx="1.5" ry="2.3" transform="rotate(25 14.6 9)"/>' +
    '<ellipse cx="9.4" cy="11" rx="1.5" ry="2.3" transform="rotate(-25 9.4 11)"/><ellipse cx="17" cy="5" rx="1.4" ry="2.1" transform="rotate(35 17 5)"/><ellipse cx="11.8" cy="3.4" rx="1.4" ry="2.1"/></g>',
  Wheat:
    '<path d="M12 22V6" stroke="#c99a2e" stroke-width="1.6" stroke-linecap="round"/>' +
    '<g fill="#f2c94c" stroke="#c99a2e" stroke-width=".8"><ellipse cx="12" cy="4" rx="1.6" ry="2.4"/>' +
    '<ellipse cx="9.6" cy="7.6" rx="1.6" ry="2.4" transform="rotate(-30 9.6 7.6)"/><ellipse cx="14.4" cy="7.6" rx="1.6" ry="2.4" transform="rotate(30 14.4 7.6)"/>' +
    '<ellipse cx="9.6" cy="11.6" rx="1.6" ry="2.4" transform="rotate(-30 9.6 11.6)"/><ellipse cx="14.4" cy="11.6" rx="1.6" ry="2.4" transform="rotate(30 14.4 11.6)"/>' +
    '<ellipse cx="9.8" cy="15.4" rx="1.5" ry="2.2" transform="rotate(-30 9.8 15.4)"/><ellipse cx="14.2" cy="15.4" rx="1.5" ry="2.2" transform="rotate(30 14.2 15.4)"/></g>',
  Corn:
    '<path d="M12 2c3.6 0 5 4 5 9s-2 9-5 9-5-4-5-9 1.4-9 5-9z" fill="#f6d33c" stroke="#d1a21a" stroke-width=".9"/>' +
    '<g fill="#e9b923"><circle cx="10.5" cy="7" r=".9"/><circle cx="13.5" cy="7" r=".9"/><circle cx="12" cy="9.6" r=".9"/><circle cx="10.2" cy="12" r=".9"/><circle cx="13.8" cy="12" r=".9"/></g>' +
    '<path d="M6 10c0 6 2.4 11 6 12-4.6 0-7.6-4-7.4-9zM18 10c0 6-2.4 11-6 12 4.6 0 7.6-4 7.4-9z" fill="#7cb24a"/>',
  "Dragon Fruit":
    '<ellipse cx="12" cy="13.5" rx="7" ry="7.5" fill="#ec5f98"/>' +
    '<g fill="#7cc06a"><path d="M5.4 10l-2.6-1.6 3.2-.2zM18.6 10l2.6-1.6-3.2-.2zM8 6.4L6.8 3.4l2.6 2zM16 6.4l1.2-3 -2.6 2zM12 6l0-3.4 1.2 3.4zM7 17l-2.8.6 2.2-2zM17 17l2.8.6-2.2-2z"/></g>' +
    '<ellipse cx="9.8" cy="11" rx="1.6" ry="2.4" fill="#f7a6c6" opacity=".8"/>',
  Blueberry:
    '<circle cx="8.6" cy="14.4" r="5.2" fill="#5b6fd8"/><circle cx="15.6" cy="12" r="5.2" fill="#6f84ee"/>' +
    '<path d="M14.2 9.4l1.4-1.6 1.4 1.6-1.4.6z" fill="#2f3c8c"/><circle cx="7" cy="12.6" r="1.2" fill="#a9b6ff"/><circle cx="14" cy="10.2" r="1.2" fill="#c3ccff"/>' +
    '<path d="M15.6 6.8c.4-2 2-3.6 4-3.8" stroke="#6aa64a" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
  Strawberry:
    '<path d="M12 21.5C7 19 4.2 14.6 4.6 10.6c.3-2.4 2.4-3.6 4.4-3.6h6c2 0 4.1 1.2 4.4 3.6.4 4-2.4 8.4-7.4 10.9z" fill="#ee5a5f"/>' +
    '<path d="M6.6 7.4L9 4.6l1.6 2 1.4-3 1.4 3 1.6-2 2.4 2.8-2.6.8-2.8-.8-2.8.8z" fill="#5fb056"/>' +
    '<g fill="#ffe08a"><ellipse cx="8.6" cy="11" rx=".5" ry=".8"/><ellipse cx="12" cy="10.4" rx=".5" ry=".8"/><ellipse cx="15.4" cy="11" rx=".5" ry=".8"/><ellipse cx="10.2" cy="14.2" rx=".5" ry=".8"/><ellipse cx="13.8" cy="14.2" rx=".5" ry=".8"/><ellipse cx="12" cy="17.6" rx=".5" ry=".8"/></g>',
  Melon:
    '<circle cx="12" cy="13" r="8.4" fill="#9bd27a"/>' +
    '<path d="M12 4.6c-2.8 2.4-4 5.2-4 8.4s1.2 6 4 8.4M12 4.6c2.8 2.4 4 5.2 4 8.4s-1.2 6-4 8.4M12 4.6v16.8" stroke="#5f9e45" stroke-width="1.1" fill="none"/>' +
    '<path d="M12 4.6c.2-1.6 1-2.6 2.4-3" stroke="#7a5a32" stroke-width="1.3" fill="none" stroke-linecap="round"/>',
  Pineapple:
    '<ellipse cx="12" cy="15" rx="5.6" ry="6.8" fill="#f4b23c" stroke="#c9861b" stroke-width=".8"/>' +
    '<path d="M8 11l8 8M8 15l5 5M10 9.4l7 7M16 11l-8 8M16 15l-5 5M14 9.4l-7 7" stroke="#c9861b" stroke-width=".7"/>' +
    '<path d="M12 8.4L9.6 2.6l2.4 2.6 2.4-2.6zM12 8.4L6.8 4.6l3.2 1.4zM12 8.4l5.2-3.8-3.2 1.4z" fill="#5fb056"/>',
  "Passion Fruit":
    '<circle cx="12" cy="13.4" r="7.6" fill="#8a4fb4"/><circle cx="9.4" cy="10.6" r="2" fill="#b98ad9" opacity=".8"/>' +
    '<g fill="#6a3a8e"><circle cx="14.8" cy="15" r=".7"/><circle cx="11.6" cy="17" r=".7"/><circle cx="16" cy="11.6" r=".6"/></g>' +
    '<path d="M12 5.8c.4-2 1.8-3 3.6-3.2" stroke="#6aa64a" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M15.4 3.2c2 0 3.6 1 4 2.6-2 .3-3.4-.6-4-2.6z" fill="#7cc06a"/>',
  Pepper:
    '<path d="M8.4 7.4c-2 4-1.2 9.6 2.4 12.8 1.6 1.4 3.4 1.4 3.6-.4.4-3.6 3-6.4 3.4-9.4.4-2.4-1.4-3.6-3.6-3.4z" fill="#e5483e"/>' +
    '<path d="M9.8 9.6c-.8 2.6-.4 5.6.8 7.8" stroke="#ff8a80" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".8"/>' +
    '<path d="M8.4 7.4c1.6-1.4 4-1.8 6-.4l-.6-2.2c-1.6-.6-3.8-.2-5.4 2.6z" fill="#5fb056"/><path d="M12.6 5c0-1.6.8-2.8 2.2-3.2" stroke="#4a8a3c" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
  Tomato:
    '<circle cx="12" cy="13.6" r="7.6" fill="#ec4f3f"/><ellipse cx="9" cy="11" rx="2" ry="1.4" fill="#ff8f80" opacity=".8"/>' +
    '<path d="M12 6.4l1.6-2.4.4 2.8 2.8-.6-1.8 2.2 2.4 1.2-3 .2-.8 2.2-1.6-1.8-1.6 1.8-.8-2.2-3-.2 2.4-1.2L7.2 6.2l2.8.6.4-2.8z" fill="#5fb056"/>',
  Cabbage:
    '<circle cx="12" cy="13" r="8.2" fill="#8fd08a"/><path d="M12 4.8c-3.6 2.4-4.8 5.4-4.8 8.4M12 4.8c3.6 2.4 4.8 5.4 4.8 8.4" stroke="#5aa45a" stroke-width="1.1" fill="none"/>' +
    '<path d="M4.6 12.4c2.4 1.8 4.6 4.6 5.2 8.2M19.4 12.4c-2.4 1.8-4.6 4.6-5.2 8.2" stroke="#5aa45a" stroke-width="1.1" fill="none"/><circle cx="12" cy="12.6" r="2.6" fill="#c8eec0"/>',
  Cucumber:
    '<rect x="3.2" y="9" width="17.6" height="6.8" rx="3.4" transform="rotate(-35 12 12.4)" fill="#4fa85c"/>' +
    '<g fill="#a6dca0"><circle cx="8.6" cy="15" r=".7"/><circle cx="11.6" cy="12.6" r=".7"/><circle cx="14.6" cy="10.2" r=".7"/><circle cx="10.6" cy="15.6" r=".6"/><circle cx="13.6" cy="13.2" r=".6"/></g>' +
    '<path d="M18.6 6.4l1.6-1.4" stroke="#7a5a32" stroke-width="1.3" stroke-linecap="round"/>',
  Carrot:
    '<path d="M7.4 8.6l7.6 1.6L9.2 21.6c-.6 1-1.8.8-2-.4z" fill="#f28c2e"/>' +
    '<path d="M8.4 12.6l2 .4M8 16l1.8.3" stroke="#c9661a" stroke-width=".9" stroke-linecap="round"/>' +
    '<path d="M11 8.8c.6-2.4 2.2-4.8 4.6-6 -1 2.4-1.6 4.4-1.6 6.6M11.8 9.2c1.6-1.6 4.2-2.6 7-2.2-2 1.2-3.8 2.4-5 3.4M10.2 8.6c-.6-2.2-.2-4.4 1.2-6.4.2 2.2.4 4.2 1 6.2" fill="#5fb056"/>',
  Garlic:
    '<path d="M12 4.2c1 2.4 6.6 5 6.6 10.2 0 3.8-3 6.4-6.6 6.4s-6.6-2.6-6.6-6.4C5.4 9.2 11 6.6 12 4.2z" fill="#f4efe4" stroke="#c9bfa8" stroke-width=".9"/>' +
    '<path d="M12 7c-1.4 3-2 6-1.2 13.6M12 7c1.4 3 2 6 1.2 13.6" stroke="#d6ccb4" stroke-width=".9" fill="none"/>' +
    '<path d="M12 4.6V1.8" stroke="#8aa64a" stroke-width="1.3" stroke-linecap="round"/><path d="M8 20.4h8" stroke="#c9b48a" stroke-width="1.2" stroke-linecap="round"/>',
  Eggplant:
    '<path d="M13.6 6.4c4.6 1.8 6.6 7.6 4.6 11.6-1.8 3.6-7 4.6-10.6 1.8-3.2-2.6-2.6-7 .6-9.4 2-1.4 3.6-3.2 5.4-4z" fill="#7d4bb0"/>' +
    '<path d="M9.2 13.6c.4 2.2 1.8 3.8 4 4.4" stroke="#a978d6" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
    '<path d="M12.6 5.4c1.4-1 3.4-1.2 5 0l-1.4 1.6 .6 2.2-2.2-1-1.8 1.4.2-2.2z" fill="#5fb056"/><path d="M15 4.6c.2-1.4 1-2.4 2.2-2.8" stroke="#4a8a3c" stroke-width="1.3" fill="none" stroke-linecap="round"/>',
  Potato:
    '<path d="M5 10.4c1-4 6-5.4 10-4.2 4 1.2 5.8 4.6 4.6 8.2-1.2 3.8-5.2 5.4-9 4.6C6.2 18.2 4 14.4 5 10.4z" fill="#cda06a" stroke="#a87b48" stroke-width=".9"/>' +
    '<g fill="#a87b48"><circle cx="9" cy="10.6" r=".8"/><circle cx="14" cy="9.4" r=".7"/><circle cx="12.4" cy="14.2" r=".8"/><circle cx="16.4" cy="13.6" r=".6"/><circle cx="8.6" cy="15" r=".6"/></g>'
};
window.ppCropIcon = function (name) {
  const span = document.createElement("span");
  span.className = "crop-ico";
  span.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (window.PP_CROP_ICONS[name] || "") + "</svg>";
  return span;
};
