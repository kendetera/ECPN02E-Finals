// POS catalogue, ported from the prelim store (C:\xampp\htdocs\store\php\store-page.php).
// Photos are served from /products/<category>/product-<n>.png (client/public/products); an entry's
// optional third value names another file type, e.g. 'jpg' for the items added after the prelim.
// The server prices every sale from this list, never from what the browser sends.
const RAW = {
  kitchen: {
    label: 'Utensils',
    products: [
      ['Utensils 1', 1200], ['Utensils 2', 1200], ['Utensils 3', 300], ['Utensils 4', 200], ['Utensils 5', 1000], ['Utensils 6', 1200],
      ['Utensils 7', 1500], ['Utensils 8', 2100], ['Utensils 9', 950], ['Utensils 10', 1000], ['Utensils 11', 1200], ['Utensils 12', 1280],
      ['Utensils 13', 2900], ['Utensils 14', 1900], ['Utensils 15', 1200], ['Utensils 16', 800], ['Utensils 17', 600], ['Utensils 18', 400],
      ['Utensils 19', 1350, 'jpg'], ['Utensils 20', 2450, 'jpg'], ['Utensils 21', 3200, 'jpg'], ['Utensils 22', 2800, 'jpg'], ['Utensils 23', 1650, 'jpg'], ['Utensils 24', 1950, 'jpg'],
    ],
  },
  bags: {
    label: 'Bags',
    products: [
      ['LP Bag 1', 1200], ['LP Bag 2', 300], ['LP Bag 3', 300], ['LP Bag 4', 1200], ['LP Bag 5', 200], ['LP Bag 6', 500],
      ['LP Bag 7', 500], ['LP Bag 8', 1100], ['LP Bag 9', 900], ['LP Bag 10', 300], ['LP Bag 11', 200], ['LP Bag 12', 1280],
      ['LP Bag 13', 900], ['LP Bag 14', 900], ['LP Bag 15', 1200], ['LP Bag 16', 1800], ['LP Bag 17', 600], ['LP Bag 18', 1200],
      ['LP Bag 19', 900, 'jpg'], ['LP Bag 20', 1500, 'jpg'], ['LP Bag 21', 1100, 'jpg'], ['LP Bag 22', 2400, 'jpg'], ['LP Bag 23', 3500, 'jpg'], ['LP Bag 24', 800, 'jpg'],
    ],
  },
  perfumes: {
    label: 'Perfumes',
    products: [
      ['Amouage Interlude', 1200], ['Club de Nuit Intense Man', 3200], ['Club de Nuit Preceiux', 3300], ['JPG Classique Women', 2200],
      ['JPG Le Beau', 2000], ['JPG Le Male Elixir', 3200], ['JPG Le Parfum', 1500], ['JPG Ultra Male', 2100],
      ['Khadlaj Island Dunes', 1100], ['Khadlaj Island', 3000], ['Lattafa Asad Zanzibar', 4200], ['Lattafa Asad', 2280],
      ['Lattafa Khamrah', 2900], ['Lattafa Oud for Glory', 1900], ['Lattafa', 1200], ['Liquid Brun', 3800],
      ['LV Imagination', 1600], ['LV Limmensite', 1200], ['LV Pacific Chill', 3330], ['Shiyaaka Blue', 1990],
      ['Shiyaaka Snow', 3000], ["Supremacy Collector's Edition", 5200], ['Supremacy Not Only Intense', 2200], ['Vulcan Feu', 2900],
    ],
  },
  lights: {
    label: 'Lights',
    products: [
      ['Light 1', 8200], ['Light 2', 4200], ['Light 3', 9300], ['Light 4', 12200], ['Light 5', 22000], ['Light 6', 13200],
      ['Light 7', 21500], ['Light 8', 1100], ['Light 9', 1000], ['Light 10', 33000], ['Light 11', 3200], ['Light 12', 30280],
      ['Light 13', 12900], ['Light 14', 41900], ['Light 15', 15200], ['Light 16', 32800], ['Light 17', 11600], ['Light 18', 51200],
      ['Light 19', 23330], ['Light 20', 11990], ['Light 21', 13900], ['Light 22', 3200], ['Light 23', 12200], ['Light 24', 43200],
    ],
  },
  shoes: {
    label: 'Shoes',
    products: [
      ['RShoes 1', 1200], ['RShoes 2', 300], ['RShoes 3', 3300], ['CShoes 4', 2200], ['CShoes 5', 2000], ['RShoes 6', 2300],
      ['RShoes 7', 1500], ['RShoes 8', 2100], ['LShoes 9', 1100], ['CShoes 10', 3000], ['CShoes 11', 4200], ['LShoes 12', 2280],
      ['RShoes 13', 2900], ['RShoes 14', 1900], ['LShoes 15', 1200], ['CShoes 16', 3800], ['LShoes 17', 1600], ['LShoes 18', 1200],
      ['LShoes 19', 3330], ['RShoes 20', 1990], ['RShoes 21', 3000], ['RShoes 22', 5200], ['RShoes 23', 2200], ['RShoes 24', 2900],
    ],
  },
};

export const CATEGORIES = Object.entries(RAW).map(([key, { label, products }]) => ({
  key,
  label,
  products: products.map(([name, price, type = 'png'], i) => ({
    id: `${key}-${i + 1}`,
    name,
    price,
    image: `/products/${key}/product-${i + 1}.${type}`,
  })),
}));

export const PRODUCTS = CATEGORIES.flatMap((c) => c.products.map((p) => ({ ...p, category: c.key })));
export const findProduct = (id) => PRODUCTS.find((p) => p.id === id) ?? null;
