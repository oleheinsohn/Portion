// Typical portions and rounded, editable estimates per 100 g (or 100 ml for drinks).
const list = `Banane|a banana|120 89 1 20 0.3
Apfel|an apple|160 52 0.3 12 0.2
Haferflocken|dry rolled oats|50 370 13 59 7
Magerquark|quark cheese|250 67 12 4 0.2
Vollkornbrot|German wholegrain bread|55 215 7 39 2
Brötchen|German white bread roll|60 270 9 54 1.5
Croissant|a buttery croissant|70 406 8 46 21
Hähnchenbrust, gebraten|grilled chicken breast|150 165 31 0 3.6
Reis, gekocht|cooked white rice|180 130 2.7 28 0.3
Ei, gekocht|boiled egg|55 155 13 1 11
Nudeln, gekocht|cooked plain pasta|220 150 5 30 1
Kartoffeln, gekocht|boiled potatoes|200 75 2 15 0.1
Milch 1,5 %|a glass of milk|200 47 3.4 4.9 1.5 ml
Joghurt, natur|plain yogurt|150 64 3.5 4.7 3.5
Skyr|a bowl of skyr yogurt|200 63 11 4 0.2
Erdbeeren|strawberries|150 32 0.7 5.5 0.3
Heidelbeeren|blueberries|100 50 0.7 10 0.3
Himbeeren|raspberries|100 46 1.2 5 0.5
Wassermelone|watermelon|250 30 0.6 7 0.2
Orange|an orange fruit|160 47 0.9 9 0.1
Weintrauben|grapes|120 69 0.7 16 0.2
Ananas|pineapple|150 50 0.5 12 0.1
Mango|mango fruit|150 60 0.8 14 0.4
Kiwi|a kiwi fruit|80 61 1 11 0.5
Birne|a pear|160 57 0.4 12 0.1
Avocado|avocado|100 160 2 2 15
Tomate|red tomatoes|100 18 0.9 2.6 0.2
Gurke|cucumber|100 13 0.6 2 0.2
Karotte|carrots|80 41 0.9 7 0.2
Brokkoli|broccoli|150 34 2.8 4 0.4
Paprika|bell pepper|150 31 1 5 0.3
Grüner Salat|a green leaf salad with tomatoes|180 55 1 4 3.5
Caesar Salad|a caesar salad with chicken and croutons|300 145 10 7 8.5
Griechischer Salat|a Greek salad with feta cheese and olives|300 110 4 4 9
Salat mit Hähnchen|a salad bowl with avocado grilled chicken and tomatoes|350 127 12 5 6
Poké Bowl mit Lachs|a poke bowl with salmon avocado and rice|450 155 8 17 6
Buddha Bowl|a vegan buddha bowl with vegetables and grains|400 130 5 17 5
Obstsalat|a bowl of mixed fruit salad|200 54 0.7 12 0.2
Rührei|scrambled eggs|130 165 11 2 12
Spiegelei|fried sunny side up eggs|60 196 14 1 15
Omelett|an omelette|180 160 11 2 12
Avocadotoast|avocado toast|150 200 6 22 9
Toastbrot|plain toasted white bread|30 265 8 49 3
Brot mit Käse|an open faced cheese sandwich|100 280 13 25 14
Butterbrot|bread with butter|65 300 6 35 15
Brezel|a German soft pretzel|90 280 9 54 3
Laugenstange|a long German pretzel bread stick|90 285 9 54 4
Müsli mit Milch|a bowl of muesli with milk|250 130 5 19 4
Porridge|a bowl of oatmeal porridge|250 108 4 16 3
Joghurt mit Früchten|a yogurt bowl with berries and granola|250 120 5 16 4
Pancakes|a stack of pancakes with syrup|180 250 6 36 9
Waffel|a waffle|100 310 7 37 15
Käsekuchen|a slice of cheesecake|130 300 6 26 19
Apfelkuchen|a slice of apple cake|150 240 3 35 10
Schokokuchen|a slice of chocolate cake|120 370 5 48 18
Schokoladenkeks|a chocolate chip cookie|35 490 6 63 23
Donut|a glazed donut|75 405 5 49 21
Muffin|a muffin|90 380 5 48 18
Schokolade|a bar of chocolate|25 540 7 57 31
Vanilleeis|scoops of ice cream|100 207 3.5 24 11
Gummibärchen|gummy bears|35 340 7 77 0
Mandeln|almonds|30 590 21 6 52
Nussmix|mixed nuts|30 610 18 13 54
Chips|potato chips|50 535 6 52 34
Popcorn|popcorn|50 440 8 62 17
Pizza Margherita|a margherita pizza with mozzarella and basil|330 245 10 31 9
Pizza Salami|a pepperoni pizza|350 270 12 30 11
Burger|a hamburger with cheese|220 260 13 22 13
Pommes frites|french fries|150 310 4 40 15
Döner Kebab|a Turkish doner kebab in pita bread|400 190 11 19 7.5
Dürüm|a doner durum kebab wrap|380 200 11 22 7.5
Chicken Wrap|a chicken tortilla wrap|250 195 11 23 6.5
Currywurst|German currywurst with ketchup|220 240 11 9 18
Bratwurst|a German grilled sausage bratwurst|120 300 13 1 27
Hotdog|a hot dog|170 260 10 23 14
Sandwich|a club sandwich|200 220 11 24 9
Chicken Nuggets|chicken nuggets|120 280 15 18 16
Fischstäbchen|fish fingers|150 210 13 19 9
Schnitzel|breaded Wiener schnitzel|180 250 21 13 13
Bratkartoffeln|German fried potato slices|200 152 3 19 7
Kartoffelpüree|mashed potatoes|200 100 2 14 4
Kartoffelsalat|potato salad|200 145 2 15 8
Käsespätzle|German cheese spaetzle with fried onions|350 195 8 22 8
Frikadelle|a German meat patty|100 240 16 9 16
Steak|a grilled beef steak|200 230 27 0 13
Gegrillter Lachs|a grilled salmon fillet|160 208 22 0 13
Lachs mit Reis|a plate of salmon with rice and vegetables|400 153 11 16 5
Hähnchen mit Reis|a plate of rice chicken and broccoli|420 135 12 16 2.5
Hähnchencurry mit Reis|chicken curry with rice|400 150 9 16 5.5
Gebratener Reis|fried rice with egg and vegetables|320 165 5 24 5.5
Gebratene Nudeln|chinese stir fried noodles|350 170 6 24 5.5
Spaghetti Bolognese|spaghetti bolognese with meat sauce|380 153 7 19 5
Pasta mit Tomatensauce|spaghetti pasta with red tomato sauce and basil|350 134 4.5 23 2.5
Spaghetti Carbonara|spaghetti carbonara with bacon|350 215 9 24 9
Pasta mit Pesto|pasta with green pesto|320 210 6 26 9
Lasagne|a serving of lasagna|350 160 9 14 7.5
Gnocchi|gnocchi|300 155 4 28 3
Tortellini|tortellini|280 220 9 32 6
Risotto|mushroom risotto|350 150 4 22 5
Chili con Carne|chili con carne with beans|350 115 9 10 4
Tomatensuppe|tomato soup|300 54 1.5 7 2
Linsensuppe|lentil soup|350 88 5 11 2.5
Kürbissuppe|pumpkin soup|300 65 1 8 3
Ramen|Japanese ramen noodle soup|500 90 5 10 3.3
Sushi|sushi rolls and nigiri|250 145 6 24 2.5
Frühlingsrollen|spring rolls|120 230 5 28 11
Falafel|fried falafel balls|120 330 13 32 17
Burrito|a burrito|330 200 9 23 8
Tacos|mexican tacos|200 220 10 20 11
Tofu|tofu cubes|150 140 15 2 8
Butter|butter|10 740 0.7 0.6 82
Gouda|gouda cheese|30 355 25 0 28
Mozzarella|mozzarella cheese|125 250 18 2 19
Olivenöl|olive oil|10 884 0 0 100
Erdnussbutter|peanut butter|20 600 26 12 49
Kaffee, schwarz|a cup of black coffee|200 2 0.2 0 0 ml
Cappuccino|a cappuccino|180 48 2.7 4 2.3 ml
Latte macchiato|a tall latte macchiato|250 55 3 5 2.6 ml
Orangensaft|a glass of orange juice|200 45 0.7 10 0.2 ml
Cola|a glass of cola|330 42 0 10.6 0 ml
Smoothie|a fruit smoothie|250 62 1 13 0.5 ml
Wasser|a glass of water|250 0 0 0 0 ml`
export const foods = list.split('\n').map((line) => {
  const [name, label, values] = line.split('|')
  const [qty, kcal, p, c, f, unit = 'g'] = values.split(' ')
  return { name, label, qty: +qty, kcal: +kcal, p: +p, c: +c, f: +f, unit }
})
