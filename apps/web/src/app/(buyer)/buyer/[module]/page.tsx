import WorkspacePage from "@/features/workspace-page";
import { notFound } from "next/navigation";
import { moduleNames } from "@/domain/permissions";
export default async function Page({
  params,searchParams,
}: {
  searchParams:Promise<{record?:string}>;
  params: Promise<{ module: string }>;
}) {
  const { module } = await params;
  if (!moduleNames[module]) notFound();
  return <WorkspacePage scope="buyer" record={(await searchParams).record} module={module} />;
}

export async function generateMetadata({params}:{params:Promise<{module:string}>}){return {title:(moduleNames[(await params).module]||"Không tìm thấy")+" · Cổng khách hàng"}}
