import type { Metadata } from "next";
import ProjectsDirectory from "@/features/marketing/projects-directory";

export const metadata: Metadata = {
  title: "Danh mục dự án",
  description:
    "So sánh ba dự án The Stillwater, Cedar House và Horizon Bay theo vị trí, nhu cầu ở, loại căn và trạng thái mở bán mô phỏng.",
};

export default function ProjectsPage() {
  return <ProjectsDirectory />;
}
