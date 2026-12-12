// PROJECT DATA. One entry per project; slides are listed in order and the site renders
// however many are listed. To add slides, just add objects to a project's `slides` array.
//
// Slide fields (all optional except `layout`):
//   layout : 'title' | 'hero' | 'grid' | 'full' | 'text'
//   title, body (string or array of paragraphs), caption
//   image  : 'projects/<folder>/01.jpg'  (hero / full)     -> leave null to show a stitched placeholder
//   images : ['projects/<folder>/02.jpg', ...]             (grid) -> null entries show placeholders
//   alt    : alt text for `image`; altList: alt texts for `images`
(function () {
  // Slides are the exported pages of the final Canva design (content area only; the deck
  // chrome is drawn by code). Re-export from Canva and overwrite projects/<id>/NN.jpg to update.
  const shots = (folder, titles) => titles.map((t, i) => ({ layout: 'shot', title: t, image: folder + '/' + String(i + 1).padStart(2, '0') + '.jpg', alt: t }));

  window.FOLIO_PROJECTS = [
    { id: 'resume', category: 'resume', title: 'Resume (About me)', folder: 'projects/resume', slides: shots('projects/resume', ['About me', 'Skills, education and work experience']) },
    { id: 'embroidery-catan', category: 'embroidery', title: 'Threads of Catan', folder: 'projects/embroidery-catan', slides: shots('projects/embroidery-catan', ['Threads of Catan', 'Brief and ideation', 'Motifs and stitch plan: honey, forest, yarn', 'Motifs and stitch plan: grains, clay, pirate', 'Final board', 'Embroidered hexes', 'Final embroidered Catan']) },
    { id: 'embroidery-chikankari', category: 'embroidery', title: 'Nazaqat', folder: 'projects/embroidery-chikankari', slides: shots('projects/embroidery-chikankari', ['Nazaqat', 'Brief', 'Kashida and Chikankari', 'Original motifs', 'Sketches', 'Final motifs', 'Final swatches']) },
    { id: 'print-elephant', category: 'print', title: 'RETRO - 1950s First Lady Pink', folder: 'projects/print-elephant', slides: shots('projects/print-elephant', ['RETRO - 1950s First Lady Pink', 'Design brief', 'Mood board', 'Initial sketches', 'Final motif library', 'Textures', 'Collection at a glance']) },
    { id: 'weaving-beaches', category: 'weaving', title: 'At the Beach House', folder: 'projects/weaving-beaches', slides: shots('projects/weaving-beaches', ['At the Beach House', 'Design brief', 'Theme board', 'Inspiration board', 'Collection at a glance', 'Weave swatches', 'Mock up']) },
  ];
})();
