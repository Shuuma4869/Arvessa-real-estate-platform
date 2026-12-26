import {notFound} from "next/navigation";
import {articles as items} from "@/domain/articles";
import { Journal } from "@/features/marketing/public-pages";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if(!items.some(item=>item.id===id))notFound();
  return <Journal id={id} />;
}

export async function generateMetadata({params}:{params:Promise<{id:string}>}){const id=(await params).id;const item=items.find(x=>x.id===id);return {title:item?item.title:"Không tìm thấy bài viết"}}
