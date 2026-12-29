from sqlalchemy.orm import Session
from app.config import get_settings
from app.models import Crop, Disease, SystemSetting, User
from app.security import hash_password
from app.world_crops_catalog import build_world_crops_seed

CROPS_SEED = build_world_crops_seed()

DISEASES_SEED = [
    {
        "crop": "Tomato",
        "name": "Early Blight",
        "model_class_key": "Tomato___Early_blight",
        "pathogen_type": "Fungal",
        "severity_level": "Moderate",
        "summary": "A common fungal foliar disease caused by Alternaria solani producing concentric target-like dark brown lesions on older leaves.",
        "symptoms": [
            "Dark brown circular spots with concentric 'bullseye' rings on lower, older leaves",
            "Yellowing halo surrounding expanding leaf lesions",
            "Premature defoliation leading to sunscald on exposed fruit",
            "Dark sunken lesions near the stem end of green or ripe fruit",
        ],
        "causes": [
            "Alternaria solani fungus surviving in crop debris or infected soil",
            "Warm temperatures (24–29 °C) paired with frequent dew or overhead watering",
            "Nutrient-stressed plants or tight planting density reducing airflow",
        ],
        "prevention": [
            "Rotate tomatoes away from potatoes, eggplants, and peppers for 2–3 seasons",
            "Mulch soil surface to block fungal spores from splashing onto lower leaves",
            "Use drip irrigation and maintain generous plant spacing for airflow",
            "Choose resistant or tolerant tomato cultivars when available",
        ],
        "management": [
            "Prune and dispose of heavily infected lower leaves away from the field",
            "Avoid working in wet foliage to reduce mechanical spore spread",
            "Consult a local agricultural extension officer before selecting registered fungicides",
        ],
        "water_guidance": "Water strictly at soil level in the morning so foliage dries rapidly.",
        "soil_guidance": "Remove end-of-season debris and maintain well-drained, compost-enriched loam.",
        "fertilizer_guidance": "Avoid excess nitrogen; balanced potassium supports stronger leaf tissue.",
        "sunlight_guidance": "Full sun (6–8 hours/day) accelerates dew evaporation and lowers spore germination.",
        "pest_notes": "Control defoliating insects whose feeding wounds can invite secondary infection.",
    },
    {
        "crop": "Tomato",
        "name": "Late Blight",
        "model_class_key": "Tomato___Late_blight",
        "pathogen_type": "Oomycete",
        "severity_level": "Critical",
        "summary": "Fast-spreading oomycete disease (Phytophthora infestans) favored by cool, wet weather. Can devastate foliage and fruit rapidly if unmanaged.",
        "symptoms": [
            "Large, irregular water-soaked pale green to dark brown blotches on leaves",
            "Fine white downy growth on leaf undersides during humid mornings",
            "Dark greasy lesions along stems and petioles",
            "Firm brown leathery patches on developing tomato fruits",
        ],
        "causes": [
            "Airborne spores of Phytophthora infestans traveling on wind from nearby infected fields",
            "Cool temperatures (12–22 °C) with prolonged leaf wetness or fog",
            "Volunteer potato or tomato plants harboring overwintering inoculum",
        ],
        "prevention": [
            "Destroy volunteer potato tubers and infected plant residues promptly",
            "Monitor regional weather advisories for late-blight risk alerts",
            "Ensure wide row spacing and good canopy ventilation",
            "Plant certified disease-free transplants and blight-resistant varieties",
        ],
        "management": [
            "Isolate and bag severely affected plants immediately; do not compost them",
            "Seek immediate verification from local extension services due to rapid spread potential",
            "Avoid overhead irrigation during cool cloudy periods",
        ],
        "water_guidance": "Switch exclusively to drip irrigation; eliminate evening overhead watering.",
        "soil_guidance": "Improve field drainage to avoid prolonged humid microclimates beneath the canopy.",
        "fertilizer_guidance": "Maintain balanced nutrition; stressed plants succumb faster.",
        "sunlight_guidance": "Maximize air circulation and direct sunlight penetration into lower foliage.",
        "pest_notes": "Monitor adjacent potato blocks simultaneously as they share the same pathogen.",
    },
    {
        "crop": "Tomato",
        "name": "Bacterial Spot",
        "model_class_key": "Tomato___Bacterial_spot",
        "pathogen_type": "Bacterial",
        "severity_level": "High",
        "summary": "Bacterial infection (Xanthomonas spp.) causing small dark water-soaked specks on leaves, stems, and raised scabby spots on fruit.",
        "symptoms": [
            "Small dark-brown to black specks with yellow margins on young leaves",
            "Shot-hole appearance as necrotic tissue drops out",
            "Raised corky or scabby spots on green tomato fruit",
        ],
        "causes": [
            "Contaminated seeds or transplants",
            "Wind-driven rain and splashing irrigation water",
            "Warm humid conditions (25–30 °C)",
        ],
        "prevention": [
            "Source certified pathogen-free seed and healthy nursery seedlings",
            "Sanitize pruning shears and stakes between rows",
            "Avoid handling wet tomato plants",
        ],
        "management": [
            "Remove severely infected plants early in the season to limit spread",
            "Rotate out of solanaceous crops for at least 2–3 years",
            "Consult local extension specialists for approved copper/biological options",
        ],
        "water_guidance": "Use subsurface or drip irrigation to avoid rain-like splash.",
        "soil_guidance": "Turn under or remove crop residues after harvest.",
        "fertilizer_guidance": "Avoid lush soft growth caused by excessive nitrogen.",
        "sunlight_guidance": "Keep canopy open for quick leaf drying.",
        "pest_notes": "Insect control helps reduce wounding that opens bacterial entry points.",
    },
    {
        "crop": "Tomato",
        "name": "Yellow Leaf Curl Virus",
        "model_class_key": "Tomato___Tomato_Yellow_Leaf_Curl_Virus",
        "pathogen_type": "Viral",
        "severity_level": "High",
        "summary": "Viral disease transmitted by whiteflies (Bemisia tabaci), causing severe upward leaf curling, yellowing margins, and stunted growth.",
        "symptoms": [
            "Upward cupping and curling of young leaves",
            "Yellowing along leaf margins and between veins",
            "Stunted bushy growth and reduced flower/fruit set",
        ],
        "causes": [
            "Whitefly vector transmission from infected weeds or nearby host crops",
            "High warm-season temperatures favoring rapid whitefly breeding",
        ],
        "prevention": [
            "Use insect-proof netting in nurseries and early crop stages",
            "Select TYLCV-resistant hybrid varieties",
            "Install yellow sticky traps to monitor whitefly populations early",
            "Control weed hosts along field borders",
        ],
        "management": [
            "Rogue out clearly infected young plants promptly to protect healthy neighbors",
            "Manage whitefly vectors through integrated pest management (IPM)",
            "Avoid planting new tomatoes directly downwind of older infected blocks",
        ],
        "water_guidance": "Maintain even moisture to help tolerant varieties stay productive.",
        "soil_guidance": "Use reflective mulch to help repel arriving whiteflies.",
        "fertilizer_guidance": "Support root vigor with balanced phosphorus and organic matter.",
        "sunlight_guidance": "Full sun with physical insect exclusion where feasible.",
        "pest_notes": "Primary vector is the silverleaf whitefly (Bemisia tabaci).",
    },
    {
        "crop": "Potato",
        "name": "Late Blight",
        "model_class_key": "Potato___Late_blight",
        "pathogen_type": "Oomycete",
        "severity_level": "Critical",
        "summary": "Serious potato foliage and tuber disease capable of rapid defoliation under cool, wet conditions.",
        "symptoms": [
            "Irregular dark water-soaked lesions along leaf tips and margins",
            "White cottony sporulation on leaf undersides in high humidity",
            "Reddish-brown dry rot extending into stored tubers",
        ],
        "causes": [
            "Infected seed tubers or airborne Phytophthora infestans spores",
            "Cool nights with heavy dew and overcast damp days",
        ],
        "prevention": [
            "Plant only certified disease-free seed tubers",
            "Hill soil well over tubers to protect them from washing spores",
            "Eliminate cull piles and volunteer potato shoots",
        ],
        "management": [
            "Contact local extension authorities for urgent confirmation and forecast-based protection",
            "Allow vines to dry thoroughly before harvest to protect tubers",
        ],
        "water_guidance": "Irrigate early in the day; avoid saturated furrows.",
        "soil_guidance": "Maintain well-hilled, well-draining loamy ridges.",
        "fertilizer_guidance": "Balanced potassium strengthens skin and tuber resilience.",
        "sunlight_guidance": "Good airflow between hills lowers canopy humidity.",
        "pest_notes": "Monitor nearby tomato plots for shared outbreaks.",
    },
    {
        "crop": "Potato",
        "name": "Early Blight",
        "model_class_key": "Potato___Early_blight",
        "pathogen_type": "Fungal",
        "severity_level": "Moderate",
        "summary": "Alternaria solani infection causing concentric ring lesions primarily on older potato foliage.",
        "symptoms": [
            "Dry brown angular spots with target-like concentric rings",
            "Gradual yellowing and drying of lower canopy leaves",
        ],
        "causes": [
            "Overwintering fungal debris in soil",
            "Alternating wet and dry periods stressing older plants",
        ],
        "prevention": [
            "Practice a 3-year non-solanaceous crop rotation",
            "Maintain steady soil moisture and avoid nitrogen deficiency",
        ],
        "management": [
            "Scout lower leaves weekly starting mid-season",
            "Clean harvest equipment before moving to clean fields",
        ],
        "water_guidance": "Prevent drought stress spikes during tuber bulking.",
        "soil_guidance": "Incorporate organic matter to improve moisture buffering.",
        "fertilizer_guidance": "Ensure sufficient nitrogen and potassium through tuber fill.",
        "sunlight_guidance": "Full sun exposure with good ridge spacing.",
        "pest_notes": "Control flea beetles and aphids to reduce plant stress.",
    },
    {
        "crop": "Rice",
        "name": "Leaf Blast",
        "model_class_key": "Rice___Leaf_blast",
        "pathogen_type": "Fungal",
        "severity_level": "High",
        "summary": "Fungal disease (Magnaporthe oryzae) producing diamond- or spindle-shaped lesions with gray centers on rice leaves.",
        "symptoms": [
            "Spindle-shaped or diamond-shaped lesions with gray/white centers and brown borders",
            "Lesions may merge and cause complete leaf drying ('hopperburn-like' patches)",
            "Neck rot affecting panicle emergence in severe cases",
        ],
        "causes": [
            "Excessive nitrogen fertilization producing succulent leaves",
            "High relative humidity, cool nights, and prolonged dew",
            "Susceptible rice cultivars",
        ],
        "prevention": [
            "Plant blast-resistant rice varieties suited to your region",
            "Split nitrogen applications instead of applying all at once",
            "Avoid overly dense seeding or transplanting",
        ],
        "management": [
            "Adjust water level carefully to reduce drought stress in upland fields",
            "Destroy severely infected stubble after harvest",
            "Verify management options with local rice agronomy extension staff",
        ],
        "water_guidance": "Avoid dry soil stress which increases blast susceptibility in aerobic rice.",
        "soil_guidance": "Maintain balanced silicon and potassium levels where deficient.",
        "fertilizer_guidance": "Avoid heavy single doses of urea; apply N in balanced splits.",
        "sunlight_guidance": "Balanced spacing allows better light into the lower canopy.",
        "pest_notes": "Scout fields during cloud-heavy humid spells.",
    },
    {
        "crop": "Rice",
        "name": "Bacterial Blight",
        "model_class_key": "Rice___Bacterial_blight",
        "pathogen_type": "Bacterial",
        "severity_level": "High",
        "summary": "Vascular bacterial disease (Xanthomonas oryzae pv. oryzae) causing wavy yellow-to-straw drying from leaf tips downward.",
        "symptoms": [
            "Water-soaked streaks near leaf tips turning yellow and then grayish-white",
            "Wavy margins separating diseased and healthy leaf blades",
            "Milky bacterial ooze droplets on cut leaf veins in morning humidity",
        ],
        "causes": [
            "Heavy monsoon winds causing leaf rubbing wounds",
            "Floodwater spreading bacteria across paddy plots",
            "Excessive nitrogen fertilizer",
        ],
        "prevention": [
            "Grow resistant rice varieties",
            "Ensure proper field drainage and avoid stagnant deep flooding",
            "Use balanced NPK rather than high-nitrogen programs",
        ],
        "management": [
            "Temporarily drain affected fields if safe for the crop stage",
            "Keep bunds clean of alternate grassy weed hosts",
        ],
        "water_guidance": "Avoid deep continuous flooding and prevent plot-to-plot runoff.",
        "soil_guidance": "Allow thorough sun-drying of soil between cropping seasons.",
        "fertilizer_guidance": "Reduce nitrogen top-dressing when symptoms first appear.",
        "sunlight_guidance": "Adequate spacing helps foliage recover faster after storms.",
        "pest_notes": "Storm-damaged leaves show rapid secondary expansion.",
    },
    {
        "crop": "Maize",
        "name": "Northern Leaf Blight",
        "model_class_key": "Maize___Northern_Leaf_Blight",
        "pathogen_type": "Fungal",
        "severity_level": "Moderate",
        "summary": "Fungal disease (Exserohilum turcicum) causing long cigar-shaped gray-green lesions on maize leaves.",
        "symptoms": [
            "Long, elliptical 'cigar-shaped' gray-green or tan lesions (2.5–15 cm)",
            "Lesions start on lower leaves and progress upward toward ear leaves",
            "Dark velvety spores visible inside mature lesions during damp periods",
        ],
        "causes": [
            "Moderate temperatures (18–27 °C) with prolonged dew",
            "Residue from continuous maize cropping",
        ],
        "prevention": [
            "Plant hybrids with strong Northern Leaf Blight resistance ratings",
            "Rotate maize with soybeans, pulses, or non-host crops",
            "Manage crop residue to speed decomposition",
        ],
        "management": [
            "Focus scouting around tasseling and silking stages",
            "Consult local extension experts if lesions reach the ear leaf early",
        ],
        "water_guidance": "Avoid prolonged evening overhead irrigation.",
        "soil_guidance": "Good drainage and residue rotation reduce overwintering spores.",
        "fertilizer_guidance": "Balanced potassium strengthens stalk and leaf integrity.",
        "sunlight_guidance": "Optimal population density reduces leaf wetness duration.",
        "pest_notes": "Stalk rot often follows severe leaf loss before grain fill.",
    },
    {
        "crop": "Maize",
        "name": "Common Rust",
        "model_class_key": "Maize___Common_rust",
        "pathogen_type": "Fungal",
        "severity_level": "Low",
        "summary": "Fungal disease (Puccinia sorghi) characterized by cinnamon-brown dusty pustules on both upper and lower leaf surfaces.",
        "symptoms": [
            "Small elongated cinnamon-brown raised pustules on both sides of leaves",
            "Reddish powdery spores rub off onto fingers when touched",
            "Yellowing around dense pustule clusters in susceptible sweet corn",
        ],
        "causes": [
            "Wind-blown spores arriving during cool humid weather (16–23 °C)",
        ],
        "prevention": [
            "Use resistant maize hybrids",
            "Plant on recommended schedules to avoid peak late-season spore loads",
        ],
        "management": [
            "Most tolerant field corn hybrids need no chemical action for mild infections",
            "Monitor young late-planted sweet corn closely",
        ],
        "water_guidance": "Normal root-zone moisture management is sufficient.",
        "soil_guidance": "Healthy soil reduces compounded stress.",
        "fertilizer_guidance": "Maintain balanced crop nutrition.",
        "sunlight_guidance": "Full sun and good airflow help limit humidity.",
        "pest_notes": "Not usually associated with insect vectors.",
    },
    {
        "crop": "Cotton",
        "name": "Cotton Leaf Curl Virus",
        "model_class_key": "Cotton___Curl_virus",
        "pathogen_type": "Viral",
        "severity_level": "High",
        "summary": "Begomovirus spread by whiteflies causing upward/downward leaf curling, thickened veins, and leaf-like enations underneath.",
        "symptoms": [
            "Upward or downward curling of young cotton leaves",
            "Darkened, thickened leaf veins visible when held against sunlight",
            "Small cup-shaped outgrowths (enations) on undersides of veins",
            "Reduced boll formation and stunted canopy height",
        ],
        "causes": [
            "Whitefly feeding transmitting begomovirus from alternate hosts",
            "Hot dry weather encouraging whitefly population surges",
        ],
        "prevention": [
            "Plant locally recommended tolerant cotton hybrids",
            "Complete sowing within regional recommended planting windows",
            "Remove malvaceous weeds near field edges",
        ],
        "management": [
            "Monitor whitefly counts per leaf regularly using IPM thresholds",
            "Encourage beneficial predators like ladybird beetles and lacewings",
        ],
        "water_guidance": "Avoid water stress which compounds stunting.",
        "soil_guidance": "Maintain balanced fertility without excess soft nitrogen growth.",
        "fertilizer_guidance": "Adequate potassium improves stress tolerance.",
        "sunlight_guidance": "Open field edges with weed-free borders.",
        "pest_notes": "Strictly linked to whitefly (Bemisia tabaci) transmission.",
    },
    {
        "crop": "Apple",
        "name": "Apple Scab",
        "model_class_key": "Apple___Apple_scab",
        "pathogen_type": "Fungal",
        "severity_level": "Moderate",
        "summary": "Common orchard fungal disease (Venturia inaequalis) producing olive-green to dark velvety lesions on leaves and corky scabs on fruit.",
        "symptoms": [
            "Olive-green to dark brown velvety spots on young leaves",
            "Curled or prematurely yellowing leaves",
            "Dark corky cracked lesions on developing apples",
        ],
        "causes": [
            "Overwintered spores released from fallen apple leaves during spring rains",
        ],
        "prevention": [
            "Plant scab-resistant apple cultivars",
            "Rake, shred, or decompose fallen leaves in autumn",
            "Prune orchard canopies for open airflow and sunlight",
        ],
        "management": [
            "Follow local orchard degree-day scab warning bulletins",
            "Consult certified orchard advisors for compliant seasonal programs",
        ],
        "water_guidance": "Prefer under-canopy drip irrigation over overhead sprinklers.",
        "soil_guidance": "Orchard floor sanitation significantly reduces primary inoculum.",
        "fertilizer_guidance": "Avoid excessive late-season nitrogen flushes.",
        "sunlight_guidance": "Open-center pruning promotes rapid leaf drying.",
        "pest_notes": "Fruit cracks can permit secondary insect or rot entry.",
    },
    {
        "crop": "Grape",
        "name": "Black Rot",
        "model_class_key": "Grape___Black_rot",
        "pathogen_type": "Fungal",
        "severity_level": "High",
        "summary": "Fungal disease (Guignardia bidwellii) causing tan circular leaf spots with dark margins and shriveled black 'mummy' berries.",
        "symptoms": [
            "Small reddish-brown circular spots on leaves with tiny black fruiting dots",
            "Tan lesions on young shoots and tendrils",
            "Berries rapidly turn brown, shrivel, and harden into black mummies",
        ],
        "causes": [
            "Mummified berries remaining on vines or vineyard floor",
            "Warm humid spring weather with frequent rain",
        ],
        "prevention": [
            "Remove all mummified berries during winter pruning",
            "Maintain open trellis canopy for rapid wind drying",
            "Control tall weeds underneath vine rows",
        ],
        "management": [
            "Inspect clusters closely from bloom through fruit set",
            "Remove infected clusters early before spores spread",
        ],
        "water_guidance": "Use drip irrigation directly along the vine root zone.",
        "soil_guidance": "Mulch or cultivate fallen debris beneath vines.",
        "fertilizer_guidance": "Avoid excess vigor that creates shaded humid clusters.",
        "sunlight_guidance": "Leaf pulling around the fruit zone boosts light and airflow.",
        "pest_notes": "Prevent bird or berry-moth damage that encourages secondary rots.",
    },
    {
        "crop": "Pepper",
        "name": "Bacterial Spot",
        "model_class_key": "Pepper___Bacterial_spot",
        "pathogen_type": "Bacterial",
        "severity_level": "High",
        "summary": "Xanthomonas bacterial disease producing dark water-soaked leaf lesions, yellowing, defoliation, and blistered fruit spots.",
        "symptoms": [
            "Small dark water-soaked spots turning brown with irregular margins",
            "Extensive leaf yellowing and premature drop exposing peppers to sunscald",
            "Raised warty brown lesions on fruit surfaces",
        ],
        "causes": [
            "Infected transplants or seed lots",
            "Overhead splash and humid warm weather",
        ],
        "prevention": [
            "Plant bacterial-spot-resistant pepper varieties",
            "Use drip irrigation and plastic or organic mulch",
            "Rotate peppers away from tomatoes and eggplants",
        ],
        "management": [
            "Avoid pruning or harvesting while plants are wet",
            "Remove severely infected plants promptly",
        ],
        "water_guidance": "Strictly keep foliage dry using root-zone drip irrigation.",
        "soil_guidance": "Disinfect tools and remove field debris after harvest.",
        "fertilizer_guidance": "Maintain balanced NPK with adequate calcium.",
        "sunlight_guidance": "Full sun with adequate row airflow.",
        "pest_notes": "Limit insect injury on young leaves and pods.",
    },
]

SETTINGS_SEED = [
    ("platform_name", "AgriWise AI", "Displayed platform name"),
    ("confidence_threshold", "0.65", "Minimum vision confidence before flagging prediction as uncertain"),
    ("demo_mode_notice", "true", "Display clear notices when external AI/model credentials are unconfigured"),
    ("max_upload_mb", "10", "Maximum allowed plant image upload size in MB"),
]


def seed_database(db: Session) -> None:
    settings = get_settings()

    # Load existing records in bulk (3 queries total instead of 215+ sequential round-trips over remote MySQL)
    crop_map = {c.name: c for c in db.query(Crop).all()}
    new_crops = []
    for item in CROPS_SEED:
        existing = crop_map.get(item["name"])
        if not existing:
            crop = Crop(**item)
            db.add(crop)
            crop_map[crop.name] = crop
            new_crops.append(crop)
        else:
            if not existing.model_supported:
                existing.model_supported = True
            if existing.category == "Tuber":
                existing.category = item["category"]
    if new_crops:
        db.flush()

    existing_disease_keys = {k for (k,) in db.query(Disease.model_class_key).all()}
    for item in DISEASES_SEED:
        crop = crop_map.get(item["crop"])
        if not crop or item["model_class_key"] in existing_disease_keys:
            continue
        data = {k: v for k, v in item.items() if k != "crop"}
        data["crop_id"] = crop.id
        db.add(Disease(**data))

    existing_setting_keys = {k for (k,) in db.query(SystemSetting.setting_key).all()}
    for key, val, desc in SETTINGS_SEED:
        if key not in existing_setting_keys:
            db.add(SystemSetting(setting_key=key, setting_value=val, description=desc))

    admin = db.query(User).filter(User.email == settings.seed_admin_email.lower()).first()
    if not admin:
        db.add(
            User(
                full_name="AgriWise Administrator",
                email=settings.seed_admin_email.lower(),
                password_hash=hash_password(settings.seed_admin_password),
                role="admin",
                farm_name="AgriWise Agronomy Ops",
                location="Central Hub",
                is_active=True,
            )
        )

    db.commit()
