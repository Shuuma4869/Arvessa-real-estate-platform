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

export async function generateMetadata({params}:{params:Promise<{id:string}>}){return {title:"Giữ căn · "+(await params).id}}
