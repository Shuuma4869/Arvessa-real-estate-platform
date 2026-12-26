import Landing from "@/features/marketing/landing";
export default function Page() {
  return (
    <>
      <link
        rel="preload"
        as="image"
        href="/images/signature/stillwater-aerial-masterplan-mobile.webp"
        media="(max-width: 700px)"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        href="/images/signature/stillwater-aerial-masterplan.webp"
        media="(min-width: 701px)"
        fetchPriority="high"
      />
      <Landing />
    </>
  );
}
