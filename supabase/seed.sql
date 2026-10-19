-- Run after both migrations, as postgres (SQL Editor) or service_role.
-- Slug conflicts are skipped: reruns do not duplicate or overwrite products.
-- Prices are sample whole NPR amounts, not paisa or live market quotations.
begin;

insert into public.categories (name, slug) values
  ('Groceries & Pantry', 'groceries-pantry'),
  ('Tea & Coffee', 'tea-coffee'),
  ('Home & Kitchen', 'home-kitchen'),
  ('Clothing & Accessories', 'clothing-accessories'),
  ('Personal Care', 'personal-care'),
  ('Electronics & Accessories', 'electronics-accessories')
on conflict (slug) do nothing;

insert into public.products
  (category_id, name, slug, description, price_npr, stock, image_url, is_active)
select c.id, p.name, p.slug, p.description, p.price_npr, p.stock, null, true
from (values
  ('groceries-pantry', 'Premium Basmati Rice 5 kg', 'premium-basmati-rice-5kg',
    'Long-grain basmati rice for everyday meals, pulao and biryani. Sealed 5 kg bag.', 1150, 40),
  ('groceries-pantry', 'Masoor Dal 1 kg', 'masoor-dal-1kg',
    'Cleaned split red lentils for daily dal bhat. Packed in a 1 kg pouch.', 220, 65),
  ('groceries-pantry', 'Mustard Oil 1 L', 'mustard-oil-1l',
    'Mustard cooking oil for tarkari, achar and everyday cooking. One-litre bottle.', 360, 48),
  ('groceries-pantry', 'Nepali Timur Pickle 200 g', 'nepali-timur-pickle-200g',
    'Spicy mixed pickle with the citrus aroma of timur. Packed in a 200 g jar.', 280, 30),
  ('tea-coffee', 'Ilam Orthodox Black Tea 250 g', 'ilam-orthodox-black-tea-250g',
    'Loose-leaf orthodox black tea from Ilam. Brew plain or with a little milk.', 450, 35),
  ('tea-coffee', 'CTC Milk Tea 500 g', 'ctc-milk-tea-500g',
    'Strong CTC tea for Nepali milk chiya. Resealable 500 g pack.', 380, 50),
  ('tea-coffee', 'Nepal Arabica Ground Coffee 250 g', 'nepal-arabica-ground-coffee-250g',
    'Medium-roast Nepali arabica coffee, ground for filter brewing. 250 g bag.', 750, 22),
  ('home-kitchen', 'Stainless Steel Pressure Cooker 3 L', 'steel-pressure-cooker-3l',
    'Three-litre pressure cooker with a locking lid and safety valve for home cooking.', 2850, 15),
  ('home-kitchen', 'Stainless Steel Thali Set', 'stainless-steel-thali-set',
    'One steel dinner plate, two small bowls and one tumbler for a dal bhat meal.', 950, 24),
  ('home-kitchen', 'Insulated Water Bottle 750 ml', 'insulated-water-bottle-750ml',
    'Reusable steel vacuum bottle with a screw cap for office, school or travel.', 850, 32),
  ('home-kitchen', 'Cotton Kitchen Towel Set of 3', 'cotton-kitchen-towels-set-3',
    'Three absorbent cotton towels for drying utensils and daily kitchen use.', 350, 45),
  ('clothing-accessories', 'Cotton Crew Neck T-Shirt - Medium', 'cotton-crew-neck-tshirt-medium',
    'Plain navy cotton T-shirt in size medium with short sleeves and a regular fit.', 650, 28),
  ('clothing-accessories', 'Dhaka Topi - Standard Adult', 'dhaka-topi-standard-adult',
    'Traditional patterned Dhaka topi in a standard adult size for daily or festive wear.', 550, 20),
  ('clothing-accessories', 'Wool Blend Winter Scarf', 'wool-blend-winter-scarf',
    'Soft wool-blend scarf with fringed ends for cool mornings and winter evenings.', 900, 18),
  ('personal-care', 'Herbal Bath Soap 100 g - Pack of 3', 'herbal-bath-soap-100g-pack-3',
    'Three gently scented 100 g bathing soap bars for daily use.', 240, 60),
  ('personal-care', 'Aloe Vera Shampoo 200 ml', 'aloe-vera-shampoo-200ml',
    'Everyday aloe vera shampoo in a 200 ml bottle. Rinse thoroughly after use.', 320, 38),
  ('personal-care', 'Soft Toothbrush - Pack of 2', 'soft-toothbrush-pack-2',
    'Two adult toothbrushes with soft bristles and comfortable grip handles.', 150, 70),
  ('electronics-accessories', 'USB-C Charging Cable 1 m', 'usb-c-charging-cable-1m',
    'One-metre USB-A to USB-C cable for charging and data transfer. Adapter not included.', 300, 55),
  ('electronics-accessories', '10000 mAh Power Bank', 'power-bank-10000mah',
    'Portable 10000 mAh power bank with USB output and battery level indicator.', 1800, 16),
  ('electronics-accessories', 'Wired Earphones with Microphone', 'wired-earphones-microphone',
    'In-ear wired earphones with a 3.5 mm plug and inline microphone for calls.', 600, 34)
) as p(category_slug, name, slug, description, price_npr, stock)
join public.categories c on c.slug = p.category_slug
on conflict (slug) do nothing;

commit;
