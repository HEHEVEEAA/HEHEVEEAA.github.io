/* PHOTO ALBUMS — this is the only file you edit to add pictures.

   1. Drop the image or video into the album's folder inside  site/photos/
   2. Add one line to that album's "items" list below.

   Photo:  { src: "photos/hexacopter/drop-test.jpg", caption: "Payload drop, Menchuka" }
   Video:  { video: "photos/hexacopter/drop-test.mp4", caption: "Payload drop, Menchuka" }

   Optional on any item:  size: "lead"  makes it full width.
   Portrait and landscape pictures can be mixed; the rows sort themselves out.
   An album with no items shows an empty slot on the Aircraft page until you fill it.

   Near-duplicates that are in the folders but not listed (add a line to show them):
     quadcopter/  hover-birds-02, hazy-sun-02, hazy-sun-03, on-sand-03, on-sand-05
     tethered/    tether-02, tether-04
     vtol/        overhead-02, cruise-02, indoors-02, indoors-04, fixed-wing-01

   The Army album ("With the users") is kept off the site, in  offline/army-album/
   next to the site folder. The note in that folder says how to put it back. */

window.ALBUMS = [
  {
    id: "quad-100kg",
    title: "100 kg quad",
    note: "Coaxial X8",
    text: "Eight props on four arms, with a payload tray slung between the landing skids. These are from a hover test over the range.",
    items: [
      { src: "photos/quad-100kg/over-the-hills.jpg", caption: "Holding a hover above the scrub", size: "lead" },
      { src: "photos/quad-100kg/hover-01.jpg", caption: "Head-on in the hover" },
      { src: "photos/quad-100kg/hover-02.jpg", caption: "Upper and lower props on each arm" },
      { src: "photos/quad-100kg/hover-03.jpg", caption: "Seen from below" },
      { video: "photos/quad-100kg/hover.mp4", caption: "Video from the same test" }
    ]
  },
  {
    id: "quadcopter",
    title: "Heavy-lift quadcopter",
    note: "Surveillance and payload drop",
    text: "Folding props, a payload mounted under the body and skids for rough ground. Here it is on sand, at dusk and letting a load go.",
    items: [
      { src: "photos/quadcopter/payload-release.jpg", caption: "Releasing its payload", size: "lead" },
      { src: "photos/quadcopter/hover-birds-01.jpg", caption: "In the hover, birds passing behind" },
      { src: "photos/quadcopter/hazy-sun-01.jpg", caption: "Under a hazy sun" },
      { src: "photos/quadcopter/on-sand-01.jpg", caption: "Props folded, on the sand" },
      { src: "photos/quadcopter/on-sand-02.jpg", caption: "Arms and skids up close" },
      { src: "photos/quadcopter/on-sand-04.jpg", caption: "Folding props" },
      { src: "photos/quadcopter/rotor-wash.jpg", caption: "Rotor wash in the sand" },
      { src: "photos/quadcopter/breaking-sky.jpg", caption: "Against a breaking sky" },
      { src: "photos/quadcopter/sunset.jpg", caption: "Evening flight" },
      { src: "photos/quadcopter/dusk.jpg", caption: "Last light" },
      { video: "photos/quadcopter/flight.mp4", caption: "Video: flying under cloud" }
    ]
  },
  {
    id: "hexacopter",
    title: "Heavy-lift hexacopter",
    note: "Payload drops up to 5,000 m",
    text: "The logistics platform. It has completed payload drops at Menchuka, up to 5,000 m above sea level.",
    items: []
  },
  {
    id: "tethered",
    title: "Tethered quad",
    note: "Flying on a line",
    text: "A quadcopter held on a tether from the ground.",
    items: [
      { src: "photos/tethered/tether-05.jpg", caption: "The tether running down to the ground" },
      { src: "photos/tethered/tether-01.jpg", caption: "On station" },
      { src: "photos/tethered/tether-03.jpg", caption: "Holding position under cloud" }
    ]
  },
  {
    id: "vtol",
    title: "VTOL and fixed-wing",
    note: "Hybrid VTOL",
    text: "A fixed wing for cruise and four rotors for vertical take-off and landing.",
    items: [
      { src: "photos/vtol/hover-02.jpg", caption: "Hovering on its lift rotors", size: "lead" },
      { src: "photos/vtol/hover-01.jpg", caption: "Low over the roofline" },
      { src: "photos/vtol/overhead-01.jpg", caption: "Overhead" },
      { src: "photos/vtol/cruise-01.jpg", caption: "In forward flight" },
      { src: "photos/vtol/cruise-03.jpg", caption: "Under a heavy sky" },
      { src: "photos/vtol/indoors-01.jpg", caption: "Assembled on the floor" },
      { src: "photos/vtol/indoors-03.jpg", caption: "With its ground controller" },
      { src: "photos/vtol/fixed-wing-02.jpg", caption: "Fixed-wing in flight" }
    ]
  },
  {
    id: "fpv",
    title: "FPV airframes",
    note: "5, 7, 10 and 13 inch",
    text: "Four frame sizes built on Indian-made flight controllers, motors and radio links.",
    items: [
      { src: "photos/fpv/fpv-01.jpg", caption: "FPV with its handheld ground station" },
      { src: "photos/fpv/fpv-02.jpg", caption: "From the nose" }
    ]
  },
  {
    id: "bench",
    title: "On the bench",
    note: "Propulsion testing",
    text: "A thrust stand for running motors and props, inside a safety cage.",
    items: [
      { src: "photos/bench/thrust-stand.jpg", caption: "Thrust stand in its safety cage" }
    ]
  }
];
