import { Suspense } from "react";
import { Finance } from "@/features/marketing/public-pages";
import { Loading } from "@/components/ui";
export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Finance />
    </Suspense>
  );
}

export const metadata={title:"Dự tính tài chính"};
