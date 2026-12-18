import FlagshipReview from "@/features/spatial/flagship-review";

export const metadata = {
  title: "Phòng trưng bày The Stillwater",
  description: "Xem hai tháp The Stillwater, chọn căn và khám phá từng phòng trong căn hộ A0302.",
};

export default function ShowroomPage() {
  return <FlagshipReview customer />;
}
