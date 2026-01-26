export const KEBAB_SHOPS = [
  {
    id: '1',
    name: 'Kebab Pod 13',
    rating: 4.8,
    address: 'ul. Floriańska 13, Kraków',
    image: 'https://rybyswiata.pl/wp-content/uploads/2013/07/kebab-przepis-rybyswiata-pl.png',
    location: { latitude: 50.0635, longitude: 19.9400 }, // Near Floriańska
    description: 'Legendarny kebab w centrum Krakowa. Znany z ostrych sosów i świeżego mięsa.',
    opening_hours: {
      'Poniedziałek': '10:00-22:00',
      'Wtorek': '10:00-22:00',
      'Środa': '10:00-22:00',
      'Czwartek': '10:00-22:00',
      'Piątek': '10:00-23:00',
      'Sobota': '11:00-23:00',
      'Niedziela': '11:00-21:00'
    },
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
    opening_hours: {
      'Poniedziałek': '10:00-02:00',
      'Wtorek': '10:00-02:00',
      'Środa': '10:00-02:00',
      'Czwartek': '10:00-02:00',
      'Piątek': '10:00-03:00',
      'Sobota': '12:00-03:00',
      'Niedziela': '12:00-02:00'
    },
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
    opening_hours: {
      'Poniedziałek': '11:00-21:00',
      'Wtorek': '11:00-21:00',
      'Środa': '11:00-21:00',
      'Czwartek': '11:00-21:00',
      'Piątek': '11:00-22:00',
      'Sobota': '12:00-22:00',
      'Niedziela': '12:00-20:00'
    },
    menu: [
      { name: 'Dürüm', price: '20 PLN' },
      { name: 'Ayran', price: '5 PLN' },
    ]
  },
  {
    id: '4',
    name: 'Kebab na Rogu',
    rating: 3.9,
    address: 'ul. Św. Tomasza 5, Kraków',
    image: 'https://przeglad-gastronomiczny.pl/wp-content/uploads/2025/07/Dzien-Kebaba.jpg',
    location: { latitude: 50.0610, longitude: 19.9370 }, // near Rynek
    description: 'Mały lokal z dużym smakiem. Dobre porcje i miła obsługa.',
    opening_hours: {
      'Poniedziałek': '09:00-21:00',
      'Wtorek': '09:00-21:00',
      'Środa': '09:00-21:00',
      'Czwartek': '09:00-21:00',
      'Piątek': '09:00-22:00',
      'Sobota': '10:00-22:00',
      'Niedziela': '10:00-20:00'
    },
    menu: [
      { name: 'Kebab klasyczny', price: '21 PLN' },
      { name: 'Kebab wegetariański', price: '20 PLN' },
      { name: 'Frytki z sosem czosnkowym', price: '9 PLN' },
      { name: 'Sałatka z kurczakiem', price: '18 PLN' },
    ]
  },
  {
    id: '5',
    name: 'Orient Express',
    rating: 4.6,
    address: 'ul. Dietla 60, Kraków',
    image: 'https://izmir.pl/wp-content/uploads/2025/07/jak-kroic-mieso-do-kebaba-1.jpg',
    location: { latitude: 50.0545, longitude: 19.9450 }, // Kazimierz/Dietla
    description: 'Nowoczesne podejście do klasycznego kebaba. Polecane zestawy i autorskie sosy.',
    opening_hours: {
      'Poniedziałek': '10:00-23:00',
      'Wtorek': '10:00-23:00',
      'Środa': '10:00-23:00',
      'Czwartek': '10:00-23:00',
      'Piątek': '10:00-00:00',
      'Sobota': '11:00-00:00',
      'Niedziela': '11:00-22:00'
    },
    menu: [
      { name: 'Menu - Kebab Duo', price: '35 PLN' },
      { name: 'Kebab w tortilli', price: '23 PLN' },
      { name: 'Falafel', price: '18 PLN' },
      { name: 'Napój + frytki', price: '12 PLN' },
    ]
  },
];