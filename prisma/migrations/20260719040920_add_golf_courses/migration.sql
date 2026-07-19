-- CreateTable
CREATE TABLE "golf_courses" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "golf_courses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "golf_courses_name_idx" ON "golf_courses"("name");
