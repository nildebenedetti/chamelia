import { Suspense } from "react";
import BrandExperience from "@/components/BrandExperience.jsx";

export default function HomePage({ searchParams }) {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <BrandExperience searchParams={searchParams} />
    </Suspense>
  );
}