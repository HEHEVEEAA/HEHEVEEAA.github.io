/* THE GALLERY: this is the only file you edit to add pictures.

   1. Drop the image or video into the project's folder inside  site/photos/
   2. Add one line to that project's "items" list below.

   Photo:  { src: "photos/hexacopter/drop-test.jpg", w: 1280, h: 960, alt: "Hexacopter dropping a load" }
   Video:  { video: "photos/hexacopter/drop-test.mp4", alt: "Hexacopter dropping a load" }

   w and h are the picture's size in pixels (the rows use them to fit pictures side by side).
   alt is a plain description for people who cannot see the picture; it is not shown as a caption.
   cut: true  marks a cut-out picture with no background.

   Projects are listed smallest aircraft first, the same order as the rest of the site.

   Near-duplicates that are in the folders but not listed (add a line to show them):
     quadcopter/  hover-birds-02, hazy-sun-02, hazy-sun-03, on-sand-03, on-sand-05
     tethered/    tether-02, tether-04
     vtol/        overhead-02, cruise-02, indoors-02, indoors-04, fixed-wing-01

   The Army album ("With the users") is kept off the site, in  offline/army-album/
   next to the site folder. The note in that folder says how to put it back. */

window.ALBUMS = [
  {
    id: "ten-inch",
    title: "10 inch",
    items: [
      { src: "craft/ten.png", w: 697, h: 481, cut: true, alt: "10 inch quadcopter from the front" },
      { src: "craft/ten-b.png", w: 773, h: 511, cut: true, alt: "10 inch quadcopter from above" },
      { src: "craft/ten-coax.png", w: 804, h: 463, cut: true, alt: "10 inch coaxial quadcopter from the front" },
      { src: "craft/ten-coax-b.png", w: 778, h: 538, cut: true, alt: "10 inch coaxial quadcopter from above" }
    ]
  },
  {
    id: "thirteen-inch",
    title: "13 inch",
    items: [
      { src: "photos/fpv/fpv-01.jpg", w: 960, h: 1280, alt: "13 inch quadcopter on a table with its ground controller" },
      { src: "photos/fpv/fpv-02.jpg", w: 960, h: 922, alt: "13 inch quadcopter on a table, seen from the nose" },
      { src: "craft/thirteen.png", w: 827, h: 537, cut: true, alt: "13 inch quadcopter from above" },
      { src: "craft/thirteen-b.png", w: 874, h: 334, cut: true, alt: "13 inch quadcopter from the front" }
    ]
  },
  {
    id: "quadcopter",
    title: "Quadcopter",
    items: [
      { src: "photos/quadcopter/payload-release.jpg", w: 1280, h: 722, alt: "Quadcopter in flight under a hazy sun" },
      { src: "photos/quadcopter/hover-birds-01.jpg", w: 1280, h: 960, alt: "Quadcopter in the hover" },
      { src: "photos/quadcopter/on-sand-01.jpg", w: 1280, h: 960, alt: "Quadcopter on sand with its propellers folded" },
      { src: "photos/quadcopter/on-sand-02.jpg", w: 1280, h: 960, alt: "Quadcopter on sand" },
      { src: "photos/quadcopter/hazy-sun-01.jpg", w: 1280, h: 722, alt: "Quadcopter in flight under a hazy sun" },
      { src: "photos/quadcopter/on-sand-04.jpg", w: 1280, h: 960, alt: "Quadcopter on sand" },
      { src: "photos/quadcopter/rotor-wash.jpg", w: 722, h: 1280, alt: "Quadcopter low over sand" },
      { src: "photos/quadcopter/breaking-sky.jpg", w: 960, h: 1280, alt: "Quadcopter against cloud" },
      { src: "photos/quadcopter/sunset.jpg", w: 722, h: 1280, alt: "Quadcopter flying at sunset" },
      { src: "photos/quadcopter/dusk.jpg", w: 960, h: 1280, alt: "Quadcopter flying at dusk" },
      { src: "craft/quad.png", w: 879, h: 464, cut: true, alt: "Quadcopter from the front with its propellers folded" },
      { video: "photos/quadcopter/flight.mp4", alt: "Quadcopter in flight" }
    ]
  },
  {
    id: "tethered",
    title: "Tethered quadcopter",
    items: [
      { src: "photos/tethered/tether-05.jpg", w: 722, h: 1280, alt: "Quadcopter flying on a tether" },
      { src: "photos/tethered/tether-01.jpg", w: 722, h: 1280, alt: "Quadcopter flying on a tether" },
      { src: "photos/tethered/tether-03.jpg", w: 722, h: 1280, alt: "Quadcopter flying on a tether" }
    ]
  },
  {
    id: "hexacopter",
    title: "Hexacopter",
    items: [
      { src: "craft/hexa.png", w: 981, h: 373, cut: true, alt: "Hexacopter from the front" },
      { src: "craft/hexa-b.png", w: 1012, h: 462, cut: true, alt: "Hexacopter from above" }
    ]
  },
  {
    id: "octacopter",
    title: "Octacopter",
    items: [
      { src: "photos/quad-100kg/over-the-hills.jpg", w: 1600, h: 900, alt: "Coaxial octacopter hovering above hills" },
      { src: "photos/quad-100kg/hover-01.jpg", w: 1600, h: 900, alt: "Coaxial octacopter in the hover" },
      { src: "photos/quad-100kg/hover-02.jpg", w: 1600, h: 900, alt: "Coaxial octacopter in the hover" },
      { src: "photos/quad-100kg/hover-03.jpg", w: 1600, h: 900, alt: "Coaxial octacopter in the hover" },
      { src: "craft/octa-b.png", w: 937, h: 890, cut: true, alt: "Coaxial octacopter on the ground with its propellers folded" },
      { video: "photos/quad-100kg/hover.mp4", alt: "Coaxial octacopter in the hover" }
    ]
  },
  {
    id: "vtol",
    title: "Fixed-wing VTOL",
    items: [
      { src: "photos/vtol/hover-02.jpg", w: 1280, h: 722, alt: "Fixed-wing VTOL hovering" },
      { src: "photos/vtol/hover-01.jpg", w: 1280, h: 722, alt: "Fixed-wing VTOL hovering" },
      { src: "photos/vtol/indoors-01.jpg", w: 1280, h: 960, alt: "Fixed-wing VTOL on the floor indoors" },
      { src: "photos/vtol/overhead-01.jpg", w: 1280, h: 722, alt: "Fixed-wing VTOL overhead" },
      { src: "photos/vtol/cruise-01.jpg", w: 722, h: 1280, alt: "Fixed-wing VTOL in flight" },
      { src: "photos/vtol/cruise-03.jpg", w: 722, h: 1280, alt: "Fixed-wing VTOL in flight" },
      { src: "photos/vtol/indoors-03.jpg", w: 1280, h: 960, alt: "Fixed-wing VTOL on the floor indoors" },
      { src: "photos/vtol/fixed-wing-02.jpg", w: 722, h: 1280, alt: "Fixed-wing aircraft in flight" }
    ]
  },
  {
    id: "bench",
    title: "Test bench",
    items: [
      { src: "photos/bench/thrust-stand.jpg", w: 1280, h: 722, alt: "Thrust stand inside a safety cage" }
    ]
  }
];
