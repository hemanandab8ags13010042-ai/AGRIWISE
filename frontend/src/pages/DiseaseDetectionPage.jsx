import { CropDoctorPage } from './CropDoctorPage';

export function DiseaseDetectionPage() {
  return (
    <CropDoctorPage
      analysisType="disease_detection"
      badgeLabel="Disease Detection"
      title="Screen Foliage for Potential Plant Diseases"
      subtitle="Examine leaf spots, blights, rusts, and viral curl symptoms responsibly. Uncertain predictions are clearly flagged for expert verification."
    />
  );
}
