import { Suspense } from "react";
import { Lesson, LessonSkeleton } from "@/components/review/lesson";

export default function ReviewPage() {
  return (
    // The lesson reads ?note= from the URL, only known at runtime.
    <Suspense fallback={<LessonSkeleton />}>
      <Lesson />
    </Suspense>
  );
}
