import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import JsonLdScripts from '@/components/JsonLdScripts';
import PageRenderer from '@/components/PageRenderer';
import { buildNextMetadata, getBlogPage } from '@/lib/pages';

export const dynamic = 'force-dynamic';

interface BlogPageProps {
  searchParams: Promise<{
    page?: string;
    category?: string;
  }>;
}

export async function generateMetadata({ searchParams }: BlogPageProps): Promise<Metadata> {
  const params = await searchParams;
  const page = await getBlogPage(params);
  if (!page) return {};
  return buildNextMetadata(page);
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const params = await searchParams;
  const page = await getBlogPage(params);
  if (!page) notFound();

  return (
    <>
      <JsonLdScripts items={page.seo.jsonLd} />
      <PageRenderer page={page} />
    </>
  );
}
