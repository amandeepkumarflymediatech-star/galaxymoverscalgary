import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import JsonLdScripts from '@/components/JsonLdScripts';
import PageRenderer from '@/components/PageRenderer';
import { buildNextMetadata, getPageBySlug } from '@/lib/pages';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug('index');
  if (!page) return {};
  return buildNextMetadata(page);
}

export default async function HomePage() {
  const page = await getPageBySlug('index');
  if (!page) notFound();

  return (
    <>
      <JsonLdScripts items={page.seo.jsonLd} />
      <PageRenderer page={page} />
    </>
  );
}
