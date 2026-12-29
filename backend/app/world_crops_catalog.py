"""
Comprehensive global catalog of major cultivated crops (FAO-aligned categories).
Covers cereals, legumes/pulses, roots & tubers, vegetables, fruits & melons,
nuts & oilseeds, fiber crops, plantation/sugar/beverage crops, spices & herbs,
and forage/specialty crops cultivated worldwide.
"""

# Tuple schema for compact, readable, easily maintainable global definitions:
# (name, scientific_name, category, t_min, t_max, ph_min, ph_max, rain_mm, soils, seasons, water, days, n_low, n_high, p_low, p_high, k_low, k_high)
RAW_WORLD_CROPS = [
    # --- CEREALS & GRAINS ---
    ("Rice", "Oryza sativa", "Cereal", 22, 35, 5.5, 6.8, 1200, "Clay loam, alluvial, silty clay", "Kharif / Monsoon", "High", 125, 70, 110, 35, 60, 35, 55),
    ("Wheat", "Triticum aestivum", "Cereal", 12, 24, 6.0, 7.2, 500, "Loamy, clay loam, alluvial", "Rabi / Winter", "Low-Moderate", 120, 55, 95, 35, 65, 25, 55),
    ("Maize", "Zea mays", "Cereal", 18, 32, 5.8, 7.0, 700, "Fertile loamy, alluvial, clay loam", "Kharif / Summer, Spring", "Moderate", 105, 65, 110, 35, 65, 20, 50),
    ("Barley", "Hordeum vulgare", "Cereal", 10, 22, 6.0, 8.0, 400, "Loamy, sandy loam, light clay", "Rabi / Winter", "Low", 100, 45, 75, 25, 50, 25, 50),
    ("Oats", "Avena sativa", "Cereal", 10, 22, 5.5, 7.0, 500, "Loamy, clay loam", "Cool Season / Winter", "Moderate", 110, 45, 80, 30, 55, 30, 55),
    ("Rye", "Secale cereale", "Cereal", 5, 20, 5.0, 7.0, 400, "Sandy loam, poor acidic soils", "Winter", "Low", 130, 40, 70, 25, 50, 25, 45),
    ("Sorghum", "Sorghum bicolor", "Cereal", 22, 36, 5.5, 8.0, 450, "Clay loam, sandy loam, vertisol", "Kharif / Dry Summer", "Low", 110, 50, 85, 25, 50, 25, 50),
    ("Pearl Millet", "Cenchrus americanus", "Cereal", 25, 38, 6.0, 8.0, 350, "Sandy, sandy loam, dry soils", "Kharif / Summer", "Low", 85, 35, 65, 20, 40, 20, 40),
    ("Finger Millet", "Eleusine coracana", "Cereal", 20, 32, 5.0, 7.5, 600, "Red loamy, lateritic, alluvial", "Kharif / Rainfed", "Low-Moderate", 105, 35, 65, 20, 40, 20, 40),
    ("Foxtail Millet", "Setaria italica", "Cereal", 18, 30, 5.5, 7.5, 400, "Sandy loam, red loam", "Summer / Rainfed", "Low", 80, 30, 55, 20, 40, 20, 35),
    ("Proso Millet", "Panicum miliaceum", "Cereal", 18, 32, 5.5, 7.2, 350, "Loamy, sandy loam", "Short Summer", "Low", 70, 30, 55, 20, 35, 20, 35),
    ("Triticale", "× Triticosecale", "Cereal", 10, 23, 5.5, 7.5, 480, "Loamy, sandy loam", "Winter / Cool Season", "Low-Moderate", 125, 50, 85, 30, 55, 25, 50),
    ("Quinoa", "Chenopodium quinoa", "Cereal", 10, 24, 6.0, 8.5, 380, "Well-drained loamy, sandy", "Cool / Highland", "Low", 110, 45, 80, 25, 50, 35, 65),
    ("Amaranth", "Amaranthus cruentus", "Cereal", 20, 32, 6.0, 7.5, 450, "Well-drained loamy, fertile soil", "Warm Season", "Low-Moderate", 95, 40, 70, 25, 45, 30, 55),
    ("Buckwheat", "Fagopyrum esculentum", "Cereal", 14, 24, 5.5, 7.0, 450, "Light loamy, acidic upland", "Cool Summer", "Low-Moderate", 75, 25, 50, 20, 40, 25, 45),
    ("Teff", "Eragrostis tef", "Cereal", 16, 28, 5.5, 7.5, 450, "Heavy black vertisol, loam", "Highland Rainy Season", "Low-Moderate", 100, 35, 65, 25, 45, 20, 40),
    ("Wild Rice", "Zizania palustris", "Cereal", 15, 26, 6.0, 7.5, 1000, "Saturated organic mud, shallow paddy", "Temperate Summer", "High", 115, 40, 70, 25, 45, 30, 55),

    # --- LEGUMES & PULSES ---
    ("Soybean", "Glycine max", "Legume", 20, 30, 6.0, 6.8, 750, "Well-drained loamy, silt loam", "Kharif / Summer", "Moderate", 100, 20, 50, 40, 70, 35, 65),
    ("Chickpea", "Cicer arietinum", "Legume", 15, 26, 6.0, 8.0, 380, "Deep loamy, clay loam, black soil", "Rabi / Cool Season", "Low", 105, 15, 35, 35, 60, 25, 50),
    ("Lentil", "Lens culinaris", "Legume", 14, 25, 6.0, 7.5, 380, "Well-drained loamy, clay loam", "Rabi / Cool Season", "Low", 110, 15, 30, 30, 55, 20, 45),
    ("Field Pea", "Pisum sativum", "Legume", 10, 22, 6.0, 7.5, 450, "Well-drained loamy, silt loam", "Cool Season / Rabi", "Moderate", 90, 20, 40, 35, 60, 30, 55),
    ("Cowpea", "Vigna unguiculata", "Legume", 22, 35, 5.5, 7.0, 450, "Sandy loam, well-drained loam", "Warm / Kharif", "Low", 85, 15, 35, 30, 55, 25, 50),
    ("Pigeon Pea", "Cajanus cajan", "Legume", 20, 35, 5.5, 7.5, 650, "Deep loamy, black cotton soil", "Kharif / Semi-arid", "Low-Moderate", 160, 20, 40, 35, 60, 25, 50),
    ("Mung Bean", "Vigna radiata", "Legume", 22, 35, 6.2, 7.5, 480, "Well-drained loamy, sandy loam", "Summer / Kharif", "Low-Moderate", 68, 15, 35, 30, 50, 20, 45),
    ("Black Gram (Urad)", "Vigna mungo", "Legume", 22, 34, 6.0, 7.5, 550, "Loamy, clay loam, black soil", "Kharif / Summer", "Low-Moderate", 80, 15, 35, 30, 50, 20, 45),
    ("Common Bean", "Phaseolus vulgaris", "Legume", 16, 26, 6.0, 6.8, 550, "Fertile well-drained loam", "Spring, Summer", "Moderate", 85, 25, 50, 40, 65, 35, 60),
    ("Faba Bean", "Vicia faba", "Legume", 10, 22, 6.5, 8.0, 500, "Deep clay loam, silt loam", "Cool / Winter", "Moderate", 120, 20, 40, 35, 60, 30, 55),
    ("Lima Bean", "Phaseolus lunatus", "Legume", 18, 28, 6.0, 6.8, 550, "Light sandy loam, loam", "Warm Season", "Moderate", 95, 20, 45, 35, 60, 35, 60),
    ("Lupin", "Lupinus albus", "Legume", 12, 24, 5.0, 6.8, 450, "Acidic sandy loam, well-drained", "Cool Season", "Low", 130, 15, 30, 30, 55, 25, 50),
    ("Bambara Groundnut", "Vigna subterranea", "Legume", 20, 32, 5.0, 6.5, 500, "Well-drained sandy loam", "Warm Rainfed", "Low", 120, 15, 30, 25, 50, 25, 45),
    ("Moth Bean", "Vigna aconitifolia", "Legume", 24, 38, 6.5, 8.0, 300, "Arid sandy, desert loam", "Hot Dry Summer", "Low", 75, 10, 25, 20, 40, 20, 35),
    ("Horse Gram", "Macrotyloma uniflorum", "Legume", 20, 32, 5.5, 7.5, 400, "Poor red loamy, gravelly", "Rainfed Post-Monsoon", "Low", 95, 15, 30, 25, 45, 20, 35),

    # --- ROOTS & TUBERS ---
    ("Potato", "Solanum tuberosum", "Root & Tuber", 15, 22, 5.2, 6.4, 550, "Loose sandy loam, silt loam", "Rabi / Cool Season", "Moderate", 100, 60, 95, 45, 75, 65, 115),
    ("Sweet Potato", "Ipomoea batatas", "Root & Tuber", 21, 30, 5.5, 6.5, 700, "Sandy loam, well-drained light loam", "Warm Season", "Moderate", 120, 40, 70, 35, 60, 65, 110),
    ("Cassava", "Manihot esculenta", "Root & Tuber", 22, 34, 5.5, 6.8, 1000, "Deep friable sandy loam", "Tropical Year-round", "Low-Moderate", 270, 45, 80, 30, 55, 60, 105),
    ("Yam", "Dioscorea spp.", "Root & Tuber", 24, 32, 5.5, 6.8, 1100, "Deep loose fertile loam", "Tropical Rainy Season", "Moderate-High", 240, 50, 85, 35, 60, 70, 115),
    ("Taro", "Colocasia esculenta", "Root & Tuber", 21, 30, 5.5, 6.5, 1400, "Rich moist loamy, organic wetland", "Tropical Wet", "High", 210, 55, 90, 35, 65, 65, 110),
    ("Sugar Beet", "Beta vulgaris", "Root & Tuber", 14, 24, 6.5, 7.8, 550, "Deep fertile clay loam, silt loam", "Spring, Cool Season", "Moderate", 160, 70, 110, 40, 65, 75, 120),
    ("Carrot", "Daucus carota", "Root & Tuber", 14, 24, 6.0, 6.8, 500, "Deep stone-free sandy loam", "Cool Season / Spring", "Moderate", 80, 45, 75, 35, 60, 60, 100),
    ("Beetroot", "Beta vulgaris subsp. vulgaris", "Root & Tuber", 14, 24, 6.0, 7.5, 480, "Deep friable loam, sandy loam", "Cool Season", "Moderate", 65, 45, 75, 35, 55, 55, 95),
    ("Radish", "Raphanus sativus", "Root & Tuber", 12, 24, 6.0, 7.0, 450, "Light sandy loam, friable soil", "Cool / Autumn", "Moderate", 40, 35, 60, 25, 45, 40, 70),
    ("Turnip", "Brassica rapa subsp. rapa", "Root & Tuber", 12, 22, 6.0, 7.2, 480, "Well-drained loamy soil", "Cool / Winter", "Moderate", 55, 40, 65, 30, 50, 45, 75),
    ("Rutabaga", "Brassica napobrassica", "Root & Tuber", 10, 20, 6.0, 7.0, 550, "Deep fertile loamy soil", "Cool Temperate", "Moderate", 95, 45, 75, 35, 55, 50, 85),
    ("Parsnip", "Pastinaca sativa", "Root & Tuber", 10, 20, 6.0, 7.0, 550, "Deep loose stone-free loam", "Temperate Spring", "Moderate", 130, 40, 70, 35, 55, 55, 90),
    ("Horseradish", "Armoracia rusticana", "Root & Tuber", 8, 22, 6.0, 7.2, 600, "Deep rich moist loam", "Perennial Temperate", "Moderate", 180, 45, 75, 30, 50, 55, 90),
    ("Jerusalem Artichoke", "Helianthus tuberosus", "Root & Tuber", 12, 26, 6.0, 7.5, 500, "Loose loamy, sandy loam", "Temperate Summer", "Low-Moderate", 150, 35, 65, 30, 55, 55, 95),

    # --- VEGETABLES & GREENS ---
    ("Tomato", "Solanum lycopersicum", "Vegetable", 20, 28, 6.0, 6.8, 600, "Well-drained loamy, sandy loam", "Spring, Summer, Autumn", "Moderate-High", 95, 65, 110, 45, 75, 60, 100),
    ("Pepper", "Capsicum annuum", "Vegetable", 20, 30, 6.0, 6.8, 650, "Well-drained loamy, sandy loam", "Spring, Summer", "Moderate", 90, 55, 95, 40, 70, 55, 95),
    ("Eggplant", "Solanum melongena", "Vegetable", 22, 32, 5.8, 6.8, 650, "Deep fertile loamy, silt loam", "Warm Season", "Moderate", 105, 60, 100, 40, 70, 55, 95),
    ("Onion", "Allium cepa", "Vegetable", 14, 26, 6.0, 7.0, 500, "Loose sandy loam, silt loam", "Rabi, Kharif, Spring", "Moderate", 120, 60, 95, 40, 65, 55, 90),
    ("Garlic", "Allium sativum", "Vegetable", 12, 24, 6.0, 7.0, 480, "Fertile well-drained loam", "Autumn / Rabi", "Moderate", 150, 55, 90, 35, 60, 50, 85),
    ("Leek", "Allium porrum", "Vegetable", 12, 22, 6.0, 7.0, 600, "Deep organic-rich loam", "Cool Temperate", "Moderate", 130, 65, 100, 35, 60, 55, 90),
    ("Shallot", "Allium cepa var. aggregatum", "Vegetable", 14, 26, 6.0, 7.0, 500, "Light fertile sandy loam", "Cool / Mild Season", "Moderate", 95, 50, 80, 35, 55, 50, 80),
    ("Cabbage", "Brassica oleracea var. capitata", "Vegetable", 14, 22, 6.0, 7.2, 600, "Fertile moisture-retentive loam", "Cool Season / Rabi", "Moderate-High", 90, 75, 120, 40, 65, 60, 100),
    ("Cauliflower", "Brassica oleracea var. botrytis", "Vegetable", 14, 22, 6.0, 7.0, 600, "Deep fertile clay loam", "Cool Season / Rabi", "Moderate-High", 95, 75, 115, 40, 65, 60, 95),
    ("Broccoli", "Brassica oleracea var. italica", "Vegetable", 14, 22, 6.0, 7.0, 580, "Rich well-drained loam", "Cool Season", "Moderate", 80, 70, 110, 40, 65, 55, 90),
    ("Brussels Sprouts", "Brassica oleracea var. gemmifera", "Vegetable", 10, 20, 6.0, 7.2, 620, "Heavy fertile loam", "Cool Autumn", "Moderate", 120, 70, 110, 40, 65, 60, 95),
    ("Kale", "Brassica oleracea var. sabellica", "Vegetable", 10, 22, 6.0, 7.5, 550, "Fertile organic loam", "Cool / Winter", "Moderate", 65, 55, 90, 30, 55, 45, 80),
    ("Kohlrabi", "Brassica oleracea var. gongylodes", "Vegetable", 12, 22, 6.0, 7.2, 500, "Well-drained loamy soil", "Cool Season", "Moderate", 55, 50, 80, 30, 55, 45, 80),
    ("Bok Choy", "Brassica rapa subsp. chinensis", "Vegetable", 12, 22, 6.0, 7.2, 550, "Rich moist loamy soil", "Cool / Spring", "Moderate-High", 45, 55, 85, 30, 50, 45, 75),
    ("Spinach", "Spinacia oleracea", "Vegetable", 10, 22, 6.5, 7.5, 450, "Fertile sandy loam, organic", "Cool Season / Rabi", "Moderate", 45, 50, 85, 30, 50, 45, 75),
    ("Lettuce", "Lactuca sativa", "Vegetable", 10, 20, 6.0, 7.0, 450, "Loose humus-rich loam", "Cool / Spring", "Moderate-High", 55, 50, 80, 30, 50, 45, 75),
    ("Swiss Chard", "Beta vulgaris subsp. vulgaris", "Vegetable", 12, 24, 6.0, 7.2, 500, "Fertile well-drained loam", "Spring, Autumn", "Moderate", 55, 50, 80, 30, 50, 45, 80),
    ("Arugula", "Eruca vesicaria", "Vegetable", 10, 22, 6.0, 7.0, 400, "Light fertile loam", "Cool Season", "Moderate", 35, 35, 65, 25, 45, 35, 60),
    ("Celery", "Apium graveolens", "Vegetable", 14, 22, 6.0, 7.0, 750, "Deep moisture-rich organic loam", "Cool Temperate", "High", 110, 70, 110, 40, 65, 65, 105),
    ("Asparagus", "Asparagus officinalis", "Vegetable", 15, 25, 6.5, 7.5, 600, "Deep sandy loam, well-drained", "Perennial Temperate", "Moderate", 365, 55, 90, 40, 65, 60, 100),
    ("Artichoke", "Cynara cardunculus", "Vegetable", 14, 24, 6.5, 7.8, 550, "Deep fertile clay loam", "Mediterranean Perennial", "Moderate", 150, 60, 95, 35, 60, 60, 100),
    ("Cucumber", "Cucumis sativus", "Vegetable", 20, 30, 6.0, 7.0, 600, "Warm fertile sandy loam", "Summer, Spring", "Moderate-High", 60, 55, 90, 35, 60, 55, 95),
    ("Zucchini", "Cucurbita pepo", "Vegetable", 18, 29, 6.0, 7.2, 550, "Rich well-drained loam", "Spring, Summer", "Moderate", 52, 55, 90, 35, 60, 55, 95),
    ("Pumpkin", "Cucurbita moschata", "Vegetable", 20, 32, 6.0, 6.8, 650, "Fertile deep loamy soil", "Warm Season", "Moderate", 110, 50, 85, 35, 60, 55, 95),
    ("Butternut Squash", "Cucurbita moschata", "Vegetable", 18, 30, 6.0, 7.0, 600, "Well-drained fertile loam", "Warm Season", "Moderate", 105, 50, 85, 35, 60, 55, 95),
    ("Bitter Gourd", "Momordica charantia", "Vegetable", 24, 35, 6.0, 6.7, 700, "Sandy loam, alluvial", "Summer / Kharif", "Moderate", 65, 45, 80, 30, 55, 45, 80),
    ("Bottle Gourd", "Lagenaria siceraria", "Vegetable", 22, 34, 6.0, 7.0, 650, "Fertile sandy loam, silt loam", "Summer / Kharif", "Moderate", 70, 45, 80, 30, 55, 45, 80),
    ("Ridge Gourd", "Luffa acutangula", "Vegetable", 24, 34, 6.0, 7.0, 700, "Loamy, sandy loam", "Kharif / Summer", "Moderate", 60, 40, 75, 30, 50, 40, 75),
    ("Snake Gourd", "Trichosanthes cucumerina", "Vegetable", 24, 35, 6.0, 7.0, 750, "Rich loamy soil", "Tropical Summer", "Moderate", 70, 45, 75, 30, 50, 45, 75),
    ("Ash Gourd", "Benincasa hispida", "Vegetable", 22, 34, 6.0, 7.0, 650, "Well-drained sandy loam", "Summer / Kharif", "Moderate", 120, 45, 75, 30, 55, 45, 80),
    ("Chayote", "Sechium edule", "Vegetable", 18, 28, 6.0, 6.8, 900, "Humus-rich moist loam", "Subtropical / Highland", "Moderate-High", 130, 45, 75, 30, 55, 50, 85),
    ("Okra", "Abelmoschus esculentus", "Vegetable", 24, 35, 6.0, 6.8, 600, "Well-drained sandy loam", "Summer / Kharif", "Moderate", 65, 50, 85, 30, 55, 45, 80),
    ("Sweet Corn", "Zea mays convar. saccharata", "Vegetable", 18, 30, 5.8, 7.0, 650, "Rich well-drained loam", "Spring, Summer", "Moderate-High", 80, 75, 120, 40, 65, 50, 85),
    ("Button Mushroom", "Agaricus bisporus", "Vegetable", 14, 22, 6.5, 7.5, 0, "Pasteurized composted straw substrate", "Indoor Year-round", "Moderate", 45, 40, 70, 25, 45, 30, 55),
    ("Oyster Mushroom", "Pleurotus ostreatus", "Vegetable", 18, 28, 5.5, 7.0, 0, "Pasteurized sawdust or straw", "Indoor Year-round", "Moderate", 30, 35, 60, 20, 40, 25, 45),

    # --- FRUITS & MELONS ---
    ("Apple", "Malus domestica", "Fruit", 12, 24, 6.0, 6.8, 800, "Deep well-drained loamy", "Perennial (Temperate)", "Moderate", 150, 25, 50, 65, 120, 120, 190),
    ("Grape", "Vitis vinifera", "Fruit", 16, 30, 5.8, 7.0, 600, "Sandy loam, gravelly loam", "Perennial (Warm-Temperate)", "Low-Moderate", 135, 25, 55, 60, 120, 120, 200),
    ("Banana", "Musa acuminata", "Fruit", 24, 34, 5.8, 7.0, 1500, "Deep rich alluvial, clay loam", "Tropical Year-round", "High", 320, 90, 150, 45, 80, 140, 220),
    ("Plantain", "Musa × paradisiaca", "Fruit", 24, 34, 5.5, 7.0, 1500, "Deep fertile organic loam", "Tropical Year-round", "High", 340, 80, 130, 40, 75, 130, 210),
    ("Mango", "Mangifera indica", "Fruit", 24, 38, 5.5, 7.5, 900, "Deep well-drained alluvial, loam", "Tropical Perennial", "Moderate", 160, 35, 65, 30, 60, 50, 95),
    ("Orange", "Citrus × sinensis", "Fruit", 18, 32, 6.0, 7.0, 900, "Deep well-drained sandy loam", "Subtropical Perennial", "Moderate", 210, 55, 95, 35, 65, 65, 115),
    ("Lemon", "Citrus limon", "Fruit", 16, 30, 6.0, 7.2, 750, "Well-drained loamy, sandy loam", "Subtropical Perennial", "Moderate", 180, 50, 85, 30, 60, 60, 105),
    ("Lime", "Citrus aurantiifolia", "Fruit", 20, 34, 6.0, 7.5, 800, "Well-drained sandy loam", "Tropical Perennial", "Moderate", 160, 45, 80, 30, 55, 55, 95),
    ("Mandarin", "Citrus reticulata", "Fruit", 16, 30, 5.8, 7.0, 850, "Deep well-drained loam", "Subtropical Perennial", "Moderate", 190, 50, 85, 30, 60, 60, 105),
    ("Grapefruit", "Citrus × paradisi", "Fruit", 20, 34, 6.0, 7.2, 950, "Sandy loam, deep alluvial", "Subtropical Perennial", "Moderate", 220, 55, 95, 35, 65, 65, 110),
    ("Pomelo", "Citrus maxima", "Fruit", 22, 34, 5.8, 7.0, 1100, "Deep fertile alluvial loam", "Tropical Perennial", "Moderate-High", 210, 50, 85, 35, 60, 60, 105),
    ("Pineapple", "Ananas comosus", "Fruit", 22, 32, 4.5, 5.8, 1200, "Acidic well-drained sandy loam", "Tropical Perennial", "Moderate", 450, 65, 110, 30, 55, 85, 145),
    ("Papaya", "Carica papaya", "Fruit", 22, 34, 6.0, 6.8, 1100, "Well-drained fertile loam", "Tropical Year-round", "Moderate-High", 270, 65, 110, 45, 80, 80, 130),
    ("Guava", "Psidium guajava", "Fruit", 20, 34, 5.0, 7.5, 900, "Deep alluvial, sandy loam", "Tropical Perennial", "Moderate", 140, 40, 75, 30, 55, 50, 90),
    ("Lychee", "Litchi chinensis", "Fruit", 18, 32, 5.5, 6.5, 1200, "Deep fertile moisture-rich loam", "Subtropical Perennial", "Moderate-High", 150, 40, 70, 30, 55, 55, 95),
    ("Rambutan", "Nephelium lappaceum", "Fruit", 24, 34, 5.0, 6.5, 1800, "Deep acidic organic loam", "Humid Tropical", "High", 160, 40, 70, 30, 55, 55, 95),
    ("Mangosteen", "Garcinia mangostana", "Fruit", 24, 32, 5.5, 6.5, 2000, "Rich moist volcanic loam", "Humid Tropical", "High", 180, 35, 65, 25, 50, 50, 90),
    ("Durian", "Durio zibethinus", "Fruit", 24, 34, 5.5, 6.5, 2000, "Deep well-drained sandy clay loam", "Humid Tropical", "High", 150, 45, 80, 30, 60, 65, 110),
    ("Jackfruit", "Artocarpus heterophyllus", "Fruit", 22, 35, 5.5, 7.0, 1200, "Deep alluvial, well-drained loam", "Tropical Perennial", "Moderate", 180, 40, 70, 25, 50, 50, 90),
    ("Passion Fruit", "Passiflora edulis", "Fruit", 18, 30, 5.8, 7.0, 1100, "Deep fertile well-drained loam", "Tropical / Subtropical", "Moderate", 180, 45, 80, 35, 60, 60, 105),
    ("Dragon Fruit", "Selenicereus undatus", "Fruit", 20, 35, 5.5, 7.0, 600, "Well-drained sandy loam", "Warm Arid-Tropical", "Low", 180, 35, 65, 30, 55, 55, 95),
    ("Kiwi", "Actinidia deliciosa", "Fruit", 12, 24, 5.5, 6.5, 1000, "Deep fertile well-drained loam", "Temperate Perennial", "Moderate-High", 160, 45, 80, 35, 60, 65, 110),
    ("Avocado", "Persea americana", "Fruit", 16, 28, 5.5, 6.5, 1000, "Deep very well-drained loam", "Subtropical Perennial", "Moderate", 200, 45, 80, 30, 55, 60, 105),
    ("Peach", "Prunus persica", "Fruit", 14, 28, 6.0, 6.8, 650, "Deep sandy loam, well-drained", "Temperate Perennial", "Moderate", 135, 35, 65, 30, 55, 55, 95),
    ("Nectarine", "Prunus persica var. nucipersica", "Fruit", 14, 28, 6.0, 6.8, 650, "Deep well-drained sandy loam", "Temperate Perennial", "Moderate", 135, 35, 65, 30, 55, 55, 95),
    ("Plum", "Prunus domestica", "Fruit", 12, 26, 6.0, 7.0, 700, "Deep loamy, clay loam", "Temperate Perennial", "Moderate", 130, 30, 60, 25, 50, 50, 90),
    ("Apricot", "Prunus armeniaca", "Fruit", 12, 26, 6.0, 7.2, 500, "Well-drained sandy loam", "Temperate Perennial", "Low-Moderate", 120, 30, 55, 25, 50, 50, 85),
    ("Cherry", "Prunus avium", "Fruit", 12, 24, 6.0, 7.0, 650, "Deep well-drained loamy soil", "Temperate Perennial", "Moderate", 110, 30, 55, 25, 50, 50, 90),
    ("Pear", "Pyrus communis", "Fruit", 12, 24, 6.0, 7.0, 750, "Deep fertile clay loam", "Temperate Perennial", "Moderate", 145, 30, 55, 35, 65, 60, 105),
    ("Quince", "Cydonia oblonga", "Fruit", 12, 25, 6.0, 7.0, 650, "Deep moist loamy soil", "Temperate Perennial", "Moderate", 150, 25, 50, 30, 55, 50, 85),
    ("Fig", "Ficus carica", "Fruit", 18, 34, 6.0, 7.5, 480, "Well-drained loamy, calcareous", "Mediterranean Perennial", "Low", 140, 25, 50, 25, 50, 45, 80),
    ("Pomegranate", "Punica granatum", "Fruit", 20, 38, 6.0, 7.5, 450, "Well-drained sandy loam, calcareous", "Semi-Arid Perennial", "Low-Moderate", 160, 35, 65, 30, 55, 50, 90),
    ("Date Palm", "Phoenix dactylifera", "Fruit", 26, 44, 7.0, 8.5, 200, "Deep sandy loam, desert alluvial", "Arid Perennial", "Low-Moderate", 180, 40, 70, 25, 50, 60, 105),
    ("Olive", "Olea europaea", "Fruit", 15, 32, 6.5, 8.5, 400, "Rocky calcareous well-drained loam", "Mediterranean Perennial", "Low", 180, 30, 55, 20, 45, 50, 85),
    ("Persimmon", "Diospyros kaki", "Fruit", 14, 28, 6.0, 6.8, 750, "Deep fertile loamy soil", "Subtropical Perennial", "Moderate", 160, 30, 55, 25, 50, 50, 85),
    ("Loquat", "Eriobotrya japonica", "Fruit", 14, 26, 6.0, 7.0, 800, "Well-drained fertile loam", "Subtropical Perennial", "Moderate", 150, 30, 55, 25, 50, 45, 80),
    ("Mulberry", "Morus alba", "Fruit", 16, 30, 6.0, 7.0, 700, "Deep well-drained loam", "Subtropical / Temperate", "Moderate", 100, 45, 75, 30, 55, 45, 80),
    ("Strawberry", "Fragaria × ananassa", "Fruit", 14, 24, 5.5, 6.5, 600, "Well-drained sandy loam, organic", "Cool / Spring", "Moderate-High", 90, 45, 80, 35, 65, 65, 110),
    ("Blueberry", "Vaccinium corymbosum", "Fruit", 12, 24, 4.5, 5.5, 850, "Acidic organic sandy loam", "Temperate Perennial", "Moderate-High", 120, 30, 60, 25, 45, 40, 75),
    ("Raspberry", "Rubus idaeus", "Fruit", 12, 24, 5.5, 6.5, 700, "Well-drained organic loam", "Temperate Perennial", "Moderate", 110, 40, 70, 30, 55, 50, 85),
    ("Blackberry", "Rubus fruticosus", "Fruit", 14, 26, 5.5, 6.8, 650, "Well-drained fertile loam", "Temperate Perennial", "Moderate", 110, 40, 70, 30, 55, 50, 85),
    ("Cranberry", "Vaccinium macrocarpon", "Fruit", 10, 22, 4.2, 5.2, 1000, "Acidic peat and sand bog", "Cool Temperate", "High", 150, 25, 45, 20, 40, 35, 65),
    ("Watermelon", "Citrullus lanatus", "Fruit", 24, 36, 6.0, 6.8, 450, "Deep well-drained sandy loam", "Summer / Warm Season", "Moderate", 85, 50, 85, 35, 60, 60, 100),
    ("Muskmelon", "Cucumis melo", "Fruit", 22, 34, 6.0, 6.8, 420, "Well-drained sandy loam", "Summer / Dry Warm", "Moderate", 80, 50, 80, 35, 60, 60, 100),
    ("Coconut", "Cocos nucifera", "Fruit", 24, 34, 5.5, 7.5, 1600, "Coastal sandy loam, alluvial", "Tropical Coastal", "Moderate-High", 365, 55, 95, 35, 60, 110, 175),
    ("Sapodilla (Chikoo)", "Manilkara zapota", "Fruit", 24, 36, 6.0, 7.5, 1100, "Deep sandy loam, alluvial", "Tropical Perennial", "Moderate", 180, 35, 65, 25, 50, 50, 85),
    ("Custard Apple", "Annona squamosa", "Fruit", 22, 36, 6.0, 7.5, 600, "Light rocky loamy, well-drained", "Semi-Arid Tropical", "Low", 140, 30, 55, 25, 50, 45, 80),
    ("Tamarind", "Tamarindus indica", "Fruit", 24, 38, 5.5, 7.5, 650, "Deep alluvial, dry loam", "Tropical Semi-Arid", "Low", 200, 25, 50, 20, 45, 40, 75),
    ("Starfruit (Carambola)", "Averrhoa carambola", "Fruit", 22, 34, 5.5, 6.8, 1300, "Deep fertile well-drained loam", "Tropical Perennial", "Moderate", 150, 35, 65, 25, 50, 50, 85),

    # --- NUTS & OILSEEDS ---
    ("Almond", "Prunus dulcis", "Nut & Oilseed", 14, 28, 6.5, 7.5, 450, "Deep well-drained sandy loam", "Mediterranean Perennial", "Low-Moderate", 180, 45, 80, 30, 55, 65, 110),
    ("Walnut", "Juglans regia", "Nut & Oilseed", 12, 26, 6.0, 7.5, 750, "Deep rich well-drained loam", "Temperate Perennial", "Moderate", 180, 50, 85, 30, 55, 65, 110),
    ("Cashew", "Anacardium occidentale", "Nut & Oilseed", 24, 36, 5.5, 6.5, 1000, "Coastal sandy loam, red laterite", "Tropical Perennial", "Low", 160, 30, 55, 20, 45, 40, 75),
    ("Pistachio", "Pistacia vera", "Nut & Oilseed", 16, 36, 7.0, 8.2, 300, "Deep sandy loam, alkaline", "Arid Temperate", "Low", 180, 40, 70, 25, 50, 55, 95),
    ("Hazelnut", "Corylus avellana", "Nut & Oilseed", 12, 24, 6.0, 7.2, 850, "Deep fertile loamy soil", "Temperate Perennial", "Moderate", 160, 35, 65, 25, 50, 55, 90),
    ("Pecan", "Carya illinoinensis", "Nut & Oilseed", 18, 32, 6.0, 7.0, 900, "Deep alluvial river-bottom loam", "Subtropical Perennial", "Moderate-High", 180, 55, 90, 30, 55, 65, 110),
    ("Macadamia", "Macadamia integrifolia", "Nut & Oilseed", 16, 28, 5.5, 6.5, 1200, "Deep volcanic well-drained loam", "Subtropical Perennial", "Moderate", 200, 35, 65, 25, 50, 55, 95),
    ("Chestnut", "Castanea sativa", "Nut & Oilseed", 12, 25, 5.0, 6.5, 900, "Deep acidic well-drained loam", "Temperate Perennial", "Moderate", 160, 30, 55, 25, 45, 45, 80),
    ("Peanut (Groundnut)", "Arachis hypogaea", "Nut & Oilseed", 22, 34, 6.0, 7.0, 600, "Loose well-drained sandy loam", "Kharif / Summer", "Low-Moderate", 115, 20, 40, 35, 65, 40, 70),
    ("Sunflower", "Helianthus annuus", "Nut & Oilseed", 18, 30, 6.0, 7.5, 480, "Deep fertile loamy, clay loam", "Spring, Kharif, Rabi", "Low-Moderate", 95, 45, 80, 35, 60, 50, 90),
    ("Rapeseed / Canola", "Brassica napus", "Nut & Oilseed", 12, 24, 6.0, 7.5, 500, "Fertile loamy, clay loam", "Rabi / Cool Season", "Moderate", 115, 65, 105, 35, 60, 40, 75),
    ("Mustard", "Brassica juncea", "Nut & Oilseed", 12, 25, 6.0, 7.5, 400, "Loamy, sandy loam", "Rabi / Winter", "Low", 105, 50, 85, 30, 55, 35, 65),
    ("Sesame", "Sesamum indicum", "Nut & Oilseed", 24, 36, 5.5, 7.5, 400, "Well-drained light loam, sandy", "Kharif / Summer", "Low", 90, 30, 55, 20, 45, 25, 50),
    ("Flaxseed (Linseed)", "Linum usitatissimum", "Nut & Oilseed", 12, 24, 5.8, 7.2, 480, "Clay loam, fertile silt loam", "Cool Season / Rabi", "Low-Moderate", 110, 40, 70, 25, 50, 30, 55),
    ("Safflower", "Carthamus tinctorius", "Nut & Oilseed", 16, 30, 6.0, 8.0, 350, "Deep moisture-retentive clay loam", "Dryland / Rabi", "Low", 125, 35, 60, 25, 45, 25, 50),
    ("Castor", "Ricinus communis", "Nut & Oilseed", 20, 35, 5.5, 7.5, 500, "Deep sandy loam, red loam", "Kharif / Semi-arid", "Low", 145, 35, 65, 25, 45, 30, 55),
    ("Oil Palm", "Elaeis guineensis", "Nut & Oilseed", 24, 34, 4.5, 6.5, 2000, "Deep coastal alluvial, peat", "Humid Tropical", "High", 365, 70, 120, 35, 65, 110, 175),
    ("Chia", "Salvia hispanica", "Nut & Oilseed", 16, 28, 6.0, 7.5, 450, "Well-drained sandy loam", "Subtropical / Mild", "Low", 105, 35, 60, 25, 45, 30, 55),

    # --- FIBER CROPS ---
    ("Cotton", "Gossypium hirsutum", "Fiber Crop", 21, 35, 6.0, 7.8, 650, "Black clay (vertisol), deep loam", "Kharif / Warm Season", "Moderate", 160, 90, 135, 38, 60, 25, 50),
    ("Jute", "Corchorus olitorius", "Fiber Crop", 24, 36, 6.0, 7.5, 1400, "Fertile alluvial river loam", "Humid Monsoon", "High", 120, 45, 80, 25, 45, 35, 65),
    ("Hemp", "Cannabis sativa", "Fiber Crop", 16, 28, 6.0, 7.5, 550, "Deep fertile well-drained loam", "Spring, Summer", "Moderate", 110, 55, 95, 30, 55, 45, 80),
    ("Flax (Fiber)", "Linum usitatissimum", "Fiber Crop", 12, 22, 5.8, 7.0, 550, "Silty loam, moist cool plains", "Cool Temperate", "Moderate", 100, 35, 60, 25, 50, 35, 65),
    ("Sisal", "Agave sisalana", "Fiber Crop", 22, 36, 6.0, 7.8, 600, "Dry calcareous well-drained soil", "Semi-Arid Tropical", "Low", 365, 25, 50, 20, 40, 35, 65),
    ("Kenaf", "Hibiscus cannabinus", "Fiber Crop", 22, 34, 5.5, 7.5, 650, "Sandy loam, clay loam", "Warm Season", "Moderate", 130, 50, 85, 25, 50, 35, 65),
    ("Ramie", "Boehmeria nivea", "Fiber Crop", 20, 32, 5.5, 6.8, 1200, "Rich moist loamy soil", "Subtropical Perennial", "High", 180, 55, 90, 30, 55, 50, 85),
    ("Abaca", "Musa textilis", "Fiber Crop", 24, 32, 5.5, 7.0, 1800, "Deep volcanic organic loam", "Humid Tropical", "High", 365, 65, 110, 35, 60, 80, 130),

    # --- PLANTATION, SUGAR & BEVERAGE CROPS ---
    ("Sugarcane", "Saccharum officinarum", "Plantation & Sugar", 22, 35, 6.0, 7.5, 1300, "Deep fertile alluvial, clay loam", "Tropical / Year-long", "High", 330, 100, 160, 45, 75, 80, 135),
    ("Coffee (Arabica)", "Coffea arabica", "Plantation & Sugar", 15, 25, 5.5, 6.5, 1500, "Deep volcanic humus-rich loam", "Highland Tropical", "Moderate-High", 365, 60, 105, 35, 65, 75, 125),
    ("Coffee (Robusta)", "Coffea canephora", "Plantation & Sugar", 22, 32, 5.0, 6.5, 1800, "Deep well-drained lateritic loam", "Lowland Tropical", "High", 365, 65, 110, 35, 65, 75, 130),
    ("Tea", "Camellia sinensis", "Plantation & Sugar", 14, 28, 4.5, 5.5, 1800, "Acidic deep well-drained loam", "Highland Humid", "High", 365, 75, 130, 30, 55, 65, 110),
    ("Cocoa (Cacao)", "Theobroma cacao", "Plantation & Sugar", 22, 32, 5.5, 7.0, 1800, "Deep organic clay loam", "Shaded Humid Tropical", "High", 365, 55, 95, 30, 55, 65, 115),
    ("Tobacco", "Nicotiana tabacum", "Plantation & Sugar", 18, 30, 5.5, 6.8, 600, "Well-drained light sandy loam", "Warm Frost-free", "Moderate", 115, 55, 95, 35, 60, 65, 115),
    ("Natural Rubber", "Hevea brasiliensis", "Plantation & Sugar", 24, 34, 4.5, 6.0, 2200, "Deep acidic well-drained loam", "Equatorial Tropical", "High", 365, 45, 80, 25, 50, 50, 90),
    ("Stevia", "Stevia rebaudiana", "Plantation & Sugar", 18, 30, 6.0, 7.2, 850, "Well-drained sandy loam", "Subtropical Perennial", "Moderate", 100, 45, 75, 30, 50, 45, 80),
    ("Chicory", "Cichorium intybus", "Plantation & Sugar", 12, 24, 6.0, 7.5, 550, "Deep fertile clay loam", "Cool Temperate", "Moderate", 140, 45, 75, 30, 55, 50, 85),
    ("Hops", "Humulus lupulus", "Plantation & Sugar", 12, 24, 6.0, 7.0, 650, "Deep rich well-drained loam", "Temperate Perennial", "Moderate-High", 150, 65, 110, 35, 60, 65, 110),
    ("Agave (Blue)", "Agave tequilana", "Plantation & Sugar", 18, 32, 6.0, 7.5, 500, "Volcanic rocky sandy loam", "Semi-Arid Highland", "Low", 365, 25, 50, 20, 40, 35, 65),

    # --- SPICES, HERBS & CONDIMENTS ---
    ("Black Pepper", "Piper nigrum", "Spice & Herb", 22, 34, 5.5, 6.8, 2000, "Rich humus well-drained loam", "Humid Tropical", "High", 240, 45, 80, 30, 55, 65, 115),
    ("Turmeric", "Curcuma longa", "Spice & Herb", 22, 34, 5.5, 7.0, 1400, "Friable loamy, alluvial", "Kharif / Monsoon", "Moderate-High", 240, 55, 95, 35, 60, 70, 120),
    ("Ginger", "Zingiber officinale", "Spice & Herb", 20, 32, 5.5, 6.5, 1500, "Rich well-drained sandy loam", "Warm Humid", "Moderate-High", 240, 55, 95, 35, 60, 70, 120),
    ("Cardamom", "Elettaria cardamomum", "Spice & Herb", 14, 26, 5.0, 6.5, 2200, "Forest humus acidic loam", "Shaded Highland", "High", 270, 40, 75, 30, 55, 60, 105),
    ("Cinnamon", "Cinnamomum verum", "Spice & Herb", 22, 32, 5.0, 6.5, 1800, "Sandy loam, laterite", "Humid Tropical", "High", 365, 35, 65, 25, 50, 45, 80),
    ("Clove", "Syzygium aromaticum", "Spice & Herb", 22, 32, 5.0, 6.5, 1800, "Deep volcanic well-drained loam", "Humid Coastal Tropical", "High", 365, 35, 65, 25, 50, 50, 85),
    ("Nutmeg", "Myristica fragrans", "Spice & Herb", 22, 32, 5.5, 6.8, 2000, "Deep rich clay loam", "Humid Tropical", "High", 365, 35, 65, 25, 50, 50, 85),
    ("Coriander", "Coriandrum sativum", "Spice & Herb", 14, 26, 6.0, 7.5, 450, "Well-drained loamy soil", "Rabi / Cool Season", "Low-Moderate", 95, 35, 65, 25, 45, 30, 55),
    ("Cumin", "Cuminum cyminum", "Spice & Herb", 15, 28, 6.5, 8.0, 300, "Sandy loam, dry well-drained", "Rabi / Dry Cool", "Low", 105, 30, 55, 20, 40, 25, 45),
    ("Fennel", "Foeniculum vulgare", "Spice & Herb", 14, 26, 6.0, 7.8, 450, "Deep fertile loamy soil", "Rabi / Cool Season", "Low-Moderate", 130, 40, 70, 25, 50, 35, 60),
    ("Fenugreek", "Trigonella foenum-graecum", "Spice & Herb", 14, 26, 6.0, 7.5, 400, "Well-drained loamy soil", "Rabi / Cool Season", "Low-Moderate", 85, 20, 45, 25, 50, 25, 45),
    ("Saffron", "Crocus sativus", "Spice & Herb", 8, 22, 6.5, 7.8, 350, "Well-drained sandy loam, alkaline", "Highland Autumn", "Low", 110, 25, 45, 25, 45, 35, 60),
    ("Vanilla", "Vanilla planifolia", "Spice & Herb", 22, 30, 5.5, 6.8, 1800, "Humus-rich shaded organic loam", "Humid Tropical", "High", 300, 30, 55, 25, 45, 45, 80),
    ("Basil", "Ocimum basilicum", "Spice & Herb", 18, 30, 6.0, 7.2, 550, "Rich well-drained loam", "Spring, Summer", "Moderate", 60, 40, 70, 25, 45, 35, 65),
    ("Mint", "Mentha spp.", "Spice & Herb", 16, 28, 6.0, 7.0, 700, "Moist humus-rich loam", "Spring, Summer", "Moderate-High", 90, 55, 90, 30, 55, 45, 80),
    ("Rosemary", "Salvia rosmarinus", "Spice & Herb", 15, 28, 6.0, 7.5, 380, "Light rocky sandy loam", "Mediterranean Perennial", "Low", 150, 25, 50, 20, 40, 30, 55),
    ("Thyme", "Thymus vulgaris", "Spice & Herb", 14, 26, 6.0, 7.5, 380, "Dry well-drained sandy loam", "Mediterranean Perennial", "Low", 120, 25, 50, 20, 40, 30, 55),
    ("Oregano", "Origanum vulgare", "Spice & Herb", 14, 28, 6.0, 8.0, 400, "Dry well-drained loam", "Mediterranean Perennial", "Low", 110, 25, 50, 20, 40, 30, 55),
    ("Lemongrass", "Cymbopogon citratus", "Spice & Herb", 22, 35, 5.5, 7.5, 900, "Well-drained sandy loam", "Tropical Perennial", "Low-Moderate", 150, 45, 80, 25, 50, 40, 70),
    ("Curry Leaf", "Murraya koenigii", "Spice & Herb", 20, 35, 6.0, 7.5, 800, "Well-drained red loam", "Tropical Perennial", "Low-Moderate", 180, 40, 70, 25, 45, 40, 70),

    # --- FORAGE, FODDER & SPECIALTY ---
    ("Alfalfa (Lucerne)", "Medicago sativa", "Forage & Specialty", 12, 26, 6.5, 7.8, 550, "Deep well-drained calcareous loam", "Perennial Temperate", "Moderate", 90, 20, 40, 40, 70, 65, 115),
    ("Clover", "Trifolium pratense", "Forage & Specialty", 10, 24, 6.0, 7.2, 650, "Moist fertile clay loam", "Cool Temperate", "Moderate", 90, 15, 35, 35, 60, 50, 90),
    ("Napier Grass", "Cenchrus purpureus", "Forage & Specialty", 20, 35, 5.5, 7.5, 1000, "Deep fertile alluvial loam", "Tropical Perennial", "Moderate-High", 75, 65, 110, 30, 55, 55, 95),
    ("Berseem", "Trifolium alexandrinum", "Forage & Specialty", 12, 24, 6.5, 7.8, 500, "Fertile loamy, clay loam", "Rabi Fodder", "Moderate", 80, 20, 40, 35, 60, 45, 80),
    ("Lavender", "Lavandula angustifolia", "Forage & Specialty", 14, 28, 6.5, 8.0, 380, "Dry gravelly sandy loam", "Mediterranean Perennial", "Low", 160, 20, 45, 20, 40, 30, 55),
    ("Aloe Vera", "Aloe barbadensis miller", "Forage & Specialty", 20, 38, 6.5, 8.0, 300, "Dry sandy well-drained soil", "Arid Perennial", "Low", 240, 20, 45, 20, 40, 30, 55),
    ("Ashwagandha", "Withania somnifera", "Forage & Specialty", 20, 35, 7.0, 8.2, 400, "Sandy loam, red calcareous", "Dryland / Late Kharif", "Low", 165, 25, 45, 20, 40, 25, 45),
    ("Moringa", "Moringa oleifera", "Forage & Specialty", 22, 38, 6.0, 7.8, 500, "Well-drained sandy loam", "Tropical Semi-Arid", "Low", 180, 30, 55, 20, 45, 35, 65),
    ("Bamboo", "Bambusoideae spp.", "Forage & Specialty", 18, 34, 5.5, 6.8, 1200, "Deep moist loamy soil", "Perennial Tropical-Temperate", "Moderate-High", 365, 55, 95, 30, 55, 55, 95),
    ("Jatropha", "Jatropha curcas", "Forage & Specialty", 22, 38, 6.0, 8.0, 500, "Marginal rocky well-drained soil", "Semi-Arid Perennial", "Low", 270, 25, 50, 20, 40, 30, 55),
    ("Neem", "Azadirachta indica", "Forage & Specialty", 22, 40, 6.0, 8.5, 450, "Deep sandy loam, dry soils", "Tropical Arid Perennial", "Low", 365, 20, 45, 15, 35, 25, 50),
]


def _default_description(name: str, sci: str, cat: str, soils: str, water: str, t_min: float, t_max: float) -> str:
    return (
        f"Cultivated {cat.lower()} crop ({sci}) widely grown at {t_min}–{t_max} °C in {soils.lower()}. "
        f"Water demand: {water.lower()}."
    )


def _default_nutrients(cat: str, name: str) -> str:
    if cat == "Legume":
        return f"{name} fixes atmospheric nitrogen via root nodules; inoculate seed when planting in new fields and prioritize balanced phosphorus, sulfur, and potassium."
    if cat == "Root & Tuber":
        return f"{name} requires generous potassium for storage organ bulking and balanced phosphorus for early root development. Avoid excess late nitrogen."
    if cat == "Fruit":
        return f"Maintain balanced NPK with calcium and boron monitoring during flowering and fruit set for {name} firmness and quality."
    if cat == "Spice & Herb":
        return f"Organic compost and balanced NPK support essential oil aroma and yield in {name}; avoid excessive synthetic nitrogen that dilutes flavor."
    if cat == "Nut & Oilseed":
        return f"Balanced sulfur, phosphorus, boron, and potassium support oil/kernel fill in {name}; confirm exact rates with a soil test."
    return f"Follow soil-test-guided balanced NPK nutrition and incorporate organic matter for strong root health and yield stability in {name}."


def _default_irrigation(water: str, cat: str) -> str:
    if water == "High":
        return "Maintain consistent soil moisture especially during rapid growth and reproductive stages; avoid prolonged stagnation on non-aquatic crops."
    if water == "Low":
        return "Drought-tolerant crop; irrigate lightly at establishment and critical flowering/grain-fill stages to conserve water."
    return "Use drip or morning root-zone irrigation to reduce evaporation and limit foliar humidity/fungal pressure."


def build_world_crops_seed() -> list[dict]:
    records = []
    for row in RAW_WORLD_CROPS:
        name, sci, cat, t_min, t_max, ph_min, ph_max, rain, soils, seasons, water, days, nl, nh, pl, ph, kl, kh = row
        records.append({
            "name": name,
            "scientific_name": sci,
            "category": cat,
            "description": _default_description(name, sci, cat, soils, water, t_min, t_max),
            "ideal_temp_min": t_min,
            "ideal_temp_max": t_max,
            "ideal_ph_min": ph_min,
            "ideal_ph_max": ph_max,
            "ideal_rainfall_mm": rain,
            "soil_types": soils,
            "seasons": seasons,
            "water_needs": water,
            "growth_duration_days": days,
            "nutrient_notes": _default_nutrients(cat, name),
            "irrigation_notes": _default_irrigation(water, cat),
            "image_url": "/images/supported-crops.jpg",
            "model_supported": True,
        })
    return records


def build_crop_envelopes() -> list[dict]:
    profiles = []
    for row in RAW_WORLD_CROPS:
        name, _sci, cat, t_min, t_max, ph_min, ph_max, rain, soils, seasons, water, _days, nl, nh, pl, ph, kl, kh = row
        # Rainfall input in Crop Recommendation is monthly mm proxy (scaled from annual)
        rain_month_low = max(15, round(rain / 12 * 0.65)) if rain > 0 else 0
        rain_month_high = max(40, round(rain / 6)) if rain > 0 else 40
        hum_low, hum_high = (70, 95) if water == "High" else ((35, 68) if water == "Low" else (50, 82))
        profiles.append({
            "name": name,
            "category": cat,
            "N": (nl, nh),
            "P": (pl, ph),
            "K": (kl, kh),
            "temp": (t_min, t_max),
            "hum": (hum_low, hum_high),
            "ph": (ph_min, ph_max),
            "rain": (rain_month_low, rain_month_high),
            "water": water,
            "seasons": [s.strip() for s in seasons.split(",")],
            "soils": [s.strip() for s in soils.split(",")],
            "notes": _default_nutrients(cat, name),
        })
    return profiles


def build_crop_npk_targets() -> dict[str, dict]:
    targets = {}
    for row in RAW_WORLD_CROPS:
        name, _sci, _cat, _tmin, _tmax, ph_min, ph_max, _rain, _soils, _seasons, _water, _days, nl, nh, pl, ph, kl, kh = row
        targets[name.lower()] = {"N": (nl, nh), "P": (pl, ph), "K": (kl, kh), "ph": (ph_min, ph_max)}
    return targets


def build_crop_water_intervals() -> dict[str, float]:
    base = {"High": 2.0, "Moderate-High": 2.8, "Moderate": 4.5, "Low-Moderate": 6.0, "Low": 8.0}
    return {row[0].lower(): base.get(row[10], 4.5) for row in RAW_WORLD_CROPS}


WORLD_CROPS_COUNT = len(RAW_WORLD_CROPS)
