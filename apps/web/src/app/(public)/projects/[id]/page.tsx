import {notFound} from "next/navigation";
import {createSeed} from "@/services/mocks/seed";
const items=createSeed(1794700800000).projects;
import ProjectPage from "@/features/marketing/project";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if(!items.some(item=>item.id===id))notFound();
  return <ProjectPage id={id} />;
}

export async function generateMetadata({params}:{params:Promise<{id:string}>}){const id=(await params).id;const item=items.find(x=>x.id===id);return {title:item?"Dự án · "+item.name:"Không tìm thấy dự án"}}
