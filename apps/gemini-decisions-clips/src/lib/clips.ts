export type Clip = {
  id: string
  title: string
  alt: string
  file: string
  author: string
  license: string
  licenseUrl: string
  sourceUrl: string
}

export const clips: Clip[] = [
  {
    id: 'concert-recording',
    title: 'Concert recording',
    alt: 'Hands holding a phone that is recording a dark concert, with stage lights and a crowd visible on the screen.',
    file: 'concert-recording.jpg',
    author: 'veeterzy',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/deed.en',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Recording_a_concert_(Unsplash).jpg',
  },
  {
    id: 'stage-finale',
    title: 'Stage finale',
    alt: 'A large outdoor concert stage at dusk with a line of people on the stage and a crowd in front.',
    file: 'stage-finale.jpg',
    author: 'Matthias Muehlbradt',
    license: 'CC BY-SA 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Deine_Stimme_Gegen_Armut_P8_concert_Concert_stage_during_show_finale_(535303439).jpg',
  },
  {
    id: 'glastonbury-picnic',
    title: 'Glastonbury picnic',
    alt: 'People sitting on a lawn in front of an outdoor concert stage under a cloudy sky.',
    file: 'glastonbury-picnic.jpg',
    author: 'Datamgmt',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Glastonbury_Extravaganza_2019_showing_stage_and_people_picnicking.jpg',
  },
  {
    id: 'darkroom-lauritsala',
    title: 'Photo lab, Lauritsala',
    alt: 'Three people working around stainless steel sinks in a brightly lit photo lab.',
    file: 'darkroom-lauritsala.jpg',
    author: 'Tatu Kosonen',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Professional_Dark_Room_in_Lauritsala,_Finland.jpg',
  },
  {
    id: 'empty-apartment',
    title: 'Empty apartment',
    alt: 'An empty apartment room with white walls, a wood floor, and daylight from two windows.',
    file: 'empty-apartment.jpg',
    author: 'aismallard',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Empty_apartment_room_with_corner_windows.jpg',
  },
  {
    id: 'kitchen-mazunte',
    title: 'Cooking in Mazunte',
    alt: 'A person cooking under a corrugated roof, with a large pot in the foreground.',
    file: 'kitchen-mazunte.jpg',
    author: 'Adam Jones',
    license: 'CC BY-SA 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Woman_Cooking_in_Kitchen_-_Mazunte_-_Oaxaca_-_Mexico_(15408626509).jpg',
  },
  {
    id: 'ocean-beach',
    title: 'Ocean beach',
    alt: 'A shorebird on wet sand with ocean waves behind it.',
    file: 'ocean-beach.jpg',
    author: 'Brocken Inaglory',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Ocean_beach_at_low_tide_against_the_sun.jpg',
  },
  {
    id: 'red-fox',
    title: 'Red foxes',
    alt: 'Two red foxes sitting in grass among small white flowers.',
    file: 'red-fox.jpg',
    author: 'Ken Billington',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Red_Fox_(Vulpes_vulpes)_(4).jpg',
  },
  {
    id: 'snow-lake',
    title: 'Chola Valley snow',
    alt: 'Hikers on a snowy mountain slope above a small alpine lake, with high peaks behind them.',
    file: 'snow-lake.jpg',
    author: 'Vyacheslav Argenberg',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Mountains_in_snow,_Mountain_lake,_Chola_Valley,_Nepal,_Himalayas.jpg',
  },
  {
    id: 'quebec-night',
    title: 'Quebec street at night',
    alt: 'A cobblestone street at night in Quebec City, with lit stone buildings and the Château Frontenac above.',
    file: 'quebec-night.jpg',
    author: 'Wilfredo Rodríguez',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Rue_du_Cul-de-Sac_at_night_in_Quebec_City.jpg',
  },
]

export function clipSrc(file: string): string {
  return `${import.meta.env.BASE_URL}clips/${file}`
}
