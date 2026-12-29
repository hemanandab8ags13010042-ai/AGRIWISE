export const SUPPORTED_CROPS_META = [
  { name: 'Tomato', category: 'Vegetable', diseases: 'Early Blight, Late Blight, Bacterial Spot, TYLCV' },
  { name: 'Potato', category: 'Tuber', diseases: 'Early Blight, Late Blight, Healthy' },
  { name: 'Rice', category: 'Cereal', diseases: 'Leaf Blast, Bacterial Blight, Brown Spot' },
  { name: 'Maize', category: 'Cereal', diseases: 'Northern Leaf Blight, Common Rust, Gray Leaf Spot' },
  { name: 'Cotton', category: 'Fiber Crop', diseases: 'Leaf Curl Virus, Bacterial Blight' },
  { name: 'Apple', category: 'Fruit', diseases: 'Apple Scab, Black Rot, Cedar Apple Rust' },
  { name: 'Grape', category: 'Fruit', diseases: 'Black Rot, Esca, Leaf Blight' },
  { name: 'Pepper', category: 'Vegetable', diseases: 'Bacterial Spot, Healthy Foliage' },
];

export const FEATURE_LINKS = [
  { label: 'AI Crop Doctor', path: '/crop-doctor', desc: 'Comprehensive image-based leaf health report' },
  { label: 'Crop Identification', path: '/crop-identification', desc: 'Identify supported crop species from a photo' },
  { label: 'Disease Detection', path: '/disease-detection', desc: 'Screen foliage for potential disease classes' },
  { label: 'Crop Recommendation', path: '/crop-recommendation', desc: 'Soil, pH, NPK, and climate crop matching' },
  { label: 'Fertilizer Guidance', path: '/fertilizer-recommendation', desc: 'Safe nutrient deficiency & soil care insights' },
  { label: 'Irrigation Planner', path: '/irrigation-planner', desc: 'Weather-aware 7-day watering schedule' },
  { label: 'Knowledge Base', path: '/knowledge-base', desc: 'Searchable crop & disease agronomy database' },
];

export const DEMO_TESTIMONIALS = [
  {
    name: 'Ananya Deshmukh',
    role: 'Greenhouse Grower · Demonstration Profile',
    quote:
      'Having visual symptom checks, irrigation planning, and soil-pH context in one workspace helps our team scout tomato beds much faster each morning.',
  },
  {
    name: 'David Okafor',
    role: 'Mixed-Crop Farmer · Demonstration Profile',
    quote:
      'I appreciate that AgriWise flags uncertain predictions and asks for a clearer daylight photo instead of pretending every blurry image is a confirmed diagnosis.',
  },
  {
    name: 'Meera Nair',
    role: 'Extension Agronomist · Demonstration Profile',
    quote:
      'The fertilizer guidance respects soil tests and never invents unsafe chemical dosage numbers — exactly how responsible digital agronomy tools should behave.',
  },
];

export const HOME_FAQS = [
  {
    q: 'Does AgriWise AI confirm plant diseases with 100% certainty?',
    a: 'No. Computer vision predictions are probabilistic decision-support tools, not confirmed agricultural diagnoses. Low-confidence outputs are automatically flagged as uncertain and should be verified with a local agronomist or extension office.',
  },
  {
    q: 'Which crops are supported by the vision model schema?',
    a: 'The initial model pipeline and class schema cover Tomato, Potato, Rice, Maize, Cotton, Apple, Grape, and Pepper (32 classes). Unsupported crops are not claimed as recognized.',
  },
  {
    q: 'What happens when the PyTorch model weights or Gemini API key are not yet configured?',
    a: 'AgriWise AI never fakes AI output. The backend transparently reports configuration status, runs real image preprocessing & quality diagnostics, and serves verified local Knowledge Base excerpts until you plug in your trained `.pt` checkpoint and `GEMINI_API_KEY`.',
  },
  {
    q: 'How is my farm data kept private?',
    a: 'All authenticated history, saved reports, and chats are scoped strictly to your user account via JWT authentication and server-side ownership checks.',
  },
  {
    q: 'Which database does AgriWise AI use?',
    a: 'AgriWise AI ships with a full MySQL 8.0 schema (`backend/database/schema.sql`) and supports a local SQLite preview fallback during initial development.',
  },
];
