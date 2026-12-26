import {notFound} from "next/navigation";
import {createSeed} from "@/services/mocks/seed";
const items=createSeed(1794700800000).properties;
import ReservationWizard from "@/features/reservation/reservation";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if(!items.some(item=>item.id===id))notFound();
  return <ReservationWizard propertyId={id} />;
}

export async function generateMetadata({params}:{params:Promise<{id:string}>}){const id=(await params).id;const item=items.find(x=>x.id===id);return {title:item?"Giữ căn · "+item.id:"Không tìm thấy căn hộ"}}
