import { Suspense } from "react";
import SalaView from "@/components/SalaView";

async function Inner({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <SalaView code={code} />;
}

export default function Page({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={null}>
      <Inner params={params} />
    </Suspense>
  );
}
