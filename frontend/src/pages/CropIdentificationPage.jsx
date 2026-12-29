import { CropDoctorPage } from './CropDoctorPage';

export function CropIdentificationPage() {
  return (
    <CropDoctorPage
      analysisType="crop_identification"
      badgeLabel="Crop Identification"
      title="Identify Supported Crops from Photos"
      subtitle="Upload a clear leaf or canopy photograph to match against our 8-crop vision schema (Tomato, Potato, Rice, Maize, Cotton, Apple, Grape, Pepper)."
    />
  );
}
