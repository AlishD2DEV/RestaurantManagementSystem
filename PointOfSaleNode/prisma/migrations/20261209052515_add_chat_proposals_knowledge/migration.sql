-- CreateTable
CREATE TABLE "ChatProposal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChatProposal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatKnowledge" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "contentHash" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "searchVector" tsvector,

    CONSTRAINT "ChatKnowledge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ChatProposal_userId_status_idx" ON "ChatProposal"("userId", "status");

-- CreateIndex
CREATE INDEX "ChatProposal_expiresAt_idx" ON "ChatProposal"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "ChatKnowledge_slug_key" ON "ChatKnowledge"("slug");

-- CreateIndex
CREATE INDEX "chat_knowledge_search_vector_idx" ON "ChatKnowledge" USING GIN ("searchVector");

-- CreateIndex
CREATE INDEX "ChatKnowledge_source_idx" ON "ChatKnowledge"("source");

-- AddForeignKey
ALTER TABLE "ChatProposal" ADD CONSTRAINT "ChatProposal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
