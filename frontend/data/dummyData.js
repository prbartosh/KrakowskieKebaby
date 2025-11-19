export const KEBAB_SHOPS = [
  {
    id: '1',
    name: 'Kebab Pod 13',
    rating: 4.8,
    address: 'ul. Floriańska 13, Kraków',
    image: 'https://images.unsplash.com/photo-1625242661157-e8242b22c967?q=80&w=1000&auto=format&fit=crop',
    location: { latitude: 50.0635, longitude: 19.9400 }, // Near Floriańska
    description: 'Legendarny kebab w centrum Krakowa. Znany z ostrych sosów i świeżego mięsa.',
    menu: [
      { name: 'Kebab w bułce', price: '22 PLN' },
      { name: 'Kebab na talerzu', price: '30 PLN' },
    ]
  },
  {
    id: '2',
    name: 'U Szwagra',
    rating: 4.5,
    address: 'ul. Karmelicka 10, Kraków',
    image: 'https://images.unsplash.com/photo-1561651823-34feb02250e4?q=80&w=1000&auto=format&fit=crop',
    location: { latitude: 50.0650, longitude: 19.9300 }, // Near Teatr Bagatela
    description: 'Ulubione miejsce studentów. Duże porcje i otwarte do późna.',
    menu: [
      { name: 'Fillo Kebab', price: '24 PLN' },
      { name: 'Frytki z mięsem', price: '28 PLN' },
    ]
  },
  {
    id: '3',
    name: 'Efendi Kebab',
    rating: 4.2,
    address: 'ul. Stradomska 12, Kraków',
    image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?q=80&w=1000&auto=format&fit=crop',
    location: { latitude: 50.0520, longitude: 19.9420 }, // Near Wawel/Kazimierz
    description: 'Prawdziwy turecki smak. Pyszna baranina i autorskie sosy.',
    menu: [
      { name: 'Dürüm', price: '20 PLN' },
      { name: 'Ayran', price: '5 PLN' },
    ]
  },
];