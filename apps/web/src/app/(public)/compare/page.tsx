import { Suspense } from "react";
import { Compare } from "@/features/marketing/public-pages";
import { Loading } from "@/components/ui";
export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Compare />
    </Suspense>
  );
}

export const metadata={title:"So sánh căn hộ"};
